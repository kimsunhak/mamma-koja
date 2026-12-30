import "server-only";
import { mkdirSync } from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import {
  type BabyProfileRepository,
  createBabyProfileRepository,
  migrateBabyProfile
} from "./baby-profile";
import {
  createRecordRepository,
  migrate,
  type RecordRepository
} from "./records";

/** 앱 폴더에서 실행하므로 저장소 루트의 `data` 를 가리킨다. */
const DEFAULT_DATA_DIR = "../../data";

type Repositories = {
  record: RecordRepository;
  babyProfile: BabyProfileRepository;
};

// 개발 서버가 모듈을 다시 불러올 때마다 데이터베이스 연결이 쌓이는 것을 막는다.
const globalStore = globalThis as typeof globalThis & {
  repositories?: Repositories;
};

function openRepositories(): Repositories {
  const dataDir = path.resolve(
    /* turbopackIgnore: true */ process.env.MAMMA_KOJA_DATA_DIR ??
      DEFAULT_DATA_DIR
  );
  mkdirSync(dataDir, { recursive: true });
  const db = new Database(path.join(dataDir, "mamma-koja.db"));
  migrate(db);
  migrateBabyProfile(db);
  return {
    record: createRecordRepository(db),
    babyProfile: createBabyProfileRepository(db)
  };
}

function getRepositories(): Repositories {
  globalStore.repositories ??= openRepositories();
  return globalStore.repositories;
}

export function getRecordRepository(): RecordRepository {
  return getRepositories().record;
}

export function getBabyProfileRepository(): BabyProfileRepository {
  return getRepositories().babyProfile;
}
