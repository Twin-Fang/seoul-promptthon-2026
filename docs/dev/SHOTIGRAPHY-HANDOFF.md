<!-- projectops:report -->
# 새찬공 인수인계 보고서

새찬공은 한국어 표시 이름이며, 영어 표시 이름은 Shotigraphy다. 앱은 서울릿 저장소의 [별도 Flutter 프로젝트](../../apps/shotigraphy/README.md)로 관리한다. iOS와 Android 앱 식별자는 모두 `kr.twinfang.shotigraphy`다. 이 보고서는 기능 기준 커밋 `94bae26`과 테스트 배포 상태를 정리한다.

## 구현 및 검증 범위

| 영역 | 현재 상태 | 검증 |
| --- | --- | --- |
| 앱 기반 | 로그인 없이 시작하는 iOS·Android 초기 앱, 런처 이름 현지화, 차콜 배경과 라임 강조색의 공통 테마 | 최신 기능 커밋에서 Android와 iOS CI 통과 |
| 오프라인 편집기 | 사진 보관함 영상 선택, 재생·정지, 공 위치 추가·교체·실행 취소, 시간에 맞춘 궤적 미리보기, 다섯 가지 선 스타일과 색상·굵기 조절 | Android 에뮬레이터 비행기 모드에서 영상 선택부터 기준점 입력, 스타일 변경, 재생까지 확인 |
| 프레임 이동 | 실제 영상 프레임 타임스탬프를 사용해 앞뒤로 이동하고 정지 화면을 표시한다. 타임스탬프를 읽을 수 없는 형식은 0.1초 단위로 이동한다. | Android 가변 프레임률 샘플에서 `33 → 133 → 266 → 133ms`가 원본 프레임 시간과 일치했다. Flutter 정적 분석과 테스트 7개가 통과했다. iOS는 시뮬레이터 실행을 확인했고 프레임 이동의 실기기 검증이 남아 있다. |

[Android·iOS CI](https://github.com/Twin-Fang/seoul-promptthon-2026/actions/runs/46687656709) · [프레임 검증 보고서](https://github.com/Twin-Fang/seoul-promptthon-2026/issues/32#issuecomment-7317137234)

```mermaid
flowchart TD
  A["기기에 저장된 영상 선택"] --> B["영상 프레임 이동"]
  B --> C["공 위치 입력과 스타일 선택"]
  C --> D["시간에 맞춰 궤적 미리보기"]
  D -. 후속 구현 .-> E["원본 영상에 합성하고 저장"]
```

## 배포 상태

| 채널 | 확인 결과 | 재개 조건 |
| --- | --- | --- |
| Firebase App Distribution | 전용 Firebase 프로젝트 `shotigraphy-twinfang`에 Android APK `1.0.0 (3)`을 업로드했다. 현재 테스터 그룹은 연결되지 않았다. | 테스터 그룹을 연결한다. 수동 CI는 워크플로가 기본 브랜치에 들어오고 앱 전용 서비스 계정 및 Android 서명 Secret이 연결된 뒤 실행할 수 있다. |
| Google Play 비공개 테스트 | 앱 레코드, 업로드 서명 및 비공개 트랙은 미확인이고 설치 가능한 비공개 릴리스는 아직 없다. | 인증된 Play Console에서 앱을 확인하고 실제 업로드 키로 서명한 AAB, 테스트 트랙, 테스터 그룹을 연결한다. |
| Apple TestFlight | Bundle ID와 기존 인증서를 사용하는 `Shotigraphy App Store` 프로필을 등록했다. 서명한 IPA `1.0.0 (2)`를 로컬에 보관했다. 이 IPA에는 이후 추가한 프레임 이동이 포함되지 않는다. App Store Connect 앱 레코드가 없어 업로드가 거절됐고 요청한 테스터 초대는 발송되지 않았다. | 인증된 App Store Connect에서 앱 레코드를 만든 뒤 최신 소스로 다시 서명하고 업로드한다. 빌드가 처리되면 TestFlight 그룹에 빌드와 요청한 테스터를 추가하고 초대 상태를 확인한다. |

[Firebase 최신 릴리스](https://console.firebase.google.com/project/shotigraphy-twinfang/appdistribution/app/android:kr.twinfang.shotigraphy/releases/2ra4abvg88l1g) · [스토어 준비와 서명 문서](SHOTIGRAPHY-STORE-READINESS.md) · [배포 보고서](https://github.com/Twin-Fang/seoul-promptthon-2026/issues/34#issuecomment-7317015440)

로컬 IPA 경로는 워크트리의 `apps/shotigraphy/build/testflight/shotigraphy-1.0.0+2.ipa`다. 빌드 산출물과 `docs/projectops/` 생성물은 Git에서 제외한다. 서명 키와 테스터 연락처는 보고서에 기록하지 않는다.

## 남은 기능과 작업 이슈

| 순서 | 작업 |
| --- | --- |
| 1 | 현재 수동 궤적과 스타일을 원본 영상에 합성해 로컬에 저장한다. 원본 오디오 동기와 세로·가로 방향을 검증한다. [편집기 #32](https://github.com/Twin-Fang/seoul-promptthon-2026/issues/32) |
| 2 | 편집기 공통 컴포넌트와 글라스 스타일, 세부 효과·애니메이션 조절을 구현하고 접근성을 검증한다. [디자인 시스템 #31](https://github.com/Twin-Fang/seoul-promptthon-2026/issues/31) |
| 3 | 카메라 흔들림 보정, 기기 내 자동 공 추적·예측, 불확실한 구간의 수동 보정, 모델 비교 환경을 구현한다. [온디바이스 추적 #28](https://github.com/Twin-Fang/seoul-promptthon-2026/issues/28) |
| 4 | 무료 워터마크와 유료 스타일 이용 권한을 구현하고 스토어 구독·평생 이용권·복원을 연결한다. [구매 #29](https://github.com/Twin-Fang/seoul-promptthon-2026/issues/29) |
| 5 | iOS·Android 실기기에서 비행기 모드 영상 저장, 추적 정확도, 메모리와 시간, 구매 복원을 검증한다. [실기기 검증 #30](https://github.com/Twin-Fang/seoul-promptthon-2026/issues/30) |
| 6 | 스토어 테스트 채널을 연결하고 실제 테스터 설치 및 초대 상태를 확인한다. [출시 준비 #34](https://github.com/Twin-Fang/seoul-promptthon-2026/issues/34) |

[제품·디자인 설계](../superpowers/specs/2026-12-02-shotigraphy-product-foundation.md) · [온디바이스 추적 설계](../superpowers/specs/2026-12-02-shotigraphy-on-device-tracking-design.md) · [기반 이슈 #33](https://github.com/Twin-Fang/seoul-promptthon-2026/issues/33)

팀 GBrain에는 `pro-brain/seoulit/shotigraphy-on-device-foundation`과 `pro-brain/seoulit/shotigraphy-beta-distribution-handoff`를 남겼다.
