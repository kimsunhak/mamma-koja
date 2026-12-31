import { z } from "zod";
import { findWatchUser, refuseUnconnected } from "@/lib/api/watch-request";
import { getWatchStatus } from "@/lib/api/watch-status-data";

const babyIdSchema = z.coerce.number().int().positive().nullable().catch(null);

export async function GET(request: Request) {
  const userId = await findWatchUser(request);
  if (userId === null) return refuseUnconnected();
  const babyId = new URL(request.url).searchParams.get("babyId");
  return Response.json(
    await getWatchStatus(userId, babyIdSchema.parse(babyId))
  );
}
