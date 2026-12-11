/** 장면 캡처 주소: 방금 받은 base64 > 저장소 경로 > 없음 */
export function toSceneImageSource(
  scene: { thumbnailBase64?: string | null; imageUrl?: string | null } | undefined,
): string | null {
  if (scene?.thumbnailBase64) {
    return `data:image/jpeg;base64,${scene.thumbnailBase64}`;
  }
  return scene?.imageUrl || null;
}
