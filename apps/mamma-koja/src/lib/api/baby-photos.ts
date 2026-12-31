import { randomUUID } from "node:crypto";
import type { Pool } from "pg";

/** 모든 함수는 보는 사람이 속한 가족의 사진만 다룬다. */
export type BabyPhotoRepository = {
  /** 볼 수 있는 사진이 없으면 null */
  find(userId: number, photoId: string): Promise<Uint8Array | null>;
  /** 있던 사진은 바꾼다. 사진을 넣을 아기가 없으면 false */
  save(userId: number, babyId: number, image: Uint8Array): Promise<boolean>;
  /** 이미 사진이 없으면 아무 일도 하지 않는다. */
  remove(userId: number, babyId: number): Promise<void>;
};

export function createBabyPhotoRepository(db: Pool): BabyPhotoRepository {
  return {
    async find(userId, photoId) {
      const { rows } = await db.query<{ image: Uint8Array }>(
        `SELECT p.image
         FROM baby_photos p
           JOIN babies b ON b.id = p.baby_id
           JOIN members m ON m.family_id = b.family_id
         WHERE p.id = $1 AND m.user_id = $2`,
        [photoId, userId]
      );
      return rows[0]?.image ?? null;
    },
    async save(userId, babyId, image) {
      // 사진마다 번호가 달라야 휴대폰이 저장해 둔 옛 사진을 보여주지 않는다.
      const { rowCount } = await db.query(
        `INSERT INTO baby_photos (baby_id, id, image)
         SELECT b.id, $1, $2
         FROM babies b JOIN members m ON m.family_id = b.family_id
         WHERE b.id = $3 AND m.user_id = $4
         ON CONFLICT (baby_id)
           DO UPDATE SET id = EXCLUDED.id, image = EXCLUDED.image`,
        [randomUUID(), Buffer.from(image), babyId, userId]
      );
      return rowCount === 1;
    },
    async remove(userId, babyId) {
      await db.query(
        `DELETE FROM baby_photos
         WHERE baby_id IN (
           SELECT b.id FROM babies b JOIN members m ON m.family_id = b.family_id
           WHERE b.id = $1 AND m.user_id = $2
         )`,
        [babyId, userId]
      );
    }
  };
}
