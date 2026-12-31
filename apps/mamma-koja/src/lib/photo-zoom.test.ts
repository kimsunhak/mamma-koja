import { describe, expect, it } from "vitest";
import { MAX_SCALE, moveZoom, NO_ZOOM } from "./photo-zoom";

const FRAME = { width: 300, height: 200 };

const fingers = (distance: number, x = 0, y = 0) => [
  { x: x - distance / 2, y },
  { x: x + distance / 2, y }
];

describe("moveZoom", () => {
  it("두 손가락을 벌린 만큼 커지고, 손가락 사이의 자리는 움직이지 않는다", () => {
    const zoom = moveZoom(NO_ZOOM, fingers(50, 60), fingers(100, 60), FRAME);
    expect(zoom).toEqual({ scale: 2, x: -60, y: 0 });
  });

  it("원래 크기보다 작아지거나 한도보다 커지지 않는다", () => {
    expect(moveZoom(NO_ZOOM, fingers(100), fingers(20), FRAME)).toEqual(
      NO_ZOOM
    );
    const zoom = moveZoom(NO_ZOOM, fingers(10), fingers(300), FRAME);
    expect(zoom.scale).toBe(MAX_SCALE);
  });

  it("확대한 사진을 한 손가락으로 옮기되 빈 곳은 보이지 않는다", () => {
    const zoomed = { scale: 2, x: 0, y: 0 };
    const from = [{ x: 0, y: 0 }];
    expect(moveZoom(zoomed, from, [{ x: 40, y: -30 }], FRAME)).toEqual({
      scale: 2,
      x: 40,
      y: -30
    });
    expect(moveZoom(zoomed, from, [{ x: 999, y: -999 }], FRAME)).toEqual({
      scale: 2,
      x: 150,
      y: -100
    });
  });

  it("확대하지 않은 사진은 한 손가락으로 움직이지 않는다", () => {
    const moved = moveZoom(
      NO_ZOOM,
      [{ x: 0, y: 0 }],
      [{ x: 50, y: 50 }],
      FRAME
    );
    expect(moved).toEqual(NO_ZOOM);
  });
});
