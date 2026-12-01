# 새찬공 초기화 설계

새찬공은 골프 영상에 공의 궤적을 그리는 독립 모바일 앱이다. 한국어 표시 이름은 새찬공, 영어와 그 외 언어의 표시 이름은 Shotigraphy로 설정한다.

서울릿과 분리된 Flutter 프로젝트를 `apps/shotigraphy`에 둔다. 초기화 범위는 iOS·Android 실행 설정, 현지화한 첫 화면, 기본 검증이다. 영상 선택, 궤적 편집, 영상 저장은 후속 작업이다.

후속 기능 설계는 [온디바이스 공 추적 및 영상 편집](2026-12-02-shotigraphy-on-device-tracking-design.md)에 정리한다.

제품 전체의 구성은 [제품 기반 설계](2026-12-02-shotigraphy-product-foundation.md)에 정리한다.
