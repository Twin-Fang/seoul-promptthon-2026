import 'package:flutter_test/flutter_test.dart';
import 'package:shotigraphy/editor/shot_trace.dart';

void main() {
  const first = Duration(seconds: 1);
  const last = Duration(seconds: 3);

  test('같은 시각의 점을 바꾸고 이전 위치를 복구한다', () {
    final trace = ShotTrace()
      ..place(last, const Offset(0.9, 0.4))
      ..place(first, const Offset(0.1, 0.9))
      ..place(first, const Offset(-0.2, 1.3));

    expect(trace.points.map((p) => p.time), [first, last]);
    expect(trace.points.first.position, const Offset(0, 1));
    trace.undo();
    expect(trace.points.first.position, const Offset(0.1, 0.9));
  });

  test('영상 시각을 기준으로 궤적의 현재 끝점을 결정한다', () {
    const start = Offset(0, 1);
    const end = Offset(1, 0);
    const points = [TracePoint(first, start), TracePoint(last, end)];

    expect(ShotTrace.pathAt(points, Duration.zero), isEmpty);
    expect(ShotTrace.pathAt(points, first), [start]);
    expect(ShotTrace.pathAt(points, const Duration(seconds: 2)), [
      start,
      const Offset(0.5, 0.5),
    ]);
    expect(ShotTrace.pathAt(points, last), [start, end]);
  });
}
