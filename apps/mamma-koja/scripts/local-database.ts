import { startLocalPostgres } from "../tests/local-postgres";

async function main() {
  const [port, dataDir] = process.argv.slice(2);
  const url = await startLocalPostgres({ port: Number(port), dataDir });
  console.log(`데이터베이스를 켰어요: ${url}`);
}

void main();
