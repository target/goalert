package smoke

import (
	"bytes"
	"encoding/json"
	"net/http"
	"testing"
	"time"

	"github.com/google/uuid"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
	"github.com/target/goalert/test/smoke/harness"
)

// TestGQLAPIKeyOwner tests that an API key can be assigned an owner, and that
// only the owner and admins can view it through the user's keys.
func TestGQLAPIKeyOwner(t *testing.T) {
	t.Parallel()

	const sql = `
	insert into users (id, name, email, role)
	values
		({{uuid "owner"}}, 'owner', 'owner@example.com', 'user'),
		({{uuid "other"}}, 'other', 'other@example.com', 'user');
	`

	h := harness.NewHarness(t, sql, "")
	defer h.Close()

	ownerID := h.UUID("owner")
	otherID := h.UUID("other")
	adminID := harness.DefaultGraphQLAdminUserID

	type apiKey struct {
		ID    string
		Name  string
		Query string
		Owner *struct{ ID string }
	}

	// run performs a query as the given user, requires that it succeeds, and decodes the data into res.
	run := func(t *testing.T, userID, query string, vars, res any) {
		t.Helper()
		resp := h.GraphQLQueryUserVarsT(t, userID, query, "", vars)
		require.Empty(t, resp.Errors, "GraphQL errors")
		if res != nil {
			require.NoError(t, json.Unmarshal(resp.Data, res))
		}
	}

	// keysOf returns the keys owned by userID, as seen by asUserID.
	keysOf := func(t *testing.T, asUserID, userID string) []apiKey {
		t.Helper()
		var res struct {
			User struct{ GQLAPIKeys []apiKey }
		}
		run(t, asUserID, `query($id: ID!) { user(id: $id) { gqlAPIKeys { id, name, query, owner { id } } } }`, map[string]any{"id": userID}, &res)
		return res.User.GQLAPIKeys
	}

	// adminKey returns the key with the given ID from the admin list.
	adminKey := func(t *testing.T, id string) apiKey {
		t.Helper()
		var res struct{ GQLAPIKeys []apiKey }
		run(t, adminID, `{ gqlAPIKeys { id, name, query, owner { id } } }`, nil, &res)
		for _, k := range res.GQLAPIKeys {
			if k.ID == id {
				return k
			}
		}
		t.Fatalf("key %s not found", id)
		return apiKey{}
	}

	update := func(t *testing.T, input map[string]any) {
		t.Helper()
		run(t, adminID, `mutation($input: UpdateGQLAPIKeyInput!) { updateGQLAPIKey(input: $input) }`, map[string]any{"input": input}, nil)
	}

	// useKey calls the API with the key's token, relying on the stored query.
	useKey := func(t *testing.T, token string) {
		t.Helper()
		req, err := http.NewRequest("POST", h.URL()+"/api/graphql", bytes.NewBufferString(`{}`))
		require.NoError(t, err)
		req.Header.Set("Authorization", "Bearer "+token)
		req.Header.Set("Content-Type", "application/json")
		resp, err := http.DefaultClient.Do(req)
		require.NoError(t, err)
		defer resp.Body.Close()
		require.Equal(t, http.StatusOK, resp.StatusCode)

		var body struct{ Errors []struct{ Message string } }
		require.NoError(t, json.NewDecoder(resp.Body).Decode(&body))
		require.Empty(t, body.Errors, "API key request errors")
	}

	const keyQuery = `query ListServices { services { nodes { id } } }`
	var created struct {
		CreateGQLAPIKey struct{ ID, Token string }
	}
	run(t, adminID, `mutation($input: CreateGQLAPIKeyInput!) { createGQLAPIKey(input: $input) { id, token } }`, map[string]any{
		"input": map[string]any{
			"name":        "owned key",
			"description": "desc",
			"expiresAt":   time.Now().Add(time.Hour).Format(time.RFC3339),
			"role":        "user",
			"query":       keyQuery,
			"ownerID":     ownerID,
		},
	}, &created)
	keyID := created.CreateGQLAPIKey.ID
	useKey(t, created.CreateGQLAPIKey.Token)

	k := adminKey(t, keyID)
	require.NotNil(t, k.Owner, "owner after create")
	assert.Equal(t, ownerID, k.Owner.ID)

	t.Run("owner can view their keys", func(t *testing.T) {
		keys := keysOf(t, ownerID, ownerID)
		require.Len(t, keys, 1)
		assert.Equal(t, keyID, keys[0].ID)
		assert.Equal(t, "owned key", keys[0].Name)
		assert.Equal(t, keyQuery, keys[0].Query)

		// also available for the current user without an ID
		var res struct {
			User struct{ GQLAPIKeys []apiKey }
		}
		run(t, ownerID, `{ user { gqlAPIKeys { id } } }`, nil, &res)
		require.Len(t, res.User.GQLAPIKeys, 1)
		assert.Equal(t, keyID, res.User.GQLAPIKeys[0].ID)
	})

	t.Run("admin can view any user's keys", func(t *testing.T) {
		keys := keysOf(t, adminID, ownerID)
		require.Len(t, keys, 1)
		assert.Equal(t, keyID, keys[0].ID)
	})

	t.Run("other users cannot view someone else's keys", func(t *testing.T) {
		resp := h.GraphQLQueryUserVarsT(t, otherID, `query($id: ID!) { user(id: $id) { gqlAPIKeys { id } } }`, "", map[string]any{"id": ownerID})
		require.NotEmpty(t, resp.Errors, "expected a permission error")

		assert.Empty(t, keysOf(t, otherID, otherID), "other user owns no keys")
	})

	t.Run("updating other fields keeps the owner", func(t *testing.T) {
		update(t, map[string]any{"id": keyID, "name": "renamed key"})

		k := adminKey(t, keyID)
		assert.Equal(t, "renamed key", k.Name)
		require.NotNil(t, k.Owner, "owner after rename")
		assert.Equal(t, ownerID, k.Owner.ID)
	})

	t.Run("owner can be changed and cleared without breaking the token", func(t *testing.T) {
		update(t, map[string]any{"id": keyID, "ownerID": otherID})
		assert.Empty(t, keysOf(t, ownerID, ownerID), "previous owner")
		require.Len(t, keysOf(t, otherID, otherID), 1, "new owner")
		useKey(t, created.CreateGQLAPIKey.Token)

		update(t, map[string]any{"id": keyID, "ownerID": nil})
		assert.Nil(t, adminKey(t, keyID).Owner, "owner after clear")
		assert.Empty(t, keysOf(t, otherID, otherID), "cleared owner")
		useKey(t, created.CreateGQLAPIKey.Token)
	})

	t.Run("owner must exist", func(t *testing.T) {
		resp := h.GraphQLQueryUserVarsT(t, adminID, `mutation($input: UpdateGQLAPIKeyInput!) { updateGQLAPIKey(input: $input) }`, "", map[string]any{
			"input": map[string]any{"id": keyID, "ownerID": uuid.NewString()},
		})
		require.Len(t, resp.Errors, 1)
		assert.Equal(t, "user does not exist", resp.Errors[0].Message)
		// the previous subtest cleared the owner, a failed update must not change that
		assert.Nil(t, adminKey(t, keyID).Owner, "owner after failed update")
	})
}
