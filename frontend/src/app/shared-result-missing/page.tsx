import type { Metadata } from "next";
import { NotFoundPage } from "@/features/shared/NotFoundPage";

export const metadata: Metadata = {
  title: "Shared result not found | SEOULIT",
  robots: { index: false },
};

/** 없는 공유 결과 화면: proxy.ts 가 /r/{shareId} 요청을 404 상태로 이쪽에 넘김 (주소가 틀렸거나 보관 기간이 지남) */
export default function Page() {
  return <NotFoundPage kind="sharedResult" />;
}
