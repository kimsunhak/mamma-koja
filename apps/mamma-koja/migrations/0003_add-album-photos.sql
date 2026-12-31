-- 사진 파일은 Supabase Storage 에 있다.
CREATE TABLE album_photos (
  id TEXT PRIMARY KEY,
  baby_id BIGINT NOT NULL REFERENCES babies (id) ON DELETE CASCADE,
  taken_at BIGINT NOT NULL
);
CREATE INDEX album_photos_baby_taken_at ON album_photos (baby_id, taken_at);
ALTER TABLE album_photos ENABLE ROW LEVEL SECURITY;
