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
xcodebuild -project ios/Runner.xcodeproj -scheme Runner -configuration Debug \
  -sdk iphonesimulator ARCHS=arm64 ONLY_ACTIVE_ARCH=YES \
  CONFIGURATION_BUILD_DIR="$PWD/build/ios/iphonesimulator" CODE_SIGNING_ALLOWED=NO build
```

현재 첫 화면에서 예시 궤적을 볼 수 있습니다. 영상 불러오기, 궤적 편집 및 저장은 이후 구현 범위입니다.
