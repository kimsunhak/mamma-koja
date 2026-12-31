import { StorageClient } from "@supabase/storage-js";
import { photoStorageConfig } from "@/lib/server-config";

const BUCKET = "album";
/** Storage 가 한 번에 돌려주는 파일 목록의 최대 개수 */
const LIST_LIMIT = 1000;

/** 실패하면 던진다. */
export type PhotoStorage = {
  /** 비공개 저장 공간이 없으면 만든다. */
  prepare(): Promise<void>;
  save(path: string, image: Uint8Array): Promise<void>;
  read(path: string): Promise<Uint8Array>;
  /** 이미 없는 파일은 넘어간다. */
  remove(paths: string[]): Promise<void>;
  removeFolder(folder: string): Promise<void>;
};

export function openPhotoStorage(config = photoStorageConfig()): PhotoStorage {
  const client = new StorageClient(
    `${config.url}/storage/v1`,
    { apikey: config.secretKey, Authorization: `Bearer ${config.secretKey}` },
    // Next.js 가 응답을 서버에 저장해 두지 않게 한다.
    (input, init) => fetch(input, { ...init, cache: "no-store" })
  ).throwOnError();
  const files = client.from(BUCKET).throwOnError();

  return {
    async prepare() {
      const { data: buckets } = await client.listBuckets();
      if (buckets?.some(({ id }) => id === BUCKET)) return;
      await client.createBucket(BUCKET, { public: false });
    },
    async save(path, image) {
      await files.upload(path, Buffer.from(image), {
        contentType: "image/jpeg"
      });
    },
    async read(path) {
      const { data } = await files.download(path);
      if (!data) throw new Error(`사진 파일을 읽지 못했다: ${path}`);
      return new Uint8Array(await data.arrayBuffer());
    },
    async remove(paths) {
      if (paths.length > 0) await files.remove(paths);
    },
    async removeFolder(folder) {
      let found: number;
      do {
        const { data } = await files.list(folder, { limit: LIST_LIMIT });
        const paths = (data ?? []).map(({ name }) => `${folder}/${name}`);
        await this.remove(paths);
        found = paths.length;
      } while (found === LIST_LIMIT);
    }
  };
}
