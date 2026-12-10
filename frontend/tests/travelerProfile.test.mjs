// 내 정보 저장값 검사: 모르는 값은 버리고, 선택은 눌러서 켜고 끔
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  emptyTravelerProfile,
  parseTravelerProfile,
  toggleInList,
  toggleSingle,
} from "../src/features/profile/travelerProfile.ts";

test("missing or broken stored text gives an empty profile", () => {
  assert.deepEqual(parseTravelerProfile(null), emptyTravelerProfile);
  assert.deepEqual(parseTravelerProfile("{not json"), emptyTravelerProfile);
  assert.deepEqual(parseTravelerProfile("null"), emptyTravelerProfile);
});

test("only known values are kept", () => {
  const stored = JSON.stringify({
    countryCode: "JP",
    ageGroup: "twenties",
    gender: "robot",
    interests: ["cafe", "nope", "nightView"],
    conditions: "budget",
  });
  assert.deepEqual(parseTravelerProfile(stored), {
    countryCode: "JP",
    ageGroup: "twenties",
    gender: null,
    interests: ["cafe", "nightView"],
    conditions: [],
  });
});

test("pressing a selected choice again clears it", () => {
  assert.equal(toggleSingle(null, "twenties"), "twenties");
  assert.equal(toggleSingle("twenties", "twenties"), null);
  assert.deepEqual(toggleInList(["cafe"], "food"), ["cafe", "food"]);
  assert.deepEqual(toggleInList(["cafe", "food"], "cafe"), ["food"]);
});
