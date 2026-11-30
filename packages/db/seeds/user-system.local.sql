-- Local development test accounts (password for all seeded accounts: DevPass!2026)
-- Never run against remote/production D1; guarded by scripts/d1-seed.ts.

INSERT OR IGNORE INTO user (
  id,
  name,
  email,
  email_verified,
  created_at,
  updated_at
) VALUES
  (
    'usr_local_seed',
    'Local Seed User',
    'local-seed@ddlbuilder.dev',
    1,
    CAST(strftime('%s', 'now') AS INTEGER) * 1000,
    CAST(strftime('%s', 'now') AS INTEGER) * 1000
  ),
  (
    'usr_dev_normal',
    '开发测试员',
    'dev-normal@ddlbuilder.dev',
    1,
    CAST(strftime('%s', 'now') AS INTEGER) * 1000,
    CAST(strftime('%s', 'now') AS INTEGER) * 1000
  ),
  (
    'usr_dev_pro',
    'AI 调试员',
    'dev-pro@ddlbuilder.dev',
    1,
    CAST(strftime('%s', 'now') AS INTEGER) * 1000,
    CAST(strftime('%s', 'now') AS INTEGER) * 1000
  ),
  (
    'usr_dev_empty',
    '零额度测试',
    'dev-empty@ddlbuilder.dev',
    1,
    CAST(strftime('%s', 'now') AS INTEGER) * 1000,
    CAST(strftime('%s', 'now') AS INTEGER) * 1000
  ),
  (
    'usr_dev_unverified',
    '未验证测试',
    'dev-unverified@ddlbuilder.dev',
    0,
    CAST(strftime('%s', 'now') AS INTEGER) * 1000,
    CAST(strftime('%s', 'now') AS INTEGER) * 1000
  ),
  (
    'usr_dev_disabled',
    '已禁用测试',
    'dev-disabled@ddlbuilder.dev',
    1,
    CAST(strftime('%s', 'now') AS INTEGER) * 1000,
    CAST(strftime('%s', 'now') AS INTEGER) * 1000
  ),
  (
    'usr_dev_reviewer',
    '评审读者',
    'dev-reviewer@ddlbuilder.dev',
    1,
    CAST(strftime('%s', 'now') AS INTEGER) * 1000,
    CAST(strftime('%s', 'now') AS INTEGER) * 1000
  );

INSERT OR IGNORE INTO account (
  id,
  account_id,
  issuer,
  provider_id,
  user_id,
  password,
  created_at,
  updated_at
) VALUES
  (
    'acct_local_seed_credential',
    'usr_local_seed',
    'local:credential',
    'credential',
    'usr_local_seed',
    '5fbf821834090ad04aa114c8ab3760a4:14f8e459fa493a111abe0e6bd8b5300b91345b936469dade84c00634257aaf4ebf917a5516e2780e013ff90f037901aa3e415c8229504c6a0a34994af3753581',
    CAST(strftime('%s', 'now') AS INTEGER) * 1000,
    CAST(strftime('%s', 'now') AS INTEGER) * 1000
  ),
  (
    'acct_dev_normal_credential',
    'usr_dev_normal',
    'local:credential',
    'credential',
    'usr_dev_normal',
    '74bda712ba8b36d64aab277383f3b043:d149ec19741b09c6133cdbd9aeb335c6b2c6f2db8022aaf5fffbf3058336b958e304e631df23e6026828fc372769dddeedb80c7005aa1f50dfa566c35f096466',
    CAST(strftime('%s', 'now') AS INTEGER) * 1000,
    CAST(strftime('%s', 'now') AS INTEGER) * 1000
  ),
  (
    'acct_dev_pro_credential',
    'usr_dev_pro',
    'local:credential',
    'credential',
    'usr_dev_pro',
    'db5e3e5f226bd033187121f98cea173a:ebf4d24ff45ea221fec79cb753c106cf4d373e85104263d255c306620d887866b81ab3b0133acb832d32cbf47830c534d02e7863b9a80d677dcce28bb09163e7',
    CAST(strftime('%s', 'now') AS INTEGER) * 1000,
    CAST(strftime('%s', 'now') AS INTEGER) * 1000
  ),
  (
    'acct_dev_empty_credential',
    'usr_dev_empty',
    'local:credential',
    'credential',
    'usr_dev_empty',
    '083367b8cef1bb4cd88b34a6ae395dc0:5f13eb405d7ca86653579cb4fd2e69f5d2a676cccbe42cbe927a2a1bace2ad9d8b1d575d70c4dd00d022e1b4a1a03dcb6905e197c15964d3626108706504bcd3',
    CAST(strftime('%s', 'now') AS INTEGER) * 1000,
    CAST(strftime('%s', 'now') AS INTEGER) * 1000
  ),
  (
    'acct_dev_unverified_credential',
    'usr_dev_unverified',
    'local:credential',
    'credential',
    'usr_dev_unverified',
    'b054a72a56885fb91319afcbadae3fc0:5850143bfb47ace38433528e85799c3443cf42d79db66262dc024fae11ded3598f5dad4e5132c63a08e8f8af7c27a93b529480ca39201881ffd2cea70ed07c10',
    CAST(strftime('%s', 'now') AS INTEGER) * 1000,
    CAST(strftime('%s', 'now') AS INTEGER) * 1000
  ),
  (
    'acct_dev_disabled_credential',
    'usr_dev_disabled',
    'local:credential',
    'credential',
    'usr_dev_disabled',
    '4dd49610bc9fa6d452f705476862aa4b:51996f503fe6d6a23043da816b82ba310a8c32f37c0591bbc3aa5a26e1fbb3be58233e602aec1ce3f4e530e4414edbed986ecb741e15085163dea2896de88917',
    CAST(strftime('%s', 'now') AS INTEGER) * 1000,
    CAST(strftime('%s', 'now') AS INTEGER) * 1000
  ),
  (
    'acct_dev_reviewer_credential',
    'usr_dev_reviewer',
    'local:credential',
    'credential',
    'usr_dev_reviewer',
    'bf70bf6978d918a098ba3cecaf883a89:30ecbd87c9975f9632fc125accd191fe753e4b0a083368592e4af0c0038ea690a8f8850e673b04fc727abbf923334ccfe9e8f8d793e51e36706b81dfc4bb0dda',
    CAST(strftime('%s', 'now') AS INTEGER) * 1000,
    CAST(strftime('%s', 'now') AS INTEGER) * 1000
  );

-- Backfill password on legacy local seed account created without credentials
UPDATE account
SET
  password = '5fbf821834090ad04aa114c8ab3760a4:14f8e459fa493a111abe0e6bd8b5300b91345b936469dade84c00634257aaf4ebf917a5516e2780e013ff90f037901aa3e415c8229504c6a0a34994af3753581',
  updated_at = CAST(strftime('%s', 'now') AS INTEGER) * 1000
WHERE id = 'acct_local_seed_credential' AND password IS NULL;

INSERT OR IGNORE INTO admin_user_flags (
  user_id,
  disabled_reason,
  disabled_at
) VALUES (
  'usr_dev_disabled',
  'Local dev disabled account for testing',
  CAST(strftime('%s', 'now') AS INTEGER) * 1000
);

INSERT OR IGNORE INTO credit_accounts (user_id, balance, version, updated_at) VALUES
  ('usr_local_seed', 0, 1, CAST(strftime('%s', 'now') AS INTEGER) * 1000),
  ('usr_dev_normal', 0, 1, CAST(strftime('%s', 'now') AS INTEGER) * 1000),
  ('usr_dev_pro', 0, 1, CAST(strftime('%s', 'now') AS INTEGER) * 1000),
  ('usr_dev_empty', 0, 1, CAST(strftime('%s', 'now') AS INTEGER) * 1000),
  ('usr_dev_unverified', 0, 1, CAST(strftime('%s', 'now') AS INTEGER) * 1000),
  ('usr_dev_disabled', 0, 1, CAST(strftime('%s', 'now') AS INTEGER) * 1000),
  ('usr_dev_reviewer', 0, 1, CAST(strftime('%s', 'now') AS INTEGER) * 1000);

-- 旧版种子使用的幂等键迁移为正式键，避免首次查询余额时重复发放注册赠额
UPDATE credit_ledger
SET idempotency_key = 'signup_bonus:usr_local_seed'
WHERE user_id = 'usr_local_seed'
  AND idempotency_key = 'seed-signup-bonus'
  AND NOT EXISTS (
    SELECT 1 FROM credit_ledger
    WHERE user_id = 'usr_local_seed' AND idempotency_key = 'signup_bonus:usr_local_seed'
  );

-- 余额校验触发器先于唯一约束执行，OR IGNORE 拦不住重复执行时的 CREDIT_CONFLICT
INSERT INTO credit_ledger (
  id, user_id, kind, source, amount, balance_after, idempotency_key, metadata_json, created_at
)
SELECT
  'signup_bonus:usr_local_seed', user_id, 'grant', 'signup_bonus', 100000, balance + 100000,
  'signup_bonus:usr_local_seed', '{"seed":true}', CAST(strftime('%s', 'now') AS INTEGER) * 1000
FROM credit_accounts
WHERE user_id = 'usr_local_seed'
  AND NOT EXISTS (
    SELECT 1 FROM credit_ledger WHERE user_id = 'usr_local_seed' AND idempotency_key = 'signup_bonus:usr_local_seed'
  );

INSERT INTO credit_ledger (
  id, user_id, kind, source, amount, balance_after, idempotency_key, metadata_json, created_at
)
SELECT
  'signup_bonus:usr_dev_normal', user_id, 'grant', 'signup_bonus', 100000, balance + 100000,
  'signup_bonus:usr_dev_normal', '{"seed":true}', CAST(strftime('%s', 'now') AS INTEGER) * 1000 - 86400000
FROM credit_accounts
WHERE user_id = 'usr_dev_normal'
  AND NOT EXISTS (
    SELECT 1 FROM credit_ledger WHERE user_id = 'usr_dev_normal' AND idempotency_key = 'signup_bonus:usr_dev_normal'
  );

INSERT INTO credit_ledger (
  id, user_id, kind, source, amount, balance_after, idempotency_key, metadata_json, created_at
)
SELECT
  'ledger_dev_normal_sample_consume', user_id, 'consume', 'ai_generate', 1280, balance - 1280,
  'seed-sample-consume', '{"seed":true,"note":"sample ai generate"}', CAST(strftime('%s', 'now') AS INTEGER) * 1000 - 3600000
FROM credit_accounts
WHERE user_id = 'usr_dev_normal'
  AND balance >= 1280
  AND NOT EXISTS (
    SELECT 1 FROM credit_ledger WHERE user_id = 'usr_dev_normal' AND idempotency_key = 'seed-sample-consume'
  );

INSERT INTO credit_ledger (
  id, user_id, kind, source, amount, balance_after, idempotency_key, metadata_json, created_at
)
SELECT
  'signup_bonus:usr_dev_pro', user_id, 'grant', 'signup_bonus', 100000, balance + 100000,
  'signup_bonus:usr_dev_pro', '{"seed":true}', CAST(strftime('%s', 'now') AS INTEGER) * 1000 - 172800000
FROM credit_accounts
WHERE user_id = 'usr_dev_pro'
  AND NOT EXISTS (
    SELECT 1 FROM credit_ledger WHERE user_id = 'usr_dev_pro' AND idempotency_key = 'signup_bonus:usr_dev_pro'
  );

INSERT INTO credit_ledger (
  id, user_id, kind, source, amount, balance_after, idempotency_key, metadata_json, created_at
)
SELECT
  'ledger_dev_pro_manual_topup', user_id, 'grant', 'manual_adjustment', 4900000, balance + 4900000,
  'seed-pro-topup', '{"seed":true,"reason":"local AI debug topup"}', CAST(strftime('%s', 'now') AS INTEGER) * 1000 - 86400000
FROM credit_accounts
WHERE user_id = 'usr_dev_pro'
  AND NOT EXISTS (
    SELECT 1 FROM credit_ledger WHERE user_id = 'usr_dev_pro' AND idempotency_key = 'seed-pro-topup'
  );

INSERT INTO credit_ledger (
  id, user_id, kind, source, amount, balance_after, idempotency_key, metadata_json, created_at
)
SELECT
  'signup_bonus:usr_dev_empty', user_id, 'grant', 'signup_bonus', 10000, balance + 10000,
  'signup_bonus:usr_dev_empty', '{"seed":true}', CAST(strftime('%s', 'now') AS INTEGER) * 1000 - 86400000
FROM credit_accounts
WHERE user_id = 'usr_dev_empty'
  AND NOT EXISTS (
    SELECT 1 FROM credit_ledger WHERE user_id = 'usr_dev_empty' AND idempotency_key = 'signup_bonus:usr_dev_empty'
  );

INSERT INTO credit_ledger (
  id, user_id, kind, source, amount, balance_after, idempotency_key, metadata_json, created_at
)
SELECT
  'ledger_dev_empty_exhaust', user_id, 'consume', 'ai_generate', 10000, balance - 10000,
  'seed-exhaust-credits', '{"seed":true,"note":"exhausted for zero-balance testing"}', CAST(strftime('%s', 'now') AS INTEGER) * 1000 - 1800000
FROM credit_accounts
WHERE user_id = 'usr_dev_empty'
  AND balance >= 10000
  AND NOT EXISTS (
    SELECT 1 FROM credit_ledger WHERE user_id = 'usr_dev_empty' AND idempotency_key = 'seed-exhaust-credits'
  );

INSERT INTO credit_ledger (
  id, user_id, kind, source, amount, balance_after, idempotency_key, metadata_json, created_at
)
SELECT
  'signup_bonus:usr_dev_unverified', user_id, 'grant', 'signup_bonus', 10000, balance + 10000,
  'signup_bonus:usr_dev_unverified', '{"seed":true}', CAST(strftime('%s', 'now') AS INTEGER) * 1000
FROM credit_accounts
WHERE user_id = 'usr_dev_unverified'
  AND NOT EXISTS (
    SELECT 1 FROM credit_ledger WHERE user_id = 'usr_dev_unverified' AND idempotency_key = 'signup_bonus:usr_dev_unverified'
  );

INSERT INTO credit_ledger (
  id, user_id, kind, source, amount, balance_after, idempotency_key, metadata_json, created_at
)
SELECT
  'signup_bonus:usr_dev_disabled', user_id, 'grant', 'signup_bonus', 10000, balance + 10000,
  'signup_bonus:usr_dev_disabled', '{"seed":true}', CAST(strftime('%s', 'now') AS INTEGER) * 1000
FROM credit_accounts
WHERE user_id = 'usr_dev_disabled'
  AND NOT EXISTS (
    SELECT 1 FROM credit_ledger WHERE user_id = 'usr_dev_disabled' AND idempotency_key = 'signup_bonus:usr_dev_disabled'
  );

INSERT INTO credit_ledger (
  id, user_id, kind, source, amount, balance_after, idempotency_key, metadata_json, created_at
)
SELECT
  'signup_bonus:usr_dev_reviewer', user_id, 'grant', 'signup_bonus', 50000, balance + 50000,
  'signup_bonus:usr_dev_reviewer', '{"seed":true}', CAST(strftime('%s', 'now') AS INTEGER) * 1000
FROM credit_accounts
WHERE user_id = 'usr_dev_reviewer'
  AND NOT EXISTS (
    SELECT 1 FROM credit_ledger WHERE user_id = 'usr_dev_reviewer' AND idempotency_key = 'signup_bonus:usr_dev_reviewer'
  );
