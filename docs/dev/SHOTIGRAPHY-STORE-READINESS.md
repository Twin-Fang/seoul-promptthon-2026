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

## 테스트 배포 인수인계

| 채널 | 상태 |
| --- | --- |
| Firebase App Distribution | 전용 프로젝트 `shotigraphy-twinfang`와 Android 앱을 등록했다. 오프라인 영상 편집 미리보기 APK `1.0.0 (2)`를 업로드했다. 배정된 테스터 그룹은 아직 없다. [Firebase 릴리스](https://console.firebase.google.com/project/shotigraphy-twinfang/appdistribution/app/android:kr.twinfang.shotigraphy/releases/6ll70lqoc2ebo) |
| Google Play 비공개 테스트 | Play Console 앱 레코드와 비공개 트랙을 확인할 인증된 세션이 필요하다. Firebase 업로드는 Play 비공개 테스트와 별개다. |
| Apple TestFlight | `kr.twinfang.shotigraphy` Bundle ID와 기존 팀 배포 인증서를 사용한 `Shotigraphy App Store` 배포 프로필을 등록했다. Apple API에서 이 Bundle ID의 App Store Connect 앱 레코드가 아직 확인되지 않았다. |

Firebase 수동 워크플로는 앱 전용 서비스 계정 Secret `SHOTIGRAPHY_FIREBASE_SERVICE_ACCOUNT_JSON`과 Android 배포용 키 Secret `SHOTIGRAPHY_ANDROID_KEYSTORE_BASE64`, `SHOTIGRAPHY_ANDROID_STORE_PASSWORD`, `SHOTIGRAPHY_ANDROID_KEY_ALIAS`, `SHOTIGRAPHY_ANDROID_KEY_PASSWORD`를 사용한다. 테스트 그룹을 만든 뒤 변수 `SHOTIGRAPHY_FIREBASE_TESTER_GROUP`에 그룹 별칭을 설정할 수 있다. 기본 브랜치에 워크플로가 들어온 뒤 수동으로 실행한다. 최초 Firebase 빌드는 로컬 디버그 서명으로 올렸으므로 배포 서명이 달라지는 첫 빌드는 기존 테스트 설치를 제거한 뒤 설치한다.

App Store Connect에서 새 앱 레코드를 생성할 때 iOS, 기본 언어 한국어, Bundle ID `kr.twinfang.shotigraphy`, 내부 SKU `shotigraphy-ios`를 선택한다. 앱 레코드가 준비되면 서명한 IPA를 업로드해 처리가 끝난 뒤 TestFlight 그룹에 빌드와 요청자가 지정한 테스터를 추가한다. 외부 테스터에게 배포할 경우 첫 빌드의 베타 심사가 필요할 수 있다. [앱 레코드 생성](https://developer.apple.com/help/app-store-connect/create-an-app-record/add-a-new-app/) · [TestFlight 외부 테스터](https://developer.apple.com/help/app-store-connect/test-a-beta-version/invite-external-testers/)
