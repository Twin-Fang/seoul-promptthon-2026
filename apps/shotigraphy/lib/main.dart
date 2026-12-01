import 'package:flutter/material.dart';
import 'package:flutter_localizations/flutter_localizations.dart';

import 'design/editor_theme.dart';

void main() => runApp(const ShotigraphyApp());

class ShotigraphyApp extends StatelessWidget {
  const ShotigraphyApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      debugShowCheckedModeBanner: false,
      onGenerateTitle: (context) =>
          Localizations.localeOf(context).languageCode == 'ko'
          ? '새찬공'
          : 'Shotigraphy',
      supportedLocales: const [Locale('en'), Locale('ko')],
      localizationsDelegates: GlobalMaterialLocalizations.delegates,
      theme: EditorTheme.dark,
      home: const _WelcomeScreen(),
    );
  }
}

class _WelcomeScreen extends StatelessWidget {
  const _WelcomeScreen();

  @override
  Widget build(BuildContext context) {
    final korean = Localizations.localeOf(context).languageCode == 'ko';
    final theme = Theme.of(context);
    return Scaffold(
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(EditorTheme.pagePadding),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 420),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    korean ? '새찬공' : 'Shotigraphy',
                    style: theme.textTheme.displaySmall?.copyWith(
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                  const SizedBox(height: 8),
                  Text(
                    korean ? '골프공 궤적 편집기' : 'Golf shot tracer',
                    style: theme.textTheme.titleMedium,
                  ),
                  const SizedBox(height: 28),
                  Semantics(
                    label: korean ? '골프공 궤적 예시' : 'Sample golf shot arc',
                    child: ClipRRect(
                      borderRadius: BorderRadius.circular(
                        EditorTheme.panelRadius,
                      ),
                      child: const AspectRatio(
                        aspectRatio: 1.2,
                        child: CustomPaint(painter: _ArcPreview()),
                      ),
                    ),
                  ),
                  const SizedBox(height: 20),
                  Text(
                    korean ? '공은 날아가고, 선은 남는다.' : 'Leave a line in the sky.',
                    style: theme.textTheme.bodyLarge,
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _ArcPreview extends CustomPainter {
  const _ArcPreview();

  @override
  void paint(Canvas canvas, Size size) {
    final bounds = Offset.zero & size;
    canvas.drawRect(
      bounds,
      Paint()
        ..shader = const LinearGradient(
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
          colors: [Color(0xFF243C32), Color(0xFF17291C)],
        ).createShader(bounds),
    );

    // 좌표를 비율로 정의해 화면 너비에 관계없이 같은 궤적을 보여 준다.
    Offset point(double x, double y) => Offset(size.width * x, size.height * y);
    final start = point(0.11, 0.82);
    final control1 = point(0.38, 0.29);
    final control2 = point(0.67, 0.06);
    final end = point(0.88, 0.40);
    final path = Path()
      ..moveTo(start.dx, start.dy)
      ..cubicTo(
        control1.dx,
        control1.dy,
        control2.dx,
        control2.dy,
        end.dx,
        end.dy,
      );
    canvas.drawPath(
      path,
      Paint()
        ..shader = const LinearGradient(
          colors: [Color(0x337CD885), EditorTheme.accent],
        ).createShader(bounds)
        ..style = PaintingStyle.stroke
        ..strokeWidth = 4
        ..strokeCap = StrokeCap.round,
    );
    canvas.drawCircle(end, 5, Paint()..color = const Color(0xFFE6FFB7));
  }

  @override
  bool shouldRepaint(covariant _ArcPreview oldDelegate) => false;
}
