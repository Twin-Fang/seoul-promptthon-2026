import 'dart:typed_data';

import 'package:flutter/services.dart';

class FrameTimeline {
  FrameTimeline(Iterable<int> timestamps)
    : _timestamps = (timestamps.where((value) => value >= 0).toSet().toList()
        ..sort());

  final List<int> _timestamps;

  bool get isEmpty => _timestamps.isEmpty;

  Duration? atOrBefore(Duration time) {
    if (isEmpty) return null;
    final index = _firstAtOrAfter(time.inMicroseconds);
    if (index < _timestamps.length &&
        _timestamps[index] == time.inMicroseconds) {
      return Duration(microseconds: _timestamps[index]);
    }
    return Duration(microseconds: _timestamps[index == 0 ? 0 : index - 1]);
  }

  Duration? adjacent(Duration time, {required bool forward}) {
    final value = time.inMicroseconds;
    final index = _firstAtOrAfter(value);
    final next = forward
        ? (index < _timestamps.length && _timestamps[index] == value
              ? index + 1
              : index)
        : index - 1;
    return next >= 0 && next < _timestamps.length
        ? Duration(microseconds: _timestamps[next])
        : null;
  }

  int _firstAtOrAfter(int time) {
    // 화면을 스크럽할 때 전체 프레임 목록을 매번 훑지 않는다.
    var start = 0;
    var end = _timestamps.length;
    while (start < end) {
      final middle = start + ((end - start) ~/ 2);
      if (_timestamps[middle] < time) {
        start = middle + 1;
      } else {
        end = middle;
      }
    }
    return start;
  }
}

class VideoFrames {
  const VideoFrames(this.path);

  static const _channel = MethodChannel('shotigraphy/video_frames');
  final String path;

  Future<FrameTimeline> timeline() async {
    final values = await _channel.invokeMethod<Int64List>('timestamps', {
      'path': path,
    });
    return FrameTimeline(values ?? const []);
  }

  Future<Uint8List?> preview(Duration position) =>
      _channel.invokeMethod<Uint8List>('preview', {
        'path': path,
        'timeUs': position.inMicroseconds,
      });
}
