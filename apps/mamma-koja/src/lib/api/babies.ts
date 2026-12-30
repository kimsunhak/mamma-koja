import type { Client } from "@libsql/client";
import type { Baby, BabyProfile } from "./baby-types";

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

export function createBabyRepository(db: Client): BabyRepository {
  return {
    async list(userId) {
      const { rows } = await db.execute({
        sql: `SELECT b.id, b.family_id, b.name, b.birth_date
              FROM babies b JOIN members m ON m.family_id = b.family_id
              WHERE m.user_id = ? ORDER BY m.rowid, b.id`,
        args: [userId]
      });
      return rows.map((row) => ({
        id: Number(row.id),
        familyId: String(row.family_id),
        name: String(row.name),
        birthDate: String(row.birth_date)
      }));
    },
    async add(userId, familyId, { name, birthDate }) {
      const { rowsAffected } = await db.execute({
        sql: `INSERT INTO babies (family_id, name, birth_date)
              SELECT family_id, :name, :birthDate FROM members
              WHERE family_id = :familyId AND user_id = :userId`,
        args: { userId, familyId, name, birthDate }
      });
      return rowsAffected === 1;
    },
    async update(userId, id, { name, birthDate }) {
      const { rowsAffected } = await db.execute({
        sql: `UPDATE babies SET name = :name, birth_date = :birthDate
              WHERE id = :id AND family_id IN (
                SELECT family_id FROM members WHERE user_id = :userId
              )`,
        args: { userId, id, name, birthDate }
      });
      return rowsAffected === 1;
    },
    async remove(userId, id) {
      const [removed] = await db.batch(
        [
          {
            sql: `DELETE FROM babies
                  WHERE id = :id
                    AND family_id IN (
                      SELECT family_id FROM members
                      WHERE user_id = :userId AND role = 'admin'
                    )
                    AND EXISTS (
                      SELECT 1 FROM babies sibling
                      WHERE sibling.family_id = babies.family_id
                        AND sibling.id <> babies.id
                    )`,
            args: { userId, id }
          },
          // 데이터베이스가 외래 키를 검사하지 않는 설정이어도 기록이 남지 않게 한다.
          {
            sql: `DELETE FROM records WHERE baby_id = :id
                    AND NOT EXISTS (SELECT 1 FROM babies WHERE id = :id)`,
            args: { id }
          }
        ],
        "write"
      );
      return removed?.rowsAffected === 1;
    }
  };
}
