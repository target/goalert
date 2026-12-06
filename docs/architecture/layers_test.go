// Package architecture checks the code against the architecture declared in
// docs/architecture/. It is the only view in that directory a program reads,
// and its failure message is meant to be read by whoever added the import.
//
// Run it directly, or via `make check-layers`:
//
//	go test ./docs/architecture/
package architecture

import (
	"go/parser"
	"go/token"
	"os"
	"path/filepath"
	"runtime"
	"sort"
	"strconv"
	"strings"
	"testing"
)

const module = "github.com/target/goalert"

// rank is the layer order, innermost first. A package may import its own layer
// or any layer inside it, never one outside. See dependency-rules.md.
var rank = map[string]int{
	"kernel":      0,
	"storage":     1,
	"domain":      2,
	"interface":   3,
	"composition": 4,
}

// layers is the declared membership, keyed by layer. Entries are top-level
// directories; sub-packages inherit the layer of the directory that contains
// them, so util/errutil is kernel and storagebackend/all is storage.
var layers = map[string][]string{
	"kernel": {
		"ctxlock", "expflag", "permission", "retry", "timezone",
		"util", "validation", "version",
	},
	"storage": {
		"deltalog", "deltatable", "filestore", "gadb",
		"objstore", "storagebackend", "tablelog", "txn",
	},
	"domain": {
		"alert", "apikey", "assignment", "auth", "config", "deltastores",
		"engine", "escalation", "integrationkey", "keyring", "label", "limit",
		"notice", "notification", "notificationchannel", "oncall", "override",
		"schedule", "search", "service", "user",
	},
	"interface": {
		"dataloader", "eventhub", "genericapi", "graphql2",
	},
	"composition": {
		"app", "cmd", "devtools", "test",
	},
}

// deviation is an outward import that is allowed, with the reason and the
// follow-up recorded in dependency-rules.md. An entry that no longer matches
// any import fails the test, so resolving a deviation is a two-file change.
type deviation struct {
	id   string
	from string // importing top-level package
	to   string // imported top-level package
	why  string
}

var deviations = []deviation{
	{"D1", "util", "limit", "errutil turns a rate-limit error into an HTTP response; move it to the interface layer"},
	{"D2", "timezone", "txn", "zone lookup and the zone store are one package; split so the store is domain"},
	{"D3", "apikey", "graphql2", "a domain validator needs a GraphQL parser; parse where the query is accepted"},
	{"D4", "engine", "app", "app/lifecycle honours pause/resume; it imports nothing in-module and belongs in kernel"},
}

// skipTop are directories that are not Go packages of this module.
var skipTop = map[string]bool{
	".git": true, ".github": true, ".storybook": true, ".vscode": true,
	"bin": true, "docs": true, "logging": true, "node_modules": true,
	"test-results": true, "web": true,
}

func repoRoot(t *testing.T) string {
	t.Helper()

	_, thisFile, _, ok := runtime.Caller(0)
	if !ok {
		t.Fatal("cannot locate this file")
	}

	return filepath.Dir(filepath.Dir(filepath.Dir(thisFile)))
}

func itoa(n int) string { return strconv.Itoa(n) }

// layerOf resolves an import path to its layer, following the
// sub-package-inherits-the-parent rule.
func layerOf(pkg string) (top string, layer string, ok bool) {
	for name, members := range layers {
		for _, m := range members {
			if pkg == m || strings.HasPrefix(pkg, m+"/") {
				return m, name, true
			}
		}
	}

	return "", "", false
}

// importsOf returns the top-level module packages imported by the .go files in
// dir, recursively. Test files are skipped: they sit at the outer edge, and a
// test that reaches into a higher layer is not drift (gap G4).
func importsOf(t *testing.T, dir string) map[string]bool {
	t.Helper()

	fset := token.NewFileSet()
	out := map[string]bool{}

	err := filepath.WalkDir(dir, func(path string, d os.DirEntry, err error) error {
		if err != nil {
			return err
		}
		if d.IsDir() {
			if skipTop[d.Name()] || strings.HasPrefix(d.Name(), ".") {
				return filepath.SkipDir
			}

			return nil
		}
		if !strings.HasSuffix(path, ".go") || strings.HasSuffix(path, "_test.go") {
			return nil
		}

		f, err := parser.ParseFile(fset, path, nil, parser.ImportsOnly|parser.SkipObjectResolution)
		if err != nil {
			return err
		}
		for _, im := range f.Imports {
			v := strings.Trim(im.Path.Value, `"`)
			if !strings.HasPrefix(v, module+"/") {
				continue
			}
			rel := strings.TrimPrefix(v, module+"/")
			if top, _, ok := layerOf(rel); ok {
				out[top] = true
			}
		}

		return nil
	})
	if err != nil {
		t.Fatalf("walk %s: %v", dir, err)
	}

	return out
}

func TestLayerDeclarations(t *testing.T) {
	root := repoRoot(t)

	seen := map[string]string{}
	for layer, members := range layers {
		for _, m := range members {
			if prev, dup := seen[m]; dup {
				t.Errorf("%s is declared in both %s and %s", m, prev, layer)
			}
			seen[m] = layer

			if _, err := os.Stat(filepath.Join(root, m)); err != nil {
				t.Errorf("declared package %q (%s) is not on disk", m, layer)
			}
		}
	}

	entries, err := os.ReadDir(root)
	if err != nil {
		t.Fatal(err)
	}
	for _, e := range entries {
		if !e.IsDir() || skipTop[e.Name()] || strings.HasPrefix(e.Name(), ".") {
			continue
		}
		if _, ok := seen[e.Name()]; !ok && hasGoFiles(filepath.Join(root, e.Name())) {
			t.Errorf("package %q is not declared in any layer; add it to layers or to skipTop (see dependency-rules.md)", e.Name())
		}
	}
}

func TestImportsPointInward(t *testing.T) {
	root := repoRoot(t)

	allowed := map[string]bool{}
	for _, d := range deviations {
		allowed[d.from+"->"+d.to] = true
	}
	used := map[string]bool{}

	type finding struct{ msg string }
	var findings []finding

	entries, err := os.ReadDir(root)
	if err != nil {
		t.Fatal(err)
	}

	for _, e := range entries {
		if !e.IsDir() || skipTop[e.Name()] || strings.HasPrefix(e.Name(), ".") {
			continue
		}
		from, fromLayer, ok := layerOf(e.Name())
		if !ok {
			continue // reported by TestLayerDeclarations
		}

		for target := range importsOf(t, filepath.Join(root, e.Name())) {
			_, toLayer, ok := layerOf(target)
			if !ok {
				continue
			}
			if rank[toLayer] <= rank[fromLayer] {
				continue
			}

			key := from + "->" + target
			if allowed[key] {
				used[key] = true

				continue
			}
			findings = append(findings, finding{
				msg: from + " (" + fromLayer + ", rank " + itoa(rank[fromLayer]) + ") imports " +
					target + " (" + toLayer + ", rank " + itoa(rank[toLayer]) + "): outward. " +
					"Move the target inward, or record the deviation in dependency-rules.md and here.",
			})
		}
	}

	sort.Slice(findings, func(i, j int) bool { return findings[i].msg < findings[j].msg })
	for _, f := range findings {
		t.Error(f.msg)
	}

	for key := range allowed {
		if !used[key] {
			parts := strings.SplitN(key, "->", 2)
			t.Errorf("deviation %s (%s -> %s) matches no import; delete it from layers_test.go and from dependency-rules.md", key, parts[0], parts[1])
		}
	}
}

func hasGoFiles(dir string) bool {
	found := false
	_ = filepath.WalkDir(dir, func(path string, d os.DirEntry, err error) error {
		if err != nil {
			return nil
		}
		if d.IsDir() && skipTop[d.Name()] {
			return filepath.SkipDir
		}
		if !d.IsDir() && strings.HasSuffix(path, ".go") {
			found = true
		}

		return nil
	})

	return found
}
