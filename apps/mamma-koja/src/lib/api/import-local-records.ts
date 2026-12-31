import type { DatabaseSync, SQLOutputValue } from "node:sqlite";
import type { Pool, PoolClient } from "pg";
import { inTransaction } from "./open-database";

const RECORD_COLUMNS = [
  "kind",
  "started_at",
  "ended_at",
  "milk",
  "amount_ml",
  "contents"
] as const;

export type ImportResult =
  | { ok: true; familyName: string; babies: number; records: number }
  | { ok: false; message: string };

type SourceRow = Record<string, SQLOutputValue>;

/** 가족을 구분하지 않던 데이터베이스의 아기와 기록을 하나뿐인 가족에게 옮긴다. */
export async function importLocalRecords(
  source: DatabaseSync,
  target: Pool
): Promise<ImportResult> {
  const babies = source
    .prepare("SELECT id, name, birth_date FROM babies ORDER BY id")
    .all();
  const records = source.prepare("SELECT * FROM records ORDER BY id").all();
  const orphans = records.filter((record) => record.baby_id === null).length;
  if (orphans > 0) {
    return {
      ok: false,
      message: `누구의 것인지 모르는 기록이 ${orphans}개 있어요. 기존 앱에서 아기 정보를 먼저 넣어 주세요.`
    };
  }

  return inTransaction(target, async (transaction) => {
    const { rows: families } = await transaction.query<{
      id: string;
      name: string;
    }>("SELECT id, name FROM families");
    const [family] = families;
    if (!family || families.length > 1) {
      return {
        ok: false,
        message: `가족이 하나일 때만 옮길 수 있어요. 지금은 ${families.length}개예요.`
      };
    }
    const { rows: existing } = await transaction.query(
      "SELECT 1 FROM babies LIMIT 1"
    );
    if (existing.length > 0) {
      return {
        ok: false,
        message:
          "이미 아기가 있어서 옮기지 않았어요. 두 번 옮기면 기록이 겹쳐요."
      };
    }

    for (const baby of babies) {
      const { rows } = await transaction.query<{ id: number }>(
        `INSERT INTO babies (family_id, name, birth_date)
         VALUES ($1, $2, $3) RETURNING id`,
        [family.id, baby.name, baby.birth_date]
      );
      for (const record of records) {
        if (record.baby_id !== baby.id) continue;
        await insertRecord(transaction, rows[0]!.id, record);
      }
    }
    return {
      ok: true,
      familyName: family.name,
      babies: babies.length,
      records: records.length
    };
  });
}

async function insertRecord(
  transaction: PoolClient,
  babyId: number,
  record: SourceRow
) {
  await transaction.query(
    `INSERT INTO records (baby_id, ${RECORD_COLUMNS.join(", ")})
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [babyId, ...RECORD_COLUMNS.map((column) => record[column])]
  );
}
