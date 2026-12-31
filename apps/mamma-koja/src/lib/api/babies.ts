import type { Pool } from "pg";
import type { Baby, BabyProfile } from "./baby-types";
import { inTransaction } from "./open-database";

/** 모든 함수는 보는 사람이 속한 가족의 아기만 다룬다. */
export type BabyRepository = {
  /** 가족에 들어온 순서, 그 안에서 추가한 순서 */
  list(userId: number): Promise<Baby[]>;
  /** 그 가족의 구성원이 아니면 false */
  add(userId: number, familyId: string, profile: BabyProfile): Promise<boolean>;
  /** 고칠 아기가 없으면 false */
  update(userId: number, id: number, profile: BabyProfile): Promise<boolean>;
  /** 기록도 함께 지운다. 관리자가 아니거나 가족의 마지막 아기면 false */
  remove(userId: number, id: number): Promise<boolean>;
};

export function createBabyRepository(db: Pool): BabyRepository {
  return {
    async list(userId) {
      const { rows } = await db.query<Baby>(
        `SELECT b.id, b.family_id AS "familyId", b.name, b.birth_date AS "birthDate",
           p.id AS "photoId"
         FROM babies b
           JOIN members m ON m.family_id = b.family_id
           LEFT JOIN baby_photos p ON p.baby_id = b.id
         WHERE m.user_id = $1 ORDER BY m.id, b.id`,
        [userId]
      );
      return rows;
    },
    async add(userId, familyId, { name, birthDate }) {
      const { rowCount } = await db.query(
        `INSERT INTO babies (family_id, name, birth_date)
         SELECT family_id, $1, $2 FROM members
         WHERE family_id = $3 AND user_id = $4`,
        [name, birthDate, familyId, userId]
      );
      return rowCount === 1;
    },
    async update(userId, id, { name, birthDate }) {
      const { rowCount } = await db.query(
        `UPDATE babies SET name = $1, birth_date = $2
         WHERE id = $3 AND family_id IN (
           SELECT family_id FROM members WHERE user_id = $4
         )`,
        [name, birthDate, id, userId]
      );
      return rowCount === 1;
    },
    remove(userId, id) {
      return inTransaction(db, async (transaction) => {
        // 두 아기를 동시에 지우면 마지막 아기까지 지울 수 있어 가족별로 하나씩 한다.
        await transaction.query(
          `SELECT 1 FROM families
           WHERE id = (SELECT family_id FROM babies WHERE id = $1) FOR UPDATE`,
          [id]
        );
        const { rowCount } = await transaction.query(
          `DELETE FROM babies
           WHERE id = $1
             AND family_id IN (
               SELECT family_id FROM members
               WHERE user_id = $2 AND role = 'admin'
             )
             AND EXISTS (
               SELECT 1 FROM babies sibling
               WHERE sibling.family_id = babies.family_id
                 AND sibling.id <> babies.id
             )`,
          [id, userId]
        );
        return rowCount === 1;
      });
    }
  };
}
