import { getRepositories } from "@/lib/api/database-client";
import { getViewer } from "@/lib/api/viewer";

const HEADERS = {
  "Content-Type": "image/jpeg",
  "X-Content-Type-Options": "nosniff",
  // 사진을 바꾸면 주소도 달라진다. 가족만 보는 사진이라 공용 캐시에는 남기지 않는다.
  "Cache-Control": "private, max-age=31536000, immutable"
};

export async function GET(
  _request: Request,
  { params }: RouteContext<"/api/baby-photos/[id]">
) {
  const viewer = await getViewer();
  if (!viewer) return new Response(null, { status: 401 });
  const { id } = await params;
  const image = await getRepositories().babyPhotos.find(viewer.id, id);
  if (!image) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(image), { headers: HEADERS });
}
