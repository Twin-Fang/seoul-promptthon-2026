// 서울 소식 카드 기간 문구: 날짜는 UTC 로 읽어 월·일만 표시
import assert from "node:assert/strict";
import { test } from "node:test";
import { toSeoulCardPeriod } from "../src/features/traveler/toSeoulCardPeriod.ts";

test("ko 기간", () => {
  assert.equal(
    toSeoulCardPeriod("2026-12-11", "2027-01-31", "ko", "상시"),
    "12.11 ~ 1.31",
  );
});

test("en 기간", () => {
  assert.equal(
    toSeoulCardPeriod("2026-12-11", "2027-01-31", "en", "Year-round"),
    "Dec 11 – Jan 31",
  );
});

test("하루", () => {
  assert.equal(toSeoulCardPeriod("2026-12-12", "2026-12-12", "ko", "상시"), "12.12");
});

test("상시", () => {
  assert.equal(toSeoulCardPeriod("2024-08-23", "2029-12-30", "ko", "상시"), "상시");
});

test("없음", () => {
  assert.equal(toSeoulCardPeriod(null, null, "ko", "상시"), null);
  assert.equal(toSeoulCardPeriod("2026-12-12", null, "ko", "상시"), null);
  assert.equal(toSeoulCardPeriod(null, "2026-12-12", "ko", "상시"), null);
});

test("날짜를 읽을 수 없으면 기간 없음 (던지지 않음)", () => {
  for (const uiLanguage of ["ko", "en"]) {
    assert.equal(toSeoulCardPeriod("", "2026-12-12", uiLanguage, "상시"), null);
    assert.equal(toSeoulCardPeriod("2026-12-12", "garbage", uiLanguage, "상시"), null);
    assert.equal(toSeoulCardPeriod("2026-12-11T00:00:00", "2026-12-12", uiLanguage, "상시"), null);
  }
});

test("시작이 끝보다 늦으면 기간 없음", () => {
  assert.equal(toSeoulCardPeriod("2026-12-13", "2026-12-12", "ko", "상시"), null);
});
