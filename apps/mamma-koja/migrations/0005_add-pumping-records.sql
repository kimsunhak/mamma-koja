-- 유축은 아기가 먹은 것이 아니라 모유를 짠 기록이다. 짠 시각과 양만 있다.
ALTER TABLE records DROP CONSTRAINT records_kind_check;
ALTER TABLE records ADD CONSTRAINT records_kind_check
  CHECK (kind IN ('breast', 'bottle', 'pumping', 'sleep', 'diaper'));
ALTER TABLE records ADD CONSTRAINT records_pumping_check
  CHECK (
    kind <> 'pumping'
    OR (amount_ml IS NOT NULL AND milk IS NULL AND ended_at IS NULL)
  );
