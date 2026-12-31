import { ALBUM_PHOTO_SIZES } from "@/lib/api/album-photo-types";
import { getRepositories } from "@/lib/api/database-client";
import { getViewer } from "@/lib/api/viewer";

const HEADERS = {
  "Content-Type": "image/jpeg",
  "X-Content-Type-Options": "nosniff",
  // 올린 사진은 바뀌지 않는다. 가족만 보는 사진이라 공용 캐시에는 남기지 않는다.
  "Cache-Control": "private, max-age=31536000, immutable"
};

export async function GET(
  _request: Request,
  { params }: RouteContext<"/api/album-photos/[id]/[size]">
) {
  const viewer = await getViewer();
  if (!viewer) return new Response(null, { status: 401 });
  const { id, size: requested } = await params;
  const size = ALBUM_PHOTO_SIZES.find((name) => name === requested);
  const image =
    size && (await getRepositories().albumPhotos.read(viewer.id, id, size));
  if (!image) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(image), { headers: HEADERS });
}
