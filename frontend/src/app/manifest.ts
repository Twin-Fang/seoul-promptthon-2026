import type { MetadataRoute } from "next";
import { readTokenColor } from "@/design/readTokenColor";

// 공유 대상(share_target): 표준 타입에 아직 없어 따로 붙임
type ManifestWithShareTarget = MetadataRoute.Manifest & {
  share_target: {
    action: string;
    method: "GET";
    enctype: "application/x-www-form-urlencoded";
    params: { title: string; text: string; url: string };
  };
};

/** 웹 앱 매니페스트: 홈 화면 설치, Android 공유 시트에서 여행자 화면(/?url=&text=)으로 진입 */
export default function manifest(): ManifestWithShareTarget {
  return {
    name: "SEOULIT 서울릿",
    short_name: "SEOULIT",
    description:
      "Find the Seoul places in a short video, matched against official Seoul Tourism data.",
    start_url: "/",
    display: "standalone",
    background_color: readTokenColor("canvas").light,
    theme_color: readTokenColor("accent").light,
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    share_target: {
      action: "/",
      method: "GET",
      enctype: "application/x-www-form-urlencoded",
      params: { title: "title", text: "text", url: "url" },
    },
  };
}
