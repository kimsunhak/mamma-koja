import "server-only";
import { mkdirSync } from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import {
  createRecordRepository,
  migrate,
  type RecordRepository,
} from "./records/repository";

// 개발 서버가 모듈을 다시 불러올 때마다 데이터베이스 연결이 쌓이는 것을 막는다.
const globalStore = globalThis as typeof globalThis & {
  recordRepository?: RecordRepository;
};

export function getRecordRepository(): RecordRepository {
  if (!globalStore.recordRepository) {
    const dataDir = path.resolve(
      /* turbopackIgnore: true */ process.env.BABY_HOUSE_DATA_DIR ?? "data",
    );
    mkdirSync(dataDir, { recursive: true });
    const db = new Database(path.join(dataDir, "baby-house.db"));
    migrate(db);
    globalStore.recordRepository = createRecordRepository(db);
  }
  return globalStore.recordRepository;
}
