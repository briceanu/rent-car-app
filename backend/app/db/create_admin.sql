

BEGIN;

INSERT INTO "user" (
    user_id,
    name,
    email,
    password,
    scopes,
    is_active,
    phone_number
)
VALUES (
    gen_random_uuid(),            -- generates a UUID for user_id
    'stefan',                        -- name
    'adrian2@example.com',            -- email
    '$argon2id$v=19$m=65536,t=3,p=4$tnAFSwov72AfaNZY85tQXg$z/GMueR4KpTK73q71TAmA1VGvBTGwnI4rTESR4xHBrw',                   
    '["admin"]'::json,            -- JSON scopes
    TRUE,                         -- is_active
    NULL                          -- phone_number
);

COMMIT;
