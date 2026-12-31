export const MAX_SCALE = 4;

/** 사진을 담은 정사각형 칸의 가운데가 (0, 0) 이다. */
export type Point = { x: number; y: number };

export type Zoom = Point & { scale: number };

export const NO_ZOOM: Zoom = { scale: 1, x: 0, y: 0 };

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

function centerOf([first, second = first]: Point[]): Point {
  return { x: (first!.x + second!.x) / 2, y: (first!.y + second!.y) / 2 };
}

function distanceOf([first, second]: Point[]): number | null {
  return first && second
    ? Math.hypot(first.x - second.x, first.y - second.y)
    : null;
}

/** 손가락이 `before` 에서 `after` 로 움직인 만큼 확대하고 옮긴다. 두 배열의 길이는 같다. */
export function moveZoom(
  zoom: Zoom,
  before: Point[],
  after: Point[],
  frameSize: number
): Zoom {
  const oldDistance = distanceOf(before);
  const newDistance = distanceOf(after);
  // 한 손가락이거나 두 손가락이 같은 자리에 있으면 크기를 바꾸지 않는다.
  const ratio = oldDistance && newDistance ? newDistance / oldDistance : 1;
  const scale = clamp(zoom.scale * ratio, 1, MAX_SCALE);

  const from = centerOf(before);
  const to = centerOf(after);
  const growth = scale / zoom.scale;
  // 이보다 더 옮기면 사진 바깥의 빈 곳이 보인다.
  const limit = (frameSize * (scale - 1)) / 2;
  const move = (axis: "x" | "y") =>
    // -0 을 0 으로 바꾼다.
    clamp(to[axis] - (from[axis] - zoom[axis]) * growth, -limit, limit) + 0;
  return { scale, x: move("x"), y: move("y") };
}
