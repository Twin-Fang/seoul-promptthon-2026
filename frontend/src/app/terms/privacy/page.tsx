import type { Metadata } from "next";
import { PrivacyPolicyPage } from "@/features/legal/PrivacyPolicyPage";

export const metadata: Metadata = {
  title: "Privacy policy | SEOULIT",
};

/** 개인정보처리방침 (/terms/privacy) */
export default function Page() {
  return <PrivacyPolicyPage />;
}
