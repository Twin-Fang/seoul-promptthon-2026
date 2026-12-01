import 'package:flutter_test/flutter_test.dart';
import 'package:shotigraphy/editor/frame_timeline.dart';

void main() {
  Duration us(int value) => Duration(microseconds: value);

  test('가변 프레임률의 표시 타임스탬프를 정렬해 한 프레임씩 이동한다', () {
    final timeline = FrameTimeline([100000, 0, 66667, 33333, 33333, -1]);

    expect(timeline.adjacent(us(0), forward: false), isNull);
    expect(timeline.adjacent(us(0), forward: true), us(33333));
    expect(timeline.adjacent(us(33333), forward: true), us(66667));
    expect(timeline.adjacent(us(100000), forward: false), us(66667));
    expect(timeline.adjacent(us(100000), forward: true), isNull);
  });

  test('타임라인 임의 위치를 프레임 시작 시각에 맞춘다', () {
    final timeline = FrameTimeline([15000, 33333, 50000]);

    expect(timeline.atOrBefore(us(0)), us(15000));
    expect(timeline.atOrBefore(us(33333)), us(33333));
    expect(timeline.atOrBefore(us(34999)), us(33333));
    expect(timeline.atOrBefore(us(80000)), us(50000));
    expect(timeline.adjacent(us(34999), forward: false), us(33333));
    expect(timeline.adjacent(us(34999), forward: true), us(50000));
    expect(FrameTimeline([]).atOrBefore(us(0)), isNull);
  });
}
