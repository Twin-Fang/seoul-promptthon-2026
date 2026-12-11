import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

// 비짓서울 웹훅은 Next 서버가 데이터 서버로 그대로 전달 (받는 쪽 주소는 환경변수로만 줌)

test("the webhook rewrite comes before the general api rewrite", () => {
  const source = readFileSync(new URL("../next.config.ts", import.meta.url), "utf8");
  const webhook = source.indexOf('"/api/webhooks/visitseoul"');
  assert.ok(webhook > -1);
  assert.ok(webhook < source.indexOf('"/api/:path*"'));
});

test("the webhook is not forwarded to a default address", () => {
  const source = readFileSync(new URL("../next.config.ts", import.meta.url), "utf8");
  assert.doesNotMatch(source, /DATA_SERVER_ORIGIN\s*(\?\?|\|\|)/);
});

test("the webhook rewrite is added only when the data server origin is set", () => {
  const source = readFileSync(new URL("../next.config.ts", import.meta.url), "utf8");
  assert.match(source, /process\.env\.DATA_SERVER_ORIGIN/);
  assert.match(source, /dataServerOrigin\s*\?/);
});
