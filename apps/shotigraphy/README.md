# 새찬공 · Shotigraphy

골프 영상에 공의 비행 궤적을 그리기 위한 Flutter 앱입니다. 한국어 기기에는 새찬공, 영어를 포함한 다른 언어의 기기에는 Shotigraphy로 표시합니다.

## 로컬에서 실행

Flutter SDK와 실행할 플랫폼의 개발 환경을 준비합니다. iOS 15 이상에는 Xcode, Android에는 Android SDK가 필요합니다.

```sh
flutter pub get
flutter run
```

```sh
flutter analyze
flutter test
flutter build ios --simulator
flutter build apk --debug
```

Apple Silicon에서 Flutter 3.38.9와 Xcode의 시뮬레이터 빌드가 아키텍처 오류를 내면 arm64를 지정해 빌드할 수 있습니다.

```sh
flutter build ios --simulator --config-only
xcodebuild -workspace ios/Runner.xcworkspace -scheme Runner -configuration Debug \
  -sdk iphonesimulator ARCHS=arm64 ONLY_ACTIVE_ARCH=YES \
  CONFIGURATION_BUILD_DIR="$PWD/build/ios/iphonesimulator" CODE_SIGNING_ALLOWED=NO build
```

기기의 사진 보관함에서 영상을 열어 일시 정지하고 공의 위치를 찍습니다. 시간 슬라이더와 프레임 이동 버튼을 사용해 다음 위치를 선택할 수 있습니다. 프레임 시간을 읽을 수 없는 영상은 0.1초 단위로 이동합니다. 선 스타일, 색상, 굵기를 설정하고 재생해 궤적을 미리 확인합니다. 합성 영상 저장은 후속 구현 범위입니다.
