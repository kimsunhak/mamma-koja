import { expect, it } from "vitest";
import { ALBUM_STEP, parseAlbumLimit } from "./album-limit";

it("주소에 적힌 개수만큼 보여주고, 잘못된 값이면 처음 개수로 보여준다", () => {
  expect(parseAlbumLimit("120")).toBe(120);
  for (const wrong of [undefined, "", "-1", "0", "1.5", "많이", ["1", "2"]]) {
    expect(parseAlbumLimit(wrong)).toBe(ALBUM_STEP);
  }
});
