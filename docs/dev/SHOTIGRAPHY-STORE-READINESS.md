# 새찬공 스토어 등록 준비

- 앱 이름은 한국어 **새찬공**, 영어 **Shotigraphy**다.
- iOS Bundle ID와 Android 패키지 ID 후보는 `kr.twinfang.shotigraphy`다. 양쪽 콘솔과 서명 자료의 가용성을 확인한 다음 첫 스토어 업로드에 사용한다.
- 계정 없이 첫 실행에서 로컬 편집을 시작한다. 영상 처리 및 모델 실행에는 네트워크가 필요하지 않다. 구매·복원에는 플랫폼 스토어 연결이 필요할 수 있다.

## Android 비공개 테스트

1. Play Console의 기존 조직과 앱 목록을 확인한다. 새찬공 앱 레코드를 만들거나 이미 같은 앱의 레코드가 있으면 그 레코드를 사용한다.
2. 새찬공에 적용 가능한 업로드 키와 Play App Signing 설정을 확인한다. 기존 앱의 키를 쓰는 경우 해당 앱 키 정책과 접근 권한을 먼저 검증한다.
3. 로그인 없이 로컬 편집을 완료하는 기능과 서명된 AAB를 준비한다. 앱 콘텐츠, 개인정보 처리방침, 데이터 보안, 콘텐츠 등급, 연락처를 실제 빌드에 맞춰 입력한다.
4. 비공개 트랙과 테스터 명단 또는 그룹을 연결하고 AAB를 배포한다. 참여 링크로 설치와 업데이트를 확인한다. 신규 개인 개발자 계정은 적용되는 경우 최소 12명이 연속 14일 참여하는 조건을 확인한다. [Google Play 테스트 요건](https://support.google.com/googleplay/android-developer/answer/14151465)
5. 테스트 빌드에서 비행기 모드 편집, 한국어·영어 표시, 무료 워터마크, 구매 복원 및 오류 상태를 확인한다.

## iOS 등록과 테스트 준비

1. 기존 Apple Developer 팀에서 새찬공 Bundle ID, App Store Connect 레코드와 역할을 확인한다.
2. 팀 배포 인증서와 App Store용 프로비저닝 프로필이 새찬공에 유효한지 확인한다.
3. 로컬 영상 선택, 결과 저장, 앱 개인정보 답변, 기본 언어 및 영문 메타데이터를 확인한다. 테스트가 가능해지면 TestFlight에서 설치와 기기별 결과를 확인한다. [Apple 앱 레코드 생성](https://developer.apple.com/help/app-store-connect/create-an-app-record/add-a-new-app/)
4. StoreKit 구독 및 평생 이용권은 초기 판매 범위를 정한 뒤 실제 스토어 상품과 연결한다.

## 현재 상태

초기 앱은 개발용 빌드다. 스토어 콘솔 앱 레코드, 배포 서명, 서명된 업로드, 비공개 트랙과 초대 명단은 확인이 필요하다. 개인정보 관련 답변과 스크린샷은 구현이 끝난 기능을 기준으로 작성한다. 이 배포 준비는 서울릿 배포 워크플로와 분리한다.

## Android 서명 설정

`apps/shotigraphy/android/key.properties.example`을 참고해서 Git에서 제외되는 `android/key.properties`를 로컬에 만든다. 자동화에서는 `SHOTIGRAPHY_SIGNING_PROPERTIES`에 설정 파일의 절대 경로를 지정할 수 있다. 키 경로가 상대 경로이면 설정 파일이 있는 폴더를 기준으로 읽는다.

```sh
cd apps/shotigraphy
flutter build appbundle --release
jarsigner -verify build/app/outputs/bundle/release/app-release.aab
```

설정 파일이 없으면 릴리스 산출물은 서명되지 않는다. 업로드 전에는 서명 확인 결과와 Play Console에 등록된 업로드 인증서를 대조한다.

## 스토어 메타데이터 초안

| 항목 | 한국어 | 영어 |
| --- | --- | --- |
| 앱 이름 | 새찬공 | Shotigraphy |
| 짧은 소개 | 골프 영상에 공의 궤적을 그려 보세요. | Draw your golf shot's flight path on video. |

핵심 화면이 준비되면 영상 선택, 시간에 맞춰 그려지는 궤적, 스타일 선택, 저장 미리보기 순서로 스크린샷을 준비한다. 가격·구매 혜택 문구는 스토어 상품 구성과 일치하는지 확인한 뒤 사용한다.
