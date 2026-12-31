import { createFamilyRepository } from "@/lib/api/families";
import { openDatabase } from "@/lib/api/open-database";
import { createSchema } from "@/lib/api/schema";
import { appOrigin } from "@/lib/server-config";

async function main() {
  const db = openDatabase();
  await createSchema(db);
  const { rows } = await db.query("SELECT 1 FROM users WHERE is_app_admin");
  if (rows.length > 0) {
    console.error(
      "앱 관리자가 이미 있어요. 앱의 설정에서 새 가족 링크를 만들어 주세요."
    );
    process.exitCode = 1;
  } else {
    const families = createFamilyRepository(db);
    const token = await families.issueFirstFamilyInvite(Date.now());
    console.log(
      `이 링크로 첫 가족을 만든 사람이 앱 관리자가 돼요. 7일 안에 한 번만 쓸 수 있으니 다른 사람에게 보내지 마세요.\n\n${appOrigin()}/invite/${token}`
    );
  }
  await db.end();
}

void main();
