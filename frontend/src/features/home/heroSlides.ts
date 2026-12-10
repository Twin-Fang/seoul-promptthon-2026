/** 히어로 배경 목록: 사진을 늘리려면 public/home 에 넣고 한 줄 추가 */
export interface HeroSlide {
  slideKey: string;
  imageSource: string;
  // 같은 사진의 보여 줄 위치 (시안 사진 1장을 4개 구도로 사용)
  focusClassName: string;
}

const HANGANG_IMAGE = "/home/hero-hangang.jpg";

export const heroSlides: HeroSlide[] = [
  { slideKey: "center", imageSource: HANGANG_IMAGE, focusClassName: "object-center" },
  { slideKey: "city", imageSource: HANGANG_IMAGE, focusClassName: "object-left" },
  { slideKey: "sky", imageSource: HANGANG_IMAGE, focusClassName: "object-top" },
  { slideKey: "river", imageSource: HANGANG_IMAGE, focusClassName: "object-right-bottom" },
];
