import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shotigraphy/main.dart';

void main() {
  for (final (locale, title, subtitle) in [
    (const Locale('ko', 'KR'), '새찬공', '골프공 궤적 편집기'),
    (const Locale('en', 'US'), 'Shotigraphy', 'Golf shot tracer'),
    (const Locale('fr', 'FR'), 'Shotigraphy', 'Golf shot tracer'),
  ]) {
    testWidgets('${locale.toLanguageTag()} 첫 화면', (tester) async {
      final dispatcher = tester.binding.platformDispatcher;
      // 테스트 종료 시 기기 언어 모의 설정을 되돌린다.
      addTearDown(dispatcher.clearLocalesTestValue);
      dispatcher.localesTestValue = [locale];
      await tester.pumpWidget(const ShotigraphyApp());
      await tester.pumpAndSettle();

      expect(find.text(title), findsOneWidget);
      expect(find.text(subtitle), findsOneWidget);
    });
  }
}
