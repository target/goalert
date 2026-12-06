#!/usr/bin/env node
/* eslint @typescript-eslint/no-var-requires: 0 */
/* eslint @typescript-eslint/no-require-imports: 0 */
const fs = require('fs')
const path = require('path')

// Root of the repository (this file lives in web/src).
const REPO_ROOT = path.join(__dirname, '..', '..')

const isProdBuild =
  process.argv.includes('--prod') || !process.argv.includes('--watch')

const dynamicPublicPathPlugin = {
  name: 'prefix-path',
  setup(build) {
    build.onResolve({ filter: /\.(png|webp)$/ }, (args) => {
      const needsPrefix =
        args.kind === 'import-statement' && args.pluginData !== 'dynamic'
      return {
        path: path.resolve(args.resolveDir, args.path),
        namespace: needsPrefix ? 'prefix-path' : 'file',
      }
    })

    build.onLoad({ filter: /\.*/, namespace: 'prefix-path' }, async (args) => {
      return {
        pluginData: 'dynamic',
        contents: `
          import p from ${JSON.stringify(args.path)}
          const prefixPath = pathPrefix + "/static/" + p
          export default prefixPath
        `,
        loader: 'js',
      }
    })
  },
}

/**
 * Tailwind CSS v4 build.
 *
 * Runs as an esbuild plugin so `--watch` also rebuilds the stylesheet, and
 * emits `app.css` next to the JS bundles (web/index.html links to it).
 *
 * The compiler is driven directly rather than through the `tailwindcss` CLI:
 * the CLI resolves `@source` globs against its own working directory, which
 * does not match how esbuild resolves entry points.
 */
function tailwindCSSPlugin() {
  const srcCSS = path.join(__dirname, 'app', 'styles', 'tailwind.css')
  const outFile = path.join(
    REPO_ROOT,
    'web',
    'src',
    'build',
    'static',
    'app.css',
  )

  // Directories/files that never hold class names worth scanning.
  const skipDir = new Set([
    'node_modules',
    'build',
    'dist',
    '.git',
    '.next',
    'coverage',
    '.cache',
  ])
  const scanExt = new Set(['.js', '.jsx', '.ts', '.tsx', '.html'])

  // Everything that cannot be part of a Tailwind class name.
  //
  // `(` and `)` are in the set because Tailwind allows them inside arbitrary
  // values (`w-[min(22rem,calc(100vw-2rem))]`); without them the class splits
  // in half and silently emits no CSS. `,` is likewise kept for the same
  // reason, and `_` so Tailwind's space escapes survive.
  const CAND_SPLIT = /[^A-Za-z0-9@%[\]./:_!&#$*(),-]+/

  function collect(dir, out = []) {
    if (!fs.existsSync(dir)) return out
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, ent.name)
      if (ent.isDirectory()) {
        if (skipDir.has(ent.name)) continue
        collect(p, out)
      } else if (scanExt.has(path.extname(ent.name).toLowerCase())) out.push(p)
    }
    return out
  }

  // Class candidates are extracted by splitting file contents on anything that
  // cannot appear in a class name. Tailwind's own (oxide) scanner is more
  // precise but only matches whole files reliably on this platform, so this is
  // both simpler and portable. Classes must therefore be literal strings.
  function candidates() {
    const cands = new Set()
    const roots = [
      path.join(REPO_ROOT, 'web'),
      path.join(REPO_ROOT, '.storybook'),
    ]
    for (const root of roots)
      for (const file of collect(root))
        for (const cand of fs.readFileSync(file, 'utf8').split(CAND_SPLIT))
          if (cand) cands.add(cand)
    return [...cands]
  }

  async function buildCSS() {
    const { compile } = await import(
      require('url').pathToFileURL(
        path.join(
          REPO_ROOT,
          'node_modules',
          '@tailwindcss',
          'node',
          'dist',
          'index.mjs',
        ),
      ).href
    )

    // A fresh compiler per build: the v4 compiler accumulates candidates
    // across `build()` calls, so reusing one would leak across watch rebuilds.
    const result = await compile(fs.readFileSync(srcCSS, 'utf8'), {
      base: REPO_ROOT,
      from: path.join(__dirname, 'app.css'),
      onDependency: () => {},
    })

    fs.writeFileSync(outFile, result.build(candidates()))
  }

  const plugin = {
    name: 'tailwind',
    setup(build) {
      // Rebuild on every watch rebuild.
      build.onEnd(async () => {
        try {
          await buildCSS()
        } catch (err) {
          console.error('tailwind build failed:', err)
        }
      })
    },
  }

  // `run()` also calls `buildCSS` directly: esbuild does not invoke `onEnd`
  // when the build errors, and the stylesheet must not go stale.
  return { plugin, buildCSS }
}

async function run() {
  const method = process.argv.includes('--watch') ? 'context' : 'build'

  if (!process.env.GOALERT_VERSION)
    throw new Error('GOALERT_VERSION ENV var not set')

  const tailwind = tailwindCSSPlugin()
  const plugins = [dynamicPublicPathPlugin, tailwind.plugin]

  const ctx = await require('esbuild')[method]({
    entryPoints: {
      explore: 'web/src/explore/explore.tsx',
      app: 'web/src/app/index.tsx',
      worker: 'web/src/app/worker/worker.ts',
    },
    outdir: 'web/src/build/static/',
    logLevel: 'info',
    bundle: true,
    define: {
      'process.env.NODE_ENV': isProdBuild ? '"production"' : '"dev"',
      global: 'window',
    },
    minify: isProdBuild,
    sourcemap: 'linked',
    plugins,
    target: ['chrome80', 'firefox99', 'safari12', 'edge79'],
    banner: {
      js: `var GOALERT_VERSION=${JSON.stringify(process.env.GOALERT_VERSION)};`,
    },
    loader: {
      '.png': 'file',
      '.webp': 'file',
      '.js': 'jsx',
      '.svg': 'dataurl',
      '.md': 'text',
    },
  })

  // Build the stylesheet up front so that an errored JS build still leaves an
  // up-to-date app.css behind.
  await tailwind.buildCSS()

  if (process.argv.includes('--watch')) {
    await ctx.watch()
  }
}

run().catch((err) => {
  console.error(err)
  process.exit(1)
})
