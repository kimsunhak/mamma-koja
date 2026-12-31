-- 비어 있으면 설명이 없다.
ALTER TABLE members ADD COLUMN description TEXT NOT NULL DEFAULT '';
