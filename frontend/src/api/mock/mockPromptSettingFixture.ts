/**
 * 모의 AI 판정 프롬프트 (개발 도구): 목록, 수정(비우면 기본값 복귀), 변경 이력을 메모리에 보관
 * 실제 값과 이력은 데이터 서버가 저장
 */
import type {
  PromptSetting,
  PromptSettingChange,
  PromptSettingHistory,
  PromptSettingList,
} from "../seoulitApiTypes";
import { SeoulitApiError } from "../SeoulitApiError";

export const MOCK_PROMPT_SETTINGS_PATH = "/api/admin/prompts";
const PROMPT_SETTING_PATH_PATTERN = /^\/api\/admin\/prompts\/([^/]+)(\/history)?$/;
const MAXIMUM_VALUE_LENGTH = 10_000;

const mockDefaults: Array<Pick<PromptSetting, "key" | "description" | "defaultValue">> = [
  {
    key: "relatedContentJudgePrompt",
    description: "관련 콘텐츠 판정 프롬프트. 영상의 장소 이름과 후보는 코드가 따로 보낸다",
    defaultValue:
      "영상에 나온 장소와 후보 콘텐츠가 실제로 관련 있는지 판정한다.\n관련이 분명할 때만 related 로 답한다.",
  },
  {
    key: "placeAreaJudgePrompt",
    description: "지역 판정 프롬프트. 지역 목록은 코드가 지시문 뒤에 붙이고 장소 자료는 따로 보낸다",
    defaultValue:
      "장소 자료를 읽고 아래 지역 목록 중 하나를 고른다.\n확실하지 않으면 unknown 으로 답한다.",
  },
  {
    key: "placeCandidateJudgePrompt",
    description: "같은 이름 지점 고르기 프롬프트. 후보와 영상 속 근거는 코드가 따로 보낸다",
    defaultValue:
      "같은 이름의 지점 후보 가운데 영상 속 근거와 맞는 하나를 고른다.\n근거가 없으면 고르지 않는다.",
  },
];

// key > 관리자가 바꾼 값과 시각
const overrides = new Map<string, { value: string; updatedAt: string }>([
  [
    "placeAreaJudgePrompt",
    {
      value:
        "장소 자료를 읽고 아래 지역 목록 중 하나를 고른다.\n주소에 구 이름이 있으면 그 구의 지역을 먼저 본다.\n확실하지 않으면 unknown 으로 답한다.",
      updatedAt: "2026-12-20T05:12:00.000Z",
    },
  ],
]);
const changes: PromptSettingChange[] = [
  {
    key: "placeAreaJudgePrompt",
    oldValue: null,
    newValue: overrides.get("placeAreaJudgePrompt")?.value ?? null,
    changedBy: "admin",
    reason: "주소의 구 이름을 먼저 보도록 조정",
    changedAt: "2026-12-20T05:12:00.000Z",
  },
];

function toSetting(defaults: (typeof mockDefaults)[number]): PromptSetting {
  const override = overrides.get(defaults.key);
  return {
    ...defaults,
    value: override?.value ?? defaults.defaultValue,
    isOverridden: override !== undefined,
    updatedAt: override?.updatedAt ?? null,
  };
}

/** 경로가 프롬프트 API 면 응답, 아니면 undefined */
export function resolveMockPromptSetting(
  path: string,
  requestBody: unknown,
): PromptSettingList | PromptSetting | PromptSettingHistory | undefined {
  if (path === MOCK_PROMPT_SETTINGS_PATH) {
    return { settings: mockDefaults.map(toSetting) };
  }
  const matched = PROMPT_SETTING_PATH_PATTERN.exec(path);
  if (matched === null) {
    return undefined;
  }
  const key = decodeURIComponent(matched[1]);
  const defaults = mockDefaults.find((item) => item.key === key);
  if (defaults === undefined) {
    throw new SeoulitApiError("INVALID_INPUT", "key is invalid.", 400);
  }
  if (matched[2] !== undefined) {
    return { items: changes.filter((change) => change.key === key) };
  }
  const { value, reason } = requestBody as { value: string; reason: string | null };
  if (value.length > MAXIMUM_VALUE_LENGTH) {
    throw new SeoulitApiError("INVALID_INPUT", "value must be at most 10000 characters", 400);
  }
  const previous = toSetting(defaults);
  const newValue = value.trim() === "" ? null : value;
  const oldValue = previous.isOverridden ? previous.value : null;
  // 지금 값과 같으면 저장·이력 없음 (데이터 서버와 같음)
  if (newValue !== oldValue) {
    const changedAt = new Date().toISOString();
    if (newValue === null) {
      overrides.delete(key);
    } else {
      overrides.set(key, { value: newValue, updatedAt: changedAt });
    }
    changes.unshift({ key, oldValue, newValue, changedBy: "admin", reason: reason ?? null, changedAt });
  }
  return toSetting(defaults);
}
