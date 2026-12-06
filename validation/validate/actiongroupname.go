package validate

import (
	"regexp"

	"github.com/target/goalert/validation"
)

// actionGroupName matches an Azure Action Group name: letters, numbers,
// periods, hyphens and underscores, starting with a letter or number and
// ending with a letter, number or underscore.
var actionGroupName = regexp.MustCompile(`^[a-zA-Z0-9][-a-zA-Z0-9_.]*[a-zA-Z0-9_]$`)

// ActionGroupName validates an Azure Action Group name.
func ActionGroupName(fname, value string) error {
	if !actionGroupName.MatchString(value) {
		return validation.NewFieldError(fname, "must contain only letters, numbers, periods, hyphens, and underscores, and start with a letter or number")
	}

	if len(value) > 260 {
		return validation.NewFieldError(fname, "must be 260 characters or fewer")
	}

	return nil
}
