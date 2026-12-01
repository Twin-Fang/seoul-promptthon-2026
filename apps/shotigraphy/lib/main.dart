import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:image_picker/image_picker.dart';

import 'design/editor_theme.dart';
import 'editor/video_editor.dart';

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

class _WelcomeScreen extends StatefulWidget {
  const _WelcomeScreen();

  @override
  State<_WelcomeScreen> createState() => _WelcomeScreenState();
}

class _WelcomeScreenState extends State<_WelcomeScreen> {
  final _picker = ImagePicker();
  bool _opening = false;

  @override
  void initState() {
    super.initState();
    if (Platform.isAndroid) {
      // Android가 갤러리를 연 사이 앱을 재시작한 경우 선택 결과를 복구한다.
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (!mounted) return;
        _openVideo(() async {
          final response = await _picker.retrieveLostData();
          if (response.exception != null) throw response.exception!;
          return response.files?.firstOrNull;
        });
      });
    }
  }

  Future<void> _openVideo(Future<XFile?> Function() choose) async {
    if (_opening) return;
    setState(() => _opening = true);
    try {
      final video = await choose();
      if (!mounted || video == null) return;
      await Navigator.of(context).push<void>(
        MaterialPageRoute(builder: (_) => VideoEditor(file: File(video.path))),
      );
    } on Exception {
      if (mounted) {
        final korean = Localizations.localeOf(context).languageCode == 'ko';
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(
              korean ? '영상을 선택할 수 없습니다.' : 'Unable to select a video.',
            ),
          ),
        );
      }
    } finally {
      if (mounted) setState(() => _opening = false);
    }
  }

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
                  SizedBox(
                    width: double.infinity,
                    child: FilledButton.icon(
                      onPressed: _opening
                          ? null
                          : () => _openVideo(
                              () => _picker.pickVideo(
                                source: ImageSource.gallery,
                              ),
                            ),
                      icon: const Icon(Icons.video_library_outlined),
                      label: Text(korean ? '영상 가져오기' : 'Import video'),
                    ),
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
