import { NextResponse, type NextRequest } from "next/server";
import { isSharedAnalysisMissingOnServer } from "@/api/seoulitServerApiClient";
import { SHARED_RESULT_PATH_PREFIX } from "@/core/routes";

// 없는 공유 결과를 그리는 화면 (app/shared-result-missing/page.tsx)
const SHARED_RESULT_MISSING_PATH = "/shared-result-missing";
const HTTP_STATUS_NOT_FOUND = 404;

/**
 * 공유 결과 주소(/r/{shareId}) 사전 확인: 백엔드에 없는 결과면 404 상태 + 안내 화면
 * 페이지 안의 notFound() 는 본문을 흘려보내는 방식이라 상태가 200 으로 나감 > 응답 시작 전에 여기서 판정
 */
export async function proxy(request: NextRequest) {
  const shareId = decodeURIComponent(
    request.nextUrl.pathname.slice(SHARED_RESULT_PATH_PREFIX.length),
  );
  if (shareId === "" || !(await isSharedAnalysisMissingOnServer(shareId))) {
    return NextResponse.next();
  }
  return NextResponse.rewrite(new URL(SHARED_RESULT_MISSING_PATH, request.url), {
    status: HTTP_STATUS_NOT_FOUND,
  });
}

export const config = {
  matcher: "/r/:shareId",
};
