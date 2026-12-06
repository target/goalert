//go:build !goalert_no_firestore

package all

import (
	"testing"

	"github.com/stretchr/testify/assert"
	"github.com/target/goalert/storagebackend"
)

// TestDrivers checks what a full build has.
func TestDrivers(t *testing.T) {
	objects, logs := storagebackend.Drivers()
	assert.Equal(t, []string{"file", "firestore"}, objects)
	assert.Empty(t, logs, "the Delta log in the object store is not a driver")
}
