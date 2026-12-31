import { cn } from "@mamma-koja/ui/lib/utils";
import Image from "next/image";

/** 화면에서 가장 크게 보이는 크기 */
const DISPLAY_PX = 80;

export function BabyPhoto({
  photoId,
  name,
  className
}: {
  photoId: string;
  name: string;
  className?: string;
}) {
  return (
    <Image
      src={`/api/baby-photos/${photoId}`}
      alt={`${name} 사진`}
      width={DISPLAY_PX}
      height={DISPLAY_PX}
      // 이미지 최적화 서버는 로그인 쿠키를 보내지 않아 사진을 읽지 못한다.
      unoptimized
      className={cn("shrink-0 rounded-full object-cover", className)}
    />
  );
}
