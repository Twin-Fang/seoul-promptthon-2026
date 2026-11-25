import type { Metadata } from "next";
import { NotFoundPage } from "@/features/shared/NotFoundPage";

export const metadata: Metadata = {
  title: "Page not found | SEOULIT",
};

/** 없는 주소 (404) */
export default function NotFound() {
  return <NotFoundPage />;
}
