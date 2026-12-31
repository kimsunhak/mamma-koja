import { getRepositories } from "@/lib/api/database-client";
import { refuse } from "@/lib/api/watch-request";

export async function POST() {
  const pairing = await getRepositories().watches.startPairing(Date.now());
  return pairing
    ? Response.json(pairing, { status: 201 })
    : refuse(503, "지금은 연결할 수 없어요. 10분 뒤에 다시 시도해 주세요.");
}
