/** 히어로 배경 목록: 배열 순서 = 전환 순서. 사진을 늘리려면 public/home 에 넣고 한 줄 추가 */
export interface HeroSlide {
  slideKey: string;
  imageSource: string;
}

// 순서는 디자이너 지정 (Figma 71:2938 > 231:174 > 231:320 > 231:466)
export const heroSlides: HeroSlide[] = [
  { slideKey: "hangang-sunset", imageSource: "/home/hero-hangang-sunset.jpg" },
  { slideKey: "palace-tower", imageSource: "/home/hero-palace-tower.jpg" },
  { slideKey: "cheonggyecheon", imageSource: "/home/hero-cheonggyecheon.jpg" },
  { slideKey: "deoksugung", imageSource: "/home/hero-deoksugung.jpg" },
];
