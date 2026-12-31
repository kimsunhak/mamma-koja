import { migrateDatabase } from "@/lib/api/migrate-database";
import { openDatabase } from "@/lib/api/open-database";
import { openPhotoStorage } from "@/lib/api/photo-storage";
import { migrationDatabaseUrl } from "@/lib/server-config";

async function main() {
  // 미리보기 배포는 아직 병합하지 않은 코드라 운영 환경을 바꾸면 안 된다.
  if (process.env.VERCEL_ENV !== "production") {
    console.log(
      "운영 배포가 아니어서 데이터베이스와 사진 저장 공간을 바꾸지 않았어요."
    );
    return;
  }
  await openPhotoStorage().prepare();
  console.log("사진 저장 공간을 확인했어요.");
  const db = openDatabase(migrationDatabaseUrl());
  try {
    const applied = await migrateDatabase(db);
    console.log(
      applied.length > 0
        ? `데이터베이스를 바꿨어요: ${applied.join(", ")}`
        : "데이터베이스에 바꿀 것이 없어요."
    );
  } finally {
    await db.end();
  }
}

void main();
