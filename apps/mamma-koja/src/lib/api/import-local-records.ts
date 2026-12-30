import type { Client, Row } from "@libsql/client";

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

/** 가족을 구분하지 않던 데이터베이스의 아기와 기록을 하나뿐인 가족에게 옮긴다. */
export async function importLocalRecords(
  source: Client,
  target: Client
): Promise<ImportResult> {
  const { rows: babies } = await source.execute(
    "SELECT id, name, birth_date FROM babies ORDER BY id"
  );
  const { rows: records } = await source.execute(
    "SELECT * FROM records ORDER BY id"
  );
  const orphans = records.filter((record) => record.baby_id === null).length;
  if (orphans > 0) {
    return {
      ok: false,
      message: `누구의 것인지 모르는 기록이 ${orphans}개 있어요. 기존 앱에서 아기 정보를 먼저 넣어 주세요.`
    };
  }

  const transaction = await target.transaction("write");
  try {
    const { rows: families } = await transaction.execute(
      "SELECT id, name FROM families"
    );
    const [family] = families;
    if (!family || families.length > 1) {
      return {
        ok: false,
        message: `가족이 하나일 때만 옮길 수 있어요. 지금은 ${families.length}개예요.`
      };
    }
    const { rows: existing } = await transaction.execute(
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
      const { rows } = await transaction.execute({
        sql: `INSERT INTO babies (family_id, name, birth_date)
              VALUES (?, ?, ?) RETURNING id`,
        args: [family.id!, baby.name!, baby.birth_date!]
      });
      const own = records.filter((record) => record.baby_id === baby.id);
      if (own.length > 0) {
        await transaction.batch(
          own.map((record) => insertRecord(rows[0]!.id as number, record))
        );
      }
    }
    await transaction.commit();
    return {
      ok: true,
      familyName: String(family.name),
      babies: babies.length,
      records: records.length
    };
  } finally {
    // 끝까지 가지 못했으면 넣은 것을 모두 되돌린다.
    transaction.close();
  }
}

function insertRecord(babyId: number, record: Row) {
  return {
    sql: `INSERT INTO records (baby_id, ${RECORD_COLUMNS.join(", ")})
          VALUES (?, ?, ?, ?, ?, ?, ?)`,
    args: [babyId, ...RECORD_COLUMNS.map((column) => record[column] ?? null)]
  };
}
