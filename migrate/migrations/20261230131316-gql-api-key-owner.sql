-- +migrate Up
-- owner_id records the user responsible for a GraphQL API key, separate from
-- created_by (the admin who issued it). The owner can view the key from their
-- profile.
--
-- It is plain metadata, not part of the hashed policy, so changing the owner
-- never invalidates an issued token. Deleting the owner clears the field but
-- leaves the key active, since keys are usually used by an application rather
-- than the person.
ALTER TABLE gql_api_keys
    ADD COLUMN owner_id uuid REFERENCES users(id) ON DELETE SET NULL;

CREATE INDEX idx_gql_api_keys_owner_id ON gql_api_keys(owner_id);

-- +migrate Down
DROP INDEX idx_gql_api_keys_owner_id;

ALTER TABLE gql_api_keys
    DROP COLUMN owner_id;
