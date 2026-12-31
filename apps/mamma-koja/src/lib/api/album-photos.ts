import { randomUUID } from "node:crypto";
import type { Pool } from "pg";
import {
  ALBUM_PHOTO_SIZES,
  type AlbumPhoto,
  type AlbumPhotoSize,
  type NewAlbumPhoto
} from "./album-photo-types";
import type { PhotoStorage } from "./photo-storage";

/** `userId` 를 받는 함수는 그 사람이 속한 가족의 사진만 다룬다. */
export type AlbumPhotoRepository = {
  /** 최근에 찍은 순서 */
  list(userId: number, babyId: number, limit: number): Promise<AlbumPhoto[]>;
  /** 볼 수 있는 사진이 없으면 null */
  read(
    userId: number,
    photoId: string,
    size: AlbumPhotoSize
  ): Promise<Uint8Array | null>;
  /** 사진을 넣을 아기가 없으면 false */
  add(userId: number, babyId: number, photo: NewAlbumPhoto): Promise<boolean>;
  /** 이미 지운 사진이면 아무 일도 하지 않는다. */
  remove(userId: number, photoId: string): Promise<void>;
  /** 사진이 없는 아기는 들어 있지 않다. */
  countByBaby(userId: number): Promise<Map<number, number>>;
  /** 지운 아기의 사진 파일을 지운다. 아기가 남아 있으면 아무 일도 하지 않는다. */
  removeFilesOfRemovedBaby(babyId: number): Promise<void>;
};

/** `$1` 은 보는 사람이다. */
const FAMILY_BABIES = `(
  SELECT b.id FROM babies b JOIN members m ON m.family_id = b.family_id
  WHERE m.user_id = $1
)`;

const pathOf = (babyId: number, photoId: string, size: AlbumPhotoSize) =>
  `${babyId}/${photoId}-${size}.jpg`;

const allPathsOf = (babyId: number, photoId: string) =>
  ALBUM_PHOTO_SIZES.map((size) => pathOf(babyId, photoId, size));

export function createAlbumPhotoRepository(
  db: Pool,
  storage: PhotoStorage
): AlbumPhotoRepository {
  async function babyIdOf(userId: number, photoId: string) {
    const { rows } = await db.query<{ baby_id: number }>(
      `SELECT baby_id FROM album_photos
       WHERE id = $2 AND baby_id IN ${FAMILY_BABIES}`,
      [userId, photoId]
    );
    return rows[0]?.baby_id ?? null;
  }

  return {
    async list(userId, babyId, limit) {
      const { rows } = await db.query<AlbumPhoto>(
        `SELECT id, taken_at AS "takenAt" FROM album_photos
         WHERE baby_id = $2 AND baby_id IN ${FAMILY_BABIES}
         ORDER BY taken_at DESC, id LIMIT $3`,
        [userId, babyId, limit]
      );
      return rows;
    },
    async read(userId, photoId, size) {
      const babyId = await babyIdOf(userId, photoId);
      return babyId === null
        ? null
        : storage.read(pathOf(babyId, photoId, size));
    },
    async add(userId, babyId, { takenAt, image, thumbnail }) {
      const { rowCount: canAdd } = await db.query(
        `SELECT 1 FROM babies WHERE id = $2 AND id IN ${FAMILY_BABIES}`,
        [userId, babyId]
      );
      if (!canAdd) return false;

      const id = randomUUID();
      let added = false;
      try {
        // 파일을 먼저 올려야 목록에 열리지 않는 사진이 생기지 않는다.
        await storage.save(pathOf(babyId, id, "large"), image);
        await storage.save(pathOf(babyId, id, "thumbnail"), thumbnail);
        // 올리는 사이에 아기가 지워지거나 가족에서 나갔을 수 있다.
        const { rowCount } = await db.query(
          `INSERT INTO album_photos (id, baby_id, taken_at)
           SELECT $3, id, $4 FROM babies
           WHERE id = $2 AND id IN ${FAMILY_BABIES}`,
          [userId, babyId, id, takenAt]
        );
        added = rowCount === 1;
      } finally {
        if (!added) await storage.remove(allPathsOf(babyId, id));
      }
      return added;
    },
    async remove(userId, photoId) {
      const babyId = await babyIdOf(userId, photoId);
      if (babyId === null) return;
      // 파일을 먼저 지운다. 중간에 실패해도 목록에 남아 있어 다시 지울 수 있다.
      await storage.remove(allPathsOf(babyId, photoId));
      await db.query(
        `DELETE FROM album_photos
         WHERE id = $2 AND baby_id IN ${FAMILY_BABIES}`,
        [userId, photoId]
      );
    },
    async countByBaby(userId) {
      const { rows } = await db.query<{ baby_id: number; total: number }>(
        `SELECT baby_id, count(*) AS total FROM album_photos
         WHERE baby_id IN ${FAMILY_BABIES} GROUP BY baby_id`,
        [userId]
      );
      return new Map(rows.map((row) => [row.baby_id, row.total]));
    },
    async removeFilesOfRemovedBaby(babyId) {
      const { rowCount } = await db.query(
        "SELECT 1 FROM babies WHERE id = $1",
        [babyId]
      );
      if (!rowCount) await storage.removeFolder(String(babyId));
    }
  };
}
