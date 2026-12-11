import type { Metadata } from "next";
import { LikesPage } from "@/features/likes/LikesPage";

export const metadata: Metadata = {
  title: "Likes | SEOULIT",
};

/** 좋아요한 장소 (/likes) */
export default function Page() {
  return <LikesPage />;
}
