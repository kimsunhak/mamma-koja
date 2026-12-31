-- 휴대폰에서 숫자를 넣기를 기다리는 워치. 아직 누구의 것도 아니다.
CREATE TABLE watch_pairings (
  token_hash TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  expires_at BIGINT NOT NULL
);
CREATE TABLE watches (
  id BIGINT PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  user_id BIGINT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  connected_at BIGINT NOT NULL
);
CREATE INDEX watches_user ON watches (user_id);
CREATE TABLE watch_code_failures (
  user_id BIGINT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  failed_at BIGINT NOT NULL
);
CREATE INDEX watch_code_failures_user ON watch_code_failures (user_id);
ALTER TABLE watch_pairings ENABLE ROW LEVEL SECURITY;
ALTER TABLE watches ENABLE ROW LEVEL SECURITY;
ALTER TABLE watch_code_failures ENABLE ROW LEVEL SECURITY;
