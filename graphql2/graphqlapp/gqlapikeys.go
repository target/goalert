package graphqlapp

import (
	"context"

	"github.com/google/uuid"
	"github.com/target/goalert/apikey"
	"github.com/target/goalert/graphql2"
	"github.com/target/goalert/permission"
	"github.com/target/goalert/user"
)

type GQLAPIKey App

func (a *App) GQLAPIKey() graphql2.GQLAPIKeyResolver { return (*GQLAPIKey)(a) }

func (a *GQLAPIKey) CreatedBy(ctx context.Context, obj *graphql2.GQLAPIKey) (*user.User, error) {
	if obj.CreatedBy == nil {
		return nil, nil
	}

	return (*App)(a).FindOneUser(ctx, obj.CreatedBy.ID)
}

func (a *GQLAPIKey) UpdatedBy(ctx context.Context, obj *graphql2.GQLAPIKey) (*user.User, error) {
	if obj.UpdatedBy == nil {
		return nil, nil
	}

	return (*App)(a).FindOneUser(ctx, obj.UpdatedBy.ID)
}

func (a *GQLAPIKey) Owner(ctx context.Context, obj *graphql2.GQLAPIKey) (*user.User, error) {
	if obj.Owner == nil {
		return nil, nil
	}

	return (*App)(a).FindOneUser(ctx, obj.Owner.ID)
}

func (q *Query) GqlAPIKeys(ctx context.Context) ([]graphql2.GQLAPIKey, error) {
	err := permission.LimitCheckAny(ctx, permission.Admin)
	if err != nil {
		return nil, err
	}

	keys, err := q.APIKeyStore.FindAllAdminGraphQLKeys(ctx)
	if err != nil {
		return nil, err
	}

	return toGQLAPIKeys(keys), nil
}

func (a *User) GqlAPIKeys(ctx context.Context, obj *user.User) ([]graphql2.GQLAPIKey, error) {
	id, err := parseUUID("UserID", obj.ID)
	if err != nil {
		return nil, err
	}

	keys, err := a.APIKeyStore.FindAllGraphQLKeysByOwner(ctx, id)
	if err != nil {
		return nil, err
	}

	return toGQLAPIKeys(keys), nil
}

func toGQLAPIKeys(keys []apikey.APIKeyInfo) []graphql2.GQLAPIKey {
	res := make([]graphql2.GQLAPIKey, len(keys))
	for i, k := range keys {
		res[i] = graphql2.GQLAPIKey{
			ID:          k.ID.String(),
			Name:        k.Name,
			Description: k.Description,
			CreatedAt:   k.CreatedAt,
			UpdatedAt:   k.UpdatedAt,
			ExpiresAt:   k.ExpiresAt,
			Query:       k.Query,
			Role:        graphql2.UserRole(k.Role),
		}

		if k.CreatedBy != nil {
			res[i].CreatedBy = &user.User{ID: k.CreatedBy.String()}
		}
		if k.UpdatedBy != nil {
			res[i].UpdatedBy = &user.User{ID: k.UpdatedBy.String()}
		}
		if k.OwnerID != nil {
			res[i].Owner = &user.User{ID: k.OwnerID.String()}
		}

		if k.LastUsed != nil {
			res[i].LastUsed = &graphql2.GQLAPIKeyUsage{
				Time: k.LastUsed.Time,
				Ua:   k.LastUsed.UserAgent,
				IP:   k.LastUsed.IP,
			}
		}
	}

	return res
}

// parseOwnerID parses an optional owner ID. A nil or empty ID means no owner.
func parseOwnerID(id *string) (uuid.NullUUID, error) {
	if id == nil || *id == "" {
		return uuid.NullUUID{}, nil
	}

	ownerID, err := parseUUID("OwnerID", *id)
	if err != nil {
		return uuid.NullUUID{}, err
	}

	return uuid.NullUUID{UUID: ownerID, Valid: true}, nil
}

func (a *Mutation) UpdateGQLAPIKey(ctx context.Context, input graphql2.UpdateGQLAPIKeyInput) (bool, error) {
	id, err := parseUUID("ID", input.ID)
	if err != nil {
		return false, err
	}

	var owner *uuid.NullUUID
	if ownerID, ok := input.OwnerID.ValueOK(); ok {
		o, err := parseOwnerID(ownerID)
		if err != nil {
			return false, err
		}
		owner = &o
	}

	err = a.APIKeyStore.UpdateAdminGraphQLKey(ctx, id, input.Name, input.Description, owner)
	return err == nil, err
}

func (a *Mutation) DeleteGQLAPIKey(ctx context.Context, input string) (bool, error) {
	id, err := parseUUID("ID", input)
	if err != nil {
		return false, err
	}

	err = a.APIKeyStore.DeleteAdminGraphQLKey(ctx, id)
	return err == nil, err
}

func (a *Mutation) CreateGQLAPIKey(ctx context.Context, input graphql2.CreateGQLAPIKeyInput) (*graphql2.CreatedGQLAPIKey, error) {
	owner, err := parseOwnerID(input.OwnerID)
	if err != nil {
		return nil, err
	}

	id, tok, err := a.APIKeyStore.CreateAdminGraphQLKey(ctx, apikey.NewAdminGQLKeyOpts{
		Name:    input.Name,
		Desc:    input.Description,
		Expires: input.ExpiresAt,
		Query:   input.Query,
		Role:    permission.Role(input.Role),
		Owner:   owner,
	})
	if err != nil {
		return nil, err
	}

	return &graphql2.CreatedGQLAPIKey{
		ID:    id.String(),
		Token: tok,
	}, nil
}
