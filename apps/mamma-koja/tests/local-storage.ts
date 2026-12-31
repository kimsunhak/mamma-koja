import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { createServer, type IncomingMessage } from "node:http";
import type { AddressInfo } from "node:net";
import path from "node:path";

async function readBody(request: IncomingMessage): Promise<Buffer> {
  const chunks: Buffer[] = [];
  for await (const chunk of request) chunks.push(chunk as Buffer);
  return Buffer.concat(chunks);
}

/** Supabase Storage 대신 `dir` 에 파일을 저장한다. 앱이 쓰는 요청만 흉내 낸다. */
export async function startLocalStorage({
  port,
  dir
}: {
  port: number;
  dir: string;
}) {
  const server = createServer(async (request, response) => {
    const { pathname } = new URL(request.url ?? "/", "http://127.0.0.1");
    const route = decodeURIComponent(pathname).replace("/storage/v1/", "");
    const [kind, ...rest] = route.split("/");
    const answer = (status: number, body: unknown) => {
      response.writeHead(status, { "content-type": "application/json" });
      response.end(JSON.stringify(body));
    };
    /** 저장 폴더 밖을 가리키는 이름은 막는다. */
    const fileOf = (...names: string[]) => {
      const file = path.resolve(dir, ...names);
      if (!file.startsWith(path.resolve(dir) + path.sep)) {
        throw new Error(`저장 폴더 밖의 파일이다: ${file}`);
      }
      return file;
    };

    try {
      const body = await readBody(request);
      if (kind === "bucket" && request.method === "GET") {
        const names = await readdir(dir).catch(() => []);
        return answer(
          200,
          names.map((id) => ({ id, name: id, public: false }))
        );
      }
      if (kind === "bucket" && request.method === "POST") {
        const { id } = JSON.parse(body.toString()) as { id: string };
        await mkdir(fileOf(id), { recursive: true });
        return answer(200, { name: id });
      }
      if (kind === "object" && rest[0] === "list") {
        const { prefix, limit } = JSON.parse(body.toString()) as {
          prefix: string;
          limit: number;
        };
        const names = await readdir(fileOf(rest[1]!, prefix)).catch(() => []);
        return answer(
          200,
          names.slice(0, limit).map((name) => ({ name }))
        );
      }
      if (kind === "object" && request.method === "POST") {
        const file = fileOf(...rest);
        await mkdir(path.dirname(file), { recursive: true });
        await writeFile(file, body, { flag: "wx" });
        return answer(200, { Id: rest.join("/"), Key: rest.join("/") });
      }
      if (kind === "object" && request.method === "GET") {
        const image = await readFile(fileOf(...rest)).catch(() => null);
        if (!image) {
          return answer(400, { statusCode: "404", message: "not found" });
        }
        response.writeHead(200, { "content-type": "image/jpeg" });
        return response.end(image);
      }
      if (kind === "object" && request.method === "DELETE") {
        const { prefixes } = JSON.parse(body.toString()) as {
          prefixes: string[];
        };
        await Promise.all(
          prefixes.map((name) => rm(fileOf(rest[0]!, name), { force: true }))
        );
        return answer(
          200,
          prefixes.map((name) => ({ name }))
        );
      }
      return answer(200, {});
    } catch (error) {
      answer(500, { message: String(error) });
    }
  });
  await new Promise<void>((resolve) =>
    server.listen(port, "127.0.0.1", resolve)
  );
  const { port: opened } = server.address() as AddressInfo;
  return {
    url: `http://127.0.0.1:${opened}`,
    close: () => new Promise((resolve) => server.close(resolve))
  };
}
