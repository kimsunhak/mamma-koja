import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import type { Pool } from "pg";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi
} from "vitest";
import { startLocalStorage } from "../../../tests/local-storage";
import {
  type AlbumPhotoRepository,
  createAlbumPhotoRepository
} from "./album-photos";
import { type BabyRepository, createBabyRepository } from "./babies";
import { openPhotoStorage, type PhotoStorage } from "./photo-storage";
import { addFamily, addMember, NOW, openTestDatabase } from "./test-database";

const LARGE = new Uint8Array([0xff, 0xd8, 0xff, 1]);
const THUMBNAIL = new Uint8Array([0xff, 0xd8, 0xff, 2]);
const photoAt = (takenAt: number) => ({
  takenAt,
  image: LARGE,
  thumbnail: THUMBNAIL
});

const dir = mkdtempSync(path.join(tmpdir(), "mamma-koja-album-"));
let server: Awaited<ReturnType<typeof startLocalStorage>>;
let storage: PhotoStorage;
let db: Pool;
let babies: BabyRepository;
let album: AlbumPhotoRepository;
let adminId: number;
let grandma: number;
let outsider: number;
let babyId: number;

beforeAll(async () => {
  server = await startLocalStorage({ port: 0, dir });
  storage = openPhotoStorage({ url: server.url, secretKey: "test" });
});

afterAll(async () => {
  await server.close();
  rmSync(dir, { recursive: true });
});

beforeEach(async () => {
  rmSync(path.join(dir, "album"), { recursive: true, force: true });
  await storage.prepare();
  db = await openTestDatabase();
  babies = createBabyRepository(db);
  album = createAlbumPhotoRepository(db, storage);
  const family = await addFamily(db, "콩이");
  adminId = family.adminId;
  grandma = await addMember(db, family, "할머니");
  outsider = (await addFamily(db, "이웃")).adminId;
  for (const name of ["콩이", "팥이"]) {
    await babies.add(adminId, family.familyId, {
      name,
      birthDate: "2026-10-17"
    });
  }
  babyId = (await babies.list(adminId))[0]!.id;
});

const storedFiles = () =>
  readdirSync(path.join(dir, "album"), { recursive: true }).filter((name) =>
    String(name).endsWith(".jpg")
  );

const takenTimes = async (limit = 10) =>
  (await album.list(adminId, babyId, limit)).map(({ takenAt }) => takenAt);

describe("앨범 저장소", () => {
  it("구성원이 올린 사진을 같은 가족이 최근에 찍은 순서로 본다", async () => {
    for (const takenAt of [NOW - 2, NOW, NOW - 1]) {
      expect(await album.add(grandma, babyId, photoAt(takenAt))).toBe(true);
    }
    expect(await takenTimes()).toEqual([NOW, NOW - 1, NOW - 2]);
    expect(await takenTimes(2)).toEqual([NOW, NOW - 1]);
    expect(await album.countByBaby(adminId)).toEqual(new Map([[babyId, 3]]));

    const [photo] = await album.list(adminId, babyId, 1);
    expect(await album.read(adminId, photo!.id, "large")).toEqual(LARGE);
    expect(await album.read(adminId, photo!.id, "thumbnail")).toEqual(
      THUMBNAIL
    );
  });

  it("다른 가족은 사진을 보거나 올리거나 지울 수 없다", async () => {
    expect(await album.add(outsider, babyId, photoAt(NOW))).toBe(false);
    expect(storedFiles()).toEqual([]);

    await album.add(adminId, babyId, photoAt(NOW));
    const [photo] = await album.list(adminId, babyId, 1);
    expect(await album.list(outsider, babyId, 10)).toEqual([]);
    expect(await album.read(outsider, photo!.id, "large")).toBeNull();
    expect((await album.countByBaby(outsider)).size).toBe(0);
    await album.remove(outsider, photo!.id);
    expect(await album.read(adminId, photo!.id, "large")).toEqual(LARGE);
  });

  it("사진을 지우면 파일도 지우고, 다시 지워도 실패하지 않는다", async () => {
    await album.add(adminId, babyId, photoAt(NOW));
    await album.add(adminId, babyId, photoAt(NOW - 1));
    const [photo] = await album.list(adminId, babyId, 1);
    await album.remove(grandma, photo!.id);
    await album.remove(grandma, photo!.id);
    expect(await takenTimes()).toEqual([NOW - 1]);
    expect(storedFiles()).toHaveLength(2);
  });

  it("파일을 지우지 못하면 목록에 남아 다시 지울 수 있다", async () => {
    await album.add(adminId, babyId, photoAt(NOW));
    const [photo] = await album.list(adminId, babyId, 1);
    vi.spyOn(storage, "remove").mockRejectedValueOnce(new Error("끊김"));
    await expect(album.remove(adminId, photo!.id)).rejects.toThrow("끊김");
    expect(await takenTimes()).toEqual([NOW]);
  });

  it("중간에 실패하면 목록과 파일을 모두 남기지 않는다", async () => {
    const save = storage.save;
    vi.spyOn(storage, "save")
      .mockImplementationOnce(save)
      .mockRejectedValueOnce(new Error("끊김"));
    await expect(album.add(adminId, babyId, photoAt(NOW))).rejects.toThrow(
      "끊김"
    );
    expect(await takenTimes()).toEqual([]);
    expect(storedFiles()).toEqual([]);
  });

  it("올리는 사이에 아기를 지우면 파일을 남기지 않는다", async () => {
    const save = storage.save;
    vi.spyOn(storage, "save").mockImplementationOnce(async (...file) => {
      await save(...file);
      await babies.remove(adminId, babyId);
    });
    expect(await album.add(adminId, babyId, photoAt(NOW))).toBe(false);
    expect(storedFiles()).toEqual([]);
  });

  it("지운 아기의 파일만 지운다", async () => {
    const siblingId = (await babies.list(adminId))[1]!.id;
    await album.add(adminId, babyId, photoAt(NOW));
    await album.add(adminId, siblingId, photoAt(NOW));
    await album.removeFilesOfRemovedBaby(babyId);
    expect(storedFiles()).toHaveLength(4);

    await babies.remove(adminId, babyId);
    await album.removeFilesOfRemovedBaby(babyId);
    expect(
      storedFiles().every((name) => String(name).startsWith(`${siblingId}/`))
    ).toBe(true);
    expect(storedFiles()).toHaveLength(2);
  });
});
