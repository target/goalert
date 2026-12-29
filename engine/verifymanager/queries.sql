-- name: VerifyMgr_InsertMessages :exec
-- Queues up to 100 unsent, unexpired verification codes as outgoing messages and marks them sent.
WITH rows AS (
INSERT INTO outgoing_messages(message_type, contact_method_id, user_id, user_verification_code_id)
    SELECT
        'verification_message',
        contact_method_id,
        cm.user_id,
        code.id
    FROM
        user_verification_codes code
        JOIN user_contact_methods cm ON cm.id = contact_method_id
    WHERE
        NOT sent
        AND now() < expires_at
    LIMIT 100
    FOR UPDATE
        SKIP LOCKED
    RETURNING
        user_verification_code_id id)
UPDATE
    user_verification_codes code
SET
    sent = TRUE
FROM
    rows
WHERE
    code.id = rows.id;

-- name: VerifyMgr_CleanupExpired :exec
-- Deletes up to 100 expired verification codes, along with their contact methods if still pending.
WITH rows AS (
    SELECT
        id,
        contact_method_id
    FROM
        user_verification_codes
    WHERE
        now() >= expires_at
    LIMIT 100
    FOR UPDATE
        SKIP LOCKED),
_cms AS (
    DELETE FROM user_contact_methods cm USING rows
    WHERE cm.id = rows.contact_method_id
        AND cm.pending)
DELETE FROM user_verification_codes code USING rows
WHERE code.id = rows.id;
