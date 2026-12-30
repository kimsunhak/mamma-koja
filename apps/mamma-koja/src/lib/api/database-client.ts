import "server-only";
import { type BabyRepository, createBabyRepository } from "./babies";
import { createFamilyRepository, type FamilyRepository } from "./families";
import { openDatabase } from "./open-database";
import { createRecordRepository, type RecordRepository } from "./records";
import { createUserRepository, type UserRepository } from "./users";

type Repositories = {
  users: UserRepository;
  families: FamilyRepository;
  babies: BabyRepository;
  records: RecordRepository;
};

// 개발 서버가 모듈을 다시 불러올 때마다 데이터베이스 연결이 쌓이는 것을 막는다.
const globalStore = globalThis as typeof globalThis & {
  repositories?: Promise<Repositories>;
};

async function openRepositories(): Promise<Repositories> {
  const db = await openDatabase();
  return {
    users: createUserRepository(db),
    families: createFamilyRepository(db),
    babies: createBabyRepository(db),
    records: createRecordRepository(db)
  };
}

export function getRepositories(): Promise<Repositories> {
  globalStore.repositories ??= openRepositories().catch((error: unknown) => {
    // 잠깐 연결이 끊긴 것이면 다음 요청에서 다시 연결해야 한다.
    delete globalStore.repositories;
    throw error;
  });
  return globalStore.repositories;
}
