import assert from "node:assert/strict";
import { test } from "node:test";
import { pickCoreAreas } from "../src/features/operator/areas/pickCoreAreas.ts";

// 첫 지도 화면에 맞출 중심 지역 고르기

const toArea = (name, latitude, longitude, videoCount) => ({ name, latitude, longitude, videoCount });

test("a far-away area with a single video is left out of the core areas", () => {
  const areas = [
    toArea("종로", 37.57, 126.98, 40),
    toArea("명동", 37.56, 126.98, 30),
    toArea("홍대", 37.556, 126.923, 20),
    toArea("강남", 37.498, 127.027, 8),
    toArea("북한산", 37.66, 126.98, 1),
  ];
  const names = pickCoreAreas(areas).map((area) => area.name);
  assert.ok(names.includes("종로") && names.includes("명동"));
  assert.ok(!names.includes("북한산"));
});

test("all areas are kept when every area is outside Seoul", () => {
  const areas = [toArea("수원", 37.26, 127.03, 5), toArea("인천", 37.46, 126.7, 3)];
  assert.equal(pickCoreAreas(areas).length, 2);
});

test("a single area is returned as is", () => {
  const areas = [toArea("성수동", 37.54, 127.05, 7)];
  assert.deepEqual(pickCoreAreas(areas), areas);
});

test("areas outside Seoul are ignored when some areas are inside", () => {
  const areas = [toArea("성수동", 37.54, 127.05, 7), toArea("수원", 37.26, 127.03, 50)];
  assert.deepEqual(pickCoreAreas(areas).map((area) => area.name), ["성수동"]);
});
