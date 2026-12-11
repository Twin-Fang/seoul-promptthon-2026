import type { Metadata } from "next";
import { DashboardPage } from "@/features/dashboard/DashboardPage";

export const metadata: Metadata = {
  title: "서울릿 관리자",
  robots: { index: false, follow: false },
};

/** 재단 관리자 화면 (/admin) */
export default function Page() {
  return <DashboardPage />;
}
