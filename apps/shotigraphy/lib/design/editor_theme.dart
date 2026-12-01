import 'package:flutter/material.dart';

abstract final class EditorTheme {
  static const background = Color(0xFF101214);
  static const surface = Color(0xFF1A1D20);
  static const raisedSurface = Color(0xFF25292D);
  static const text = Color(0xFFF3F5F4);
  static const mutedText = Color(0xFFACB4B1);
  static const accent = Color(0xFFCBF2A2);
  static const onAccent = Color(0xFF172014);

  static const pagePadding = 24.0;
  static const panelRadius = 28.0;

  static ThemeData get dark {
    // 시스템 위젯은 Material의 색 역할을 쓰고, 편집 화면은 같은 토큰을 공유한다.
    final colors =
        ColorScheme.fromSeed(
          seedColor: accent,
          brightness: Brightness.dark,
        ).copyWith(
          primary: accent,
          onPrimary: onAccent,
          surface: surface,
          surfaceContainerHighest: raisedSurface,
          onSurface: text,
          onSurfaceVariant: mutedText,
        );
    return ThemeData(colorScheme: colors, scaffoldBackgroundColor: background);
  }
}
