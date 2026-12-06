// Package all registers every storage driver. Which one a deployment uses is
// its choice; see storagebackend.Config.
//
// There are two: a Delta table in an object store (firestore://, or file:// for
// one host), and Firestore itself. To leave the Firestore SDK out of a build,
// use the build tag goalert_no_firestore.
package all
