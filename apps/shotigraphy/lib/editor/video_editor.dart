import 'dart:async';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:video_player/video_player.dart';

import '../design/editor_theme.dart';
import 'frame_timeline.dart';
import 'shot_trace.dart';
import 'trace_overlay.dart';

class VideoEditor extends StatefulWidget {
  const VideoEditor({required this.file, super.key});

  final File file;

  @override
  State<VideoEditor> createState() => _VideoEditorState();
}

class _VideoEditorState extends State<VideoEditor> {
  final _trace = ShotTrace();
  late final VideoPlayerController _player;
  late final Future<void> _initialization;
  late final VideoFrames _frames;
  FrameTimeline? _timeline;
  Uint8List? _still;
  Duration? _selectedFrame;
  bool _readingFrames = true;
  bool _busy = false;
  bool _seeking = false;
  Duration _position = Duration.zero;
  TracePreset _preset = TracePreset.neon;
  Color _color = EditorTheme.accent;
  double _width = 4;

  @override
  void initState() {
    super.initState();
    _player = VideoPlayerController.file(widget.file);
    _initialization = _player.initialize();
    _player.addListener(_updatePosition);
    _frames = VideoFrames(widget.file.path);
    unawaited(_loadTimeline());
  }

  Future<void> _loadTimeline() async {
    FrameTimeline? timeline;
    try {
      timeline = await _frames.timeline();
    } on PlatformException {
      // 프레임 인덱스를 읽을 수 없는 형식도 재생과 시간 탐색은 허용한다.
    }
    if (mounted) {
      setState(() {
        _timeline = timeline;
        _readingFrames = false;
      });
    }
  }

  bool get _hasFrames => _timeline?.isEmpty == false;

  void _updatePosition() {
    if (!_busy && !_seeking && mounted) {
      setState(() => _position = _selectedFrame ?? _player.value.position);
    }
  }

  @override
  void dispose() {
    _player.removeListener(_updatePosition);
    _player.dispose();
    super.dispose();
  }

  bool get _ko => Localizations.localeOf(context).languageCode == 'ko';
  String _text(String korean, String english) => _ko ? korean : english;

  Future<void> _action(Future<void> Function() action) async {
    if (_busy) return;
    setState(() => _busy = true);
    try {
      await action();
    } on Exception {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(_text('영상을 조작할 수 없습니다.', 'Video control failed.')),
          ),
        );
      }
    } finally {
      if (mounted) {
        setState(() {
          _busy = false;
          _seeking = false;
          _position = _selectedFrame ?? _player.value.position;
        });
      }
    }
  }

  Future<void> _seek(Duration requested) =>
      _action(() => _selectPosition(requested));

  Future<void> _selectPosition(Duration requested) async {
    final bounded = Duration(
      microseconds: requested.inMicroseconds.clamp(
        0,
        _player.value.duration.inMicroseconds,
      ),
    );
    final frame = _timeline?.atOrBefore(bounded);
    await _player.pause();
    if (!mounted) return;
    await _player.seekTo(frame ?? bounded);
    if (!mounted) return;

    Uint8List? preview;
    if (frame != null) {
      try {
        preview = await _frames.preview(frame);
      } on PlatformException {
        // 스틸 디코더가 실패하면 재생기의 탐색 결과를 그대로 보여 준다.
      }
    }
    if (mounted) {
      _selectedFrame = frame;
      _still = preview;
    }
  }

  Duration? _stepTarget({required bool forward}) {
    if (_hasFrames) return _timeline!.adjacent(_position, forward: forward);
    const fallback = Duration(milliseconds: 100);
    final target = forward ? _position + fallback : _position - fallback;
    final bounded = Duration(
      microseconds: target.inMicroseconds.clamp(
        0,
        _player.value.duration.inMicroseconds,
      ),
    );
    return bounded == _position ? null : bounded;
  }

  Future<void> _togglePlayback() => _action(() async {
    if (_player.value.isPlaying) {
      await _player.pause();
      if (!mounted) return;
      final time = await _player.position;
      if (mounted && time != null) await _selectPosition(time);
    } else {
      _still = null;
      _selectedFrame = null;
      if (_position >= _player.value.duration) {
        await _player.seekTo(Duration.zero);
      }
      if (mounted) await _player.play();
    }
  });

  void _place(TapDownDetails tap, Size size) {
    if (_player.value.isPlaying || _busy || _seeking) return;
    setState(() {
      _trace.place(
        _position,
        Offset(
          tap.localPosition.dx / size.width,
          tap.localPosition.dy / size.height,
        ),
      );
    });
  }

  String _clock(Duration value) {
    final minutes = value.inMinutes.toString().padLeft(2, '0');
    final seconds = (value.inSeconds % 60).toString().padLeft(2, '0');
    final milliseconds = (value.inMilliseconds % 1000).toString().padLeft(
      3,
      '0',
    );
    return '$minutes:$seconds.$milliseconds';
  }

  String _presetLabel(TracePreset preset) => switch (preset) {
    TracePreset.solid => _text('실선', 'Solid'),
    TracePreset.dashed => _text('점선', 'Dashed'),
    TracePreset.neon => _text('네온', 'Neon'),
    TracePreset.comet => _text('혜성', 'Comet'),
    TracePreset.brush => _text('붓터치', 'Brush'),
  };

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text(_text('궤적 편집', 'Edit trajectory')),
        actions: [
          IconButton(
            onPressed: !_trace.canUndo || _busy
                ? null
                : () => setState(_trace.undo),
            icon: const Icon(Icons.undo),
            tooltip: _text('실행 취소', 'Undo point'),
          ),
        ],
      ),
      body: SafeArea(
        top: false,
        child: FutureBuilder<void>(
          future: _initialization,
          builder: (context, snapshot) {
            if (snapshot.hasError || _player.value.hasError) {
              return Center(
                child: Text(
                  _text('영상을 열 수 없습니다.', 'Unable to open this video.'),
                ),
              );
            }
            if (snapshot.connectionState != ConnectionState.done) {
              return const Center(child: CircularProgressIndicator());
            }
            return Column(
              children: [
                Expanded(child: _preview()),
                _playbackControls(),
                Flexible(
                  child: SingleChildScrollView(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 16,
                      vertical: 8,
                    ),
                    child: _styleControls(),
                  ),
                ),
              ],
            );
          },
        ),
      ),
    );
  }

  Widget _preview() => ColoredBox(
    color: Colors.black,
    child: Center(
      child: AspectRatio(
        aspectRatio: _player.value.aspectRatio,
        child: LayoutBuilder(
          builder: (context, constraints) => GestureDetector(
            behavior: HitTestBehavior.opaque,
            onTapDown: (tap) => _place(tap, constraints.biggest),
            child: Semantics(
              label: _text('영상 미리보기', 'Video preview'),
              child: Stack(
                fit: StackFit.expand,
                children: [
                  if (_still case final image?)
                    Image.memory(image, fit: BoxFit.fill, gaplessPlayback: true)
                  else
                    VideoPlayer(_player),
                  CustomPaint(
                    painter: TraceOverlay(
                      points: _trace.points,
                      position: _position,
                      color: _color,
                      width: _width,
                      preset: _preset,
                      showAnchors: !_player.value.isPlaying,
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    ),
  );

  Widget _playbackControls() {
    final previous = _stepTarget(forward: false);
    final next = _stepTarget(forward: true);
    final max = _player.value.duration.inMicroseconds.toDouble().clamp(
      1.0,
      double.infinity,
    );
    final canStep = !_busy && !_seeking && !_readingFrames;
    return ColoredBox(
      color: EditorTheme.surface,
      child: Column(
        children: [
          Slider(
            value: _position.inMicroseconds.toDouble().clamp(0, max),
            max: max,
            label: _clock(_position),
            semanticFormatterCallback: (value) =>
                _clock(Duration(microseconds: value.round())),
            onChanged: _busy
                ? null
                : (value) => setState(() {
                    _seeking = true;
                    _position = Duration(microseconds: value.round());
                  }),
            onChangeEnd: _busy
                ? null
                : (value) => _seek(Duration(microseconds: value.round())),
          ),
          Text(
            _clock(_position),
            style: const TextStyle(
              fontFeatures: [FontFeature.tabularFigures()],
            ),
          ),
          Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              IconButton(
                tooltip: _hasFrames
                    ? _text('이전 프레임', 'Previous frame')
                    : _text('0.1초 뒤로', 'Back 0.1 seconds'),
                icon: const Icon(Icons.skip_previous),
                onPressed: canStep && previous != null
                    ? () => _seek(previous)
                    : null,
              ),
              IconButton(
                tooltip: _player.value.isPlaying
                    ? _text('일시 정지', 'Pause')
                    : _text('재생', 'Play'),
                icon: Icon(
                  _player.value.isPlaying ? Icons.pause : Icons.play_arrow,
                ),
                onPressed: _busy || _seeking ? null : _togglePlayback,
              ),
              IconButton(
                tooltip: _hasFrames
                    ? _text('다음 프레임', 'Next frame')
                    : _text('0.1초 앞으로', 'Forward 0.1 seconds'),
                icon: const Icon(Icons.skip_next),
                onPressed: canStep && next != null ? () => _seek(next) : null,
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _styleControls() {
    final colors = [
      (EditorTheme.accent, _text('라임', 'Lime')),
      (Colors.white, _text('흰색', 'White')),
      (Colors.cyanAccent, _text('하늘색', 'Cyan')),
      (Colors.amberAccent, _text('금색', 'Gold')),
      (Colors.pinkAccent, _text('분홍색', 'Pink')),
    ];
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(_text('일시 정지하고 공의 위치를 찍으세요.', 'Pause and tap where the ball is.')),
        const SizedBox(height: 8),
        Wrap(
          spacing: 8,
          children: [
            for (final preset in TracePreset.values)
              ChoiceChip(
                label: Text(_presetLabel(preset)),
                selected: _preset == preset,
                onSelected: (_) => setState(() => _preset = preset),
              ),
          ],
        ),
        Wrap(
          children: [
            for (final (color, name) in colors)
              IconButton(
                tooltip: name,
                isSelected: _color == color,
                color: color,
                icon: const Icon(Icons.circle),
                selectedIcon: const Icon(Icons.check_circle),
                onPressed: () => setState(() => _color = color),
              ),
          ],
        ),
        Row(
          children: [
            Text(_text('굵기', 'Width')),
            Expanded(
              child: Slider(
                min: 1,
                max: 12,
                value: _width,
                label: _width.round().toString(),
                onChanged: (value) => setState(() => _width = value),
              ),
            ),
          ],
        ),
      ],
    );
  }
}
