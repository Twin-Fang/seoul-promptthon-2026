import 'dart:ui';

enum TracePreset { solid, dashed, neon, comet, brush }

class TracePoint {
  const TracePoint(this.time, this.position);

  final Duration time;
  final Offset position;
}

class ShotTrace {
  final List<List<TracePoint>> _undo = [];
  List<TracePoint> _points = const [];

  List<TracePoint> get points => _points;
  bool get canUndo => _undo.isNotEmpty;

  void place(Duration time, Offset normalizedPosition) {
    final position = Offset(
      normalizedPosition.dx.clamp(0.0, 1.0),
      normalizedPosition.dy.clamp(0.0, 1.0),
    );
    _undo.add(_points);
    final next = [
      for (final point in _points)
        if (point.time != time) point,
      TracePoint(time, position),
    ]..sort((a, b) => a.time.compareTo(b.time));
    _points = List.unmodifiable(next);
  }

  void undo() {
    if (canUndo) _points = _undo.removeLast();
  }

  static List<Offset> pathAt(List<TracePoint> points, Duration position) {
    final visible = <Offset>[];
    for (final point in points) {
      if (point.time > position) {
        if (visible.isNotEmpty) {
          final previous = points[visible.length - 1];
          // 재생 중에는 두 기준점 사이의 위치를 영상 시간에 맞춰 잇는다.
          final fraction =
              (position - previous.time).inMicroseconds /
              (point.time - previous.time).inMicroseconds;
          if (fraction > 0) {
            visible.add(
              Offset.lerp(previous.position, point.position, fraction)!,
            );
          }
        }
        break;
      }
      visible.add(point.position);
    }
    return visible;
  }
}
