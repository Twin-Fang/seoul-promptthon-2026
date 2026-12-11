/** 장소별 다른 쇼츠 (GET /api/places/{placeKey}/shorts): videoUrl 은 등장 시점(t=초) 포함, 조회수는 모르면 null */
export interface PlaceShort {
  videoId: string;
  videoUrl: string;
  language: string | null;
  title: string | null;
  channelTitle: string | null;
  viewCount: number | null;
  appearanceSeconds: number;
}
