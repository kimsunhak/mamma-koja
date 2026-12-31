import { z } from "zod";
import { getRepositories } from "@/lib/api/database-client";
import { getWatchDay } from "@/lib/api/watch-day-data";
import {
  findWatchUser,
  readJson,
  refuse,
  refuseUnconnected
} from "@/lib/api/watch-request";
import { parseRecordInput } from "@/lib/record-input";
import { isDateKey } from "@/lib/time";

const bodySchema = z.object({
  babyId: z.number().int().positive(),
  record: z.unknown()
});

const querySchema = z.object({
  babyId: z.coerce.number().int().positive(),
  date: z.string().refine(isDateKey).nullable()
});

export async function GET(request: Request) {
  const userId = await findWatchUser(request);
  if (userId === null) return refuseUnconnected();

  const { searchParams } = new URL(request.url);
  const query = querySchema.safeParse({
    babyId: searchParams.get("babyId"),
    date: searchParams.get("date")
  });
  if (!query.success) return refuse(400, "볼 수 없는 날짜예요.");
  const { babyId, date } = query.data;
  return Response.json(await getWatchDay(userId, babyId, date));
}

export async function POST(request: Request) {
  const userId = await findWatchUser(request);
  if (userId === null) return refuseUnconnected();

  const body = bodySchema.safeParse(await readJson(request));
  if (!body.success) return refuse(400, "아기를 골라 주세요.");
  const parsed = parseRecordInput(body.data.record, Date.now());
  if (!parsed.ok) return refuse(400, parsed.message);

  const id = await getRepositories().records.createOnce(
    userId,
    body.data.babyId,
    parsed.input
  );
  return id === null
    ? refuse(409, "아기 정보가 바뀌어서 저장하지 않았어요.")
    : Response.json({ id }, { status: 201 });
}
