/**
 * 장소 세분류 판정: 지도 업종 문자열 > 장소 이름 > 데이터 분류 코드
 * 지도 업종은 카카오 분류 형식 ("음식점 > 카페")
 */
export type PlaceKind =
  | "attraction"
  | "restaurant"
  | "cafe"
  | "bar"
  | "market"
  | "shopping"
  | "heritage"
  | "culture"
  | "nature"
  | "view"
  | "street"
  | "accommodation"
  | "festival"
  | "activity"
  | "place";

interface PlaceKindSource {
  category: string | null;
  businessType?: string | null;
  name?: string | null;
}

type KindRule = [PlaceKind, RegExp];

// 지도 업종 규칙 (위에서부터 먼저 맞는 것)
const BUSINESS_TYPE_RULES: KindRule[] = [
  ["cafe", /카페|커피|제과|베이커리|디저트/],
  ["bar", /술집|주점|호프|와인바|칵테일/],
  ["restaurant", /^음식점|한식|일식|중식|양식|분식|식당/],
  ["market", /시장(?!조사)/],
  ["heritage", /문화유적|고궁|사찰|성당|한옥/],
  ["culture", /박물관|미술관|전시|공연|극장|갤러리|도서관|문화시설/],
  ["view", /전망대|야경/],
  ["nature", /공원|수목원|식물원|하천|호수|폭포|계곡|해변|둘레길/],
  ["street", /테마거리|골목|거리/],
  ["accommodation", /숙박|호텔|게스트하우스|펜션|모텔/],
  ["activity", /테마파크|놀이|체험|스포츠|레저|아쿠아리움|동물원/],
  ["shopping", /백화점|쇼핑|마트|면세|편집숍|판매/],
  ["festival", /축제|행사/],
  ["attraction", /관광|명소/],
];

// 장소 이름 규칙: 이름만으로 뜻이 분명한 낱말
const NAME_RULES: KindRule[] = [
  ["market", /시장$|\bmarket\b/i],
  ["heritage", /(경복|창덕|창경|덕수|경희|운현)궁|종묘|한옥마을|성곽|\bpalace\b|hanok village/i],
  ["culture", /박물관|미술관|갤러리|극장|\b(museum|gallery|theater)\b/i],
  ["view", /전망대|타워$|\b(observatory|tower)\b/i],
  ["nature", /공원$|한강|숲길|숲$|둘레길|\b(park|forest)\b/i],
  ["street", /거리$|골목|\b(street|alley)\b/i],
  ["cafe", /카페|커피|\b(cafe|café|coffee)\b/i],
];

// 이름으로 다시 나누지 않는 분류 ("시장 칼국수" 같은 상호 오판 방지)
const FIXED_CATEGORY_CODES = ["accommodation", "festival"];

const CATEGORY_CODE_KINDS: readonly string[] = [
  "attraction",
  "restaurant",
  "shopping",
  "market",
  "cafe",
  "accommodation",
  "festival",
];

/** 장소 > 화면에 보일 세분류 (판단 근거가 없으면 place) */
export function toPlaceKind({ category, businessType, name }: PlaceKindSource): PlaceKind {
  const code = category?.toLowerCase() ?? "";
  const fromBusinessType = findKind(BUSINESS_TYPE_RULES, businessType);
  if (fromBusinessType !== null) {
    return fromBusinessType;
  }
  const fromName = FIXED_CATEGORY_CODES.includes(code) ? null : findKind(NAME_RULES, name);
  // 음식점 분류는 카페만 이름으로 구분
  if (fromName !== null && (code !== "restaurant" || fromName === "cafe")) {
    return fromName;
  }
  return CATEGORY_CODE_KINDS.includes(code) ? (code as PlaceKind) : "place";
}

function findKind(rules: KindRule[], text: string | null | undefined): PlaceKind | null {
  if (!text) {
    return null;
  }
  return rules.find(([, pattern]) => pattern.test(text))?.[0] ?? null;
}
