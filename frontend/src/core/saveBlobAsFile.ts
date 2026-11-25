/**
 * 받은 파일 내용 > 브라우저 내려받기 (임시 주소 생성 > 클릭 > 해제)
 */
export function saveBlobAsFile(fileContent: Blob, fileName: string): void {
  const temporaryUrl = URL.createObjectURL(fileContent);
  const downloadAnchor = document.createElement("a");
  downloadAnchor.href = temporaryUrl;
  downloadAnchor.download = fileName;
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  downloadAnchor.remove();
  URL.revokeObjectURL(temporaryUrl);
}
