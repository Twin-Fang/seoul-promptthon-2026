import 'dart:math' as math;

import 'package:flutter/material.dart';

import 'shot_trace.dart';

class TraceOverlay extends CustomPainter {
  const TraceOverlay({
    required this.points,
    required this.position,
    required this.color,
    required this.width,
    required this.preset,
    required this.showAnchors,
  });

  final List<TracePoint> points;
  final Duration position;
  final Color color;
  final double width;
  final TracePreset preset;
  final bool showAnchors;

  @override
  void paint(Canvas canvas, Size size) {
    // 입력과 렌더링 모두 레터박스를 제외한 실제 영상 영역을 기준으로 한다.
    Offset scale(Offset p) => Offset(p.dx * size.width, p.dy * size.height);
    final visible = ShotTrace.pathAt(points, position).map(scale).toList();
    if (visible.isNotEmpty) {
      final path = Path()..addPolygon(visible, false);
      final stroke = Paint()
        ..color = color
        ..style = PaintingStyle.stroke
        ..strokeCap = StrokeCap.round
        ..strokeJoin = StrokeJoin.round
        ..strokeWidth = width;
      switch (preset) {
        case TracePreset.solid:
          canvas.drawPath(path, stroke);
        case TracePreset.dashed:
          for (final segment in path.computeMetrics()) {
            final dash = width * 2.5;
            for (
              double start = 0;
              start < segment.length;
              start += dash * 1.7
            ) {
              canvas.drawPath(
                segment.extractPath(
                  start,
                  math.min(start + dash, segment.length),
                ),
                stroke,
              );
            }
          }
        case TracePreset.neon:
          canvas.drawPath(
            path,
            Paint()
              ..color = color.withValues(alpha: 0.65)
              ..style = PaintingStyle.stroke
              ..strokeCap = StrokeCap.round
              ..strokeJoin = StrokeJoin.round
              ..strokeWidth = width * 2.5
              ..maskFilter = MaskFilter.blur(BlurStyle.normal, width),
          );
          canvas.drawPath(path, stroke);
        case TracePreset.comet:
          for (var index = 1; index < visible.length; index++) {
            final fraction = index / (visible.length - 1);
            stroke
              ..strokeWidth = width * fraction
              ..color = color.withValues(alpha: 0.2 + 0.8 * fraction);
            canvas.drawLine(visible[index - 1], visible[index], stroke);
          }
        case TracePreset.brush:
          canvas.drawPath(
            path,
            stroke
              ..strokeWidth = width * 1.5
              ..color = color.withValues(alpha: 0.25),
          );
          canvas.drawPath(
            path,
            stroke
              ..strokeWidth = width * 0.75
              ..color = color.withValues(alpha: 0.85),
          );
      }
      canvas.drawCircle(visible.last, width * 0.55, Paint()..color = color);
    }
    if (showAnchors) {
      for (final point in points) {
        final marker = scale(point.position);
        canvas.drawCircle(marker, 4, Paint()..color = const Color(0xFF171B19));
        canvas.drawCircle(
          marker,
          4,
          Paint()
            ..color = color.withValues(alpha: point.time == position ? 1 : 0.5)
            ..strokeWidth = 1.5
            ..style = PaintingStyle.stroke,
        );
      }
    }
  }

  @override
  bool shouldRepaint(covariant TraceOverlay old) =>
      position != old.position ||
      points != old.points ||
      color != old.color ||
      width != old.width ||
      preset != old.preset ||
      showAnchors != old.showAnchors;
}
