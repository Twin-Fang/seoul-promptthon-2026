import type { Metadata } from "next";
import { DashboardPage } from "@/features/dashboard/DashboardPage";

export const metadata: Metadata = {
  title: "서울릿 재단 대시보드",
};

/** 재단 대시보드 (/dashboard) */
export default function Page() {
  return <DashboardPage />;
}
