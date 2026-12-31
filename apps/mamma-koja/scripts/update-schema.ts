import { openDatabase } from "@/lib/api/open-database";
import { createSchema } from "@/lib/api/schema";

async function main() {
  const db = openDatabase();
  await createSchema(db);
  await db.end();
  console.log("데이터베이스에 없던 테이블을 만들었어요. 기록은 그대로예요.");
}

void main();
