import assert from "node:assert/strict";
import { test } from "node:test";
import { createBatchedLookup } from "../src/core/batchedLookup.ts";
import { toPlaceShortsKeyByName } from "../src/core/placeShortsKey.ts";
import { likesMessages } from "../src/i18n/likesMessages.ts";

// 좋아요 카드의 관련 쇼츠 수: 키 모으기(요청 1번), 같은 키 1번만, 실패는 null, 9개 언어 문구 (#291)

test("100ms 안에 들어온 카드들의 키를 한 번의 요청으로 묻고 같은 키는 1번만 보냄", async () => {
  const requestedBatches = [];
  const lookup = createBatchedLookup(
    async (keys) => {
      requestedBatches.push(keys);
      return Object.fromEntries(keys.map((key, index) => [key, index + 10]));
    },
    5,
    50,
  );
  const results = await Promise.all([lookup("official:a"), lookup("name:b"), lookup("official:a")]);
  assert.deepEqual(requestedBatches, [["official:a", "name:b"]]);
  assert.deepEqual(results, [10, 11, 10]);
  assert.equal(await lookup("name:b"), 11);
  assert.equal(requestedBatches.length, 1);
});

test("한 번에 묻는 수를 넘으면 나눠서 요청", async () => {
  const requestedBatches = [];
  const lookup = createBatchedLookup(async (keys) => {
    requestedBatches.push(keys.length);
    return Object.fromEntries(keys.map((key) => [key, 1]));
  }, 5, 2);
  await Promise.all(["a", "b", "c", "d", "e"].map(lookup));
  assert.deepEqual(requestedBatches, [2, 2, 1]);
});

test("요청이 실패하면 그 키들은 null (카드는 쇼츠 줄을 숨김)", async () => {
  const lookup = createBatchedLookup(async () => {
    throw new Error("network");
  }, 5, 50);
  assert.deepEqual(await Promise.all([lookup("a"), lookup("b")]), [null, null]);
});

test("응답에 없는 키는 null", async () => {
  const lookup = createBatchedLookup(async () => ({}), 5, 50);
  assert.equal(await lookup("a"), null);
});

test("이름 키는 서버와 같은 정규화, 글자가 없으면 null", () => {
  assert.equal(toPlaceShortsKeyByName("Gamkkot-dang Cafe!"), "name:gamkkotdangcafe");
  assert.equal(toPlaceShortsKeyByName("!!"), null);
});

test("9개 언어 모두 쇼츠 수 문구가 숫자를 포함", () => {
  const languages = Object.keys(likesMessages);
  assert.equal(languages.length, 9);
  for (const language of languages) {
    assert.match(likesMessages[language].formatRelatedShortsCount(54), /54/, language);
  }
  assert.equal(likesMessages.ko.formatRelatedShortsCount(54), "관련 쇼츠 54개");
});
