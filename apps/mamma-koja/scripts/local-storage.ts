import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { openPhotoStorage } from "@/lib/api/photo-storage";
import { startLocalStorage } from "../tests/local-storage";

async function main() {
  const [
    port,
    // 폴더를 적지 않으면 켤 때마다 빈 저장소로 시작한다.
    dir = mkdtempSync(path.join(tmpdir(), "mamma-koja-storage-"))
  ] = process.argv.slice(2);
  const { url } = await startLocalStorage({ port: Number(port), dir });
  await openPhotoStorage({ url, secretKey: "local" }).prepare();
  console.log(`사진 저장소를 켰어요: ${url}`);
}

void main();
