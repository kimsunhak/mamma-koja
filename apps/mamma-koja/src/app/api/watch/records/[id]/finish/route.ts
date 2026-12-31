import { z } from "zod";
import { getRepositories } from "@/lib/api/database-client";
import {
  findWatchUser,
  readJson,
  refuse,
  refuseUnconnected
} from "@/lib/api/watch-request";
import { parseFinishInput } from "@/lib/record-input";

const GONE = "다른 기기에서 이미 바꾼 기록이에요.";

const idSchema = z.coerce.number().int().positive();

export async function POST(
  request: Request,
  { params }: RouteContext<"/api/watch/records/[id]/finish">
) {
  const userId = await findWatchUser(request);
  if (userId === null) return refuseUnconnected();

  const id = idSchema.safeParse((await params).id);
  if (!id.success) return refuse(409, GONE);
  const parsed = parseFinishInput(await readJson(request));
  if (!parsed.ok) return refuse(400, parsed.message);

  const finished = await getRepositories().records.finish(
    userId,
    id.data,
    Date.now(),
    parsed.input.amountMl
  );
  return finished ? new Response(null, { status: 204 }) : refuse(409, GONE);
}
