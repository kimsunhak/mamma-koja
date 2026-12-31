import "server-only";
import { attachDatabasePool } from "@vercel/functions/db-connections";
import {
  type AlbumPhotoRepository,
  createAlbumPhotoRepository
} from "./album-photos";
import { type BabyRepository, createBabyRepository } from "./babies";
import {
  type BabyPhotoRepository,
  createBabyPhotoRepository
} from "./baby-photos";
import { createFamilyRepository, type FamilyRepository } from "./families";
import { openDatabase } from "./open-database";
import { openPhotoStorage } from "./photo-storage";
import { createRecordRepository, type RecordRepository } from "./records";
import { createUserRepository, type UserRepository } from "./users";
import { createWatchRepository, type WatchRepository } from "./watches";

type Repositories = {
  users: UserRepository;
  families: FamilyRepository;
  babies: BabyRepository;
  babyPhotos: BabyPhotoRepository;
  albumPhotos: AlbumPhotoRepository;
  records: RecordRepository;
  watches: WatchRepository;
};

// 개발 서버가 모듈을 다시 불러올 때마다 데이터베이스 연결이 쌓이는 것을 막는다.
const globalStore = globalThis as typeof globalThis & {
  repositories?: Repositories;
};

function openRepositories(): Repositories {
  const db = openDatabase();
  // Vercel 이 함수를 멈추기 전에 쉬는 연결을 닫게 한다.
  attachDatabasePool(db);
  return {
    users: createUserRepository(db),
    families: createFamilyRepository(db),
    babies: createBabyRepository(db),
    babyPhotos: createBabyPhotoRepository(db),
    albumPhotos: createAlbumPhotoRepository(db, openPhotoStorage()),
    records: createRecordRepository(db),
    watches: createWatchRepository(db)
  };
}

export function getRepositories(): Repositories {
  globalStore.repositories ??= openRepositories();
  return globalStore.repositories;
}
