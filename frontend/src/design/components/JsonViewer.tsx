import { joinClassNames } from "../joinClassNames";
import { CopyButton } from "./CopyButton";

interface JsonViewerProps {
  // 그대로 보여 줄 값 (객체·배열)
  jsonValue: unknown;
  viewerLabel: string;
  copyLabel: string;
  copiedLabel: string;
}

type JsonTokenKind = "key" | "string" | "number" | "literal" | "plain";

// JSON 글자 조각 4종: 키("..":) 잉크, 문자열 초록, 숫자 주홍, true·false·null 주홍 기울임
const JSON_TOKEN_PATTERN =
  /("(?:\\.|[^"\\])*")(\s*:)?|(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)|\b(true|false|null)\b/g;

const classNameByTokenKind: Record<JsonTokenKind, string> = {
  key: "text-text font-semibold",
  string: "text-verified",
  number: "text-accent-text",
  literal: "text-accent-text italic",
  plain: "text-text-muted",
};

/** 들여쓴 JSON 글자 > 색 구분용 조각 목록 (글자만 다룸) */
function toJsonTokens(
  jsonText: string,
): Array<{ kind: JsonTokenKind; text: string }> {
  const tokens: Array<{ kind: JsonTokenKind; text: string }> = [];
  let lastIndex = 0;
  for (const match of jsonText.matchAll(JSON_TOKEN_PATTERN)) {
    const matchIndex = match.index ?? 0;
    if (matchIndex > lastIndex) {
      tokens.push({ kind: "plain", text: jsonText.slice(lastIndex, matchIndex) });
    }
    if (match[1] !== undefined) {
      tokens.push({ kind: match[2] ? "key" : "string", text: match[1] });
      if (match[2]) {
        tokens.push({ kind: "plain", text: match[2] });
      }
    } else if (match[3] !== undefined) {
      tokens.push({ kind: "number", text: match[3] });
    } else {
      tokens.push({ kind: "literal", text: match[0] });
    }
    lastIndex = matchIndex + match[0].length;
  }
  if (lastIndex < jsonText.length) {
    tokens.push({ kind: "plain", text: jsonText.slice(lastIndex) });
  }
  return tokens;
}

/** JSON 보기: 들여쓰기 + 글자색 구분(React 글자로만 그림) + 복사 */
export function JsonViewer({
  jsonValue,
  viewerLabel,
  copyLabel,
  copiedLabel,
}: JsonViewerProps) {
  const jsonText = JSON.stringify(jsonValue, null, 2) ?? "null";
  return (
    <figure className="flex flex-col gap-2">
      <figcaption className="flex items-center justify-between gap-3">
        <span className="label-caps">{viewerLabel}</span>
        <CopyButton
          getTextToCopy={() => jsonText}
          label={copyLabel}
          copiedLabel={copiedLabel}
        />
      </figcaption>
      <pre
        tabIndex={0}
        className="max-h-96 overflow-auto rounded-sm border border-border bg-surface-muted p-4 font-mono text-xs leading-relaxed tracking-normal"
      >
        <code>
          {toJsonTokens(jsonText).map((token, tokenIndex) => (
            <span
              key={tokenIndex}
              className={joinClassNames(classNameByTokenKind[token.kind])}
            >
              {token.text}
            </span>
          ))}
        </code>
      </pre>
    </figure>
  );
}
