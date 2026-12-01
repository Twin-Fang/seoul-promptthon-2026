package kr.twinfang.shotigraphy

import android.graphics.Bitmap
import android.media.MediaExtractor
import android.media.MediaFormat
import android.media.MediaMetadataRetriever
import android.os.Build
import io.flutter.embedding.android.FlutterActivity
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.MethodChannel
import io.flutter.plugin.common.StandardMethodCodec
import java.io.ByteArrayOutputStream

class MainActivity : FlutterActivity() {
    override fun configureFlutterEngine(flutterEngine: FlutterEngine) {
        super.configureFlutterEngine(flutterEngine)
        val messenger = flutterEngine.dartExecutor.binaryMessenger
        MethodChannel(
            messenger,
            "shotigraphy/video_frames",
            StandardMethodCodec.INSTANCE,
            messenger.makeBackgroundTaskQueue(),
        ).setMethodCallHandler { call, result ->
            if (call.method != "timestamps" && call.method != "preview") {
                result.notImplemented()
                return@setMethodCallHandler
            }
            val path = call.argument<String>("path")
            val timeUs = call.argument<Number>("timeUs")?.toLong()
            if (path == null || (call.method == "preview" && timeUs == null)) {
                result.error("bad_arguments", "A local video path and preview time are required.", null)
                return@setMethodCallHandler
            }
            try {
                result.success(
                    if (call.method == "timestamps") frameTimestamps(path)
                    else framePreview(path, requireNotNull(timeUs)),
                )
            } catch (error: Exception) {
                result.error("video_frame_error", error.localizedMessage, null)
            }
        }
    }

    private fun frameTimestamps(path: String): LongArray {
        val extractor = MediaExtractor()
        try {
            extractor.setDataSource(path)
            val track = (0 until extractor.trackCount).firstOrNull { index ->
                extractor.getTrackFormat(index)
                    .getString(MediaFormat.KEY_MIME)?.startsWith("video/") == true
            } ?: return longArrayOf()

            extractor.selectTrack(track)
            val times = ArrayList<Long>()
            // 디코딩 순서가 표시 순서와 다른 영상은 Flutter에서 PTS를 정렬한다.
            while (extractor.sampleTrackIndex >= 0) {
                val timestamp = extractor.sampleTime
                if (timestamp >= 0) times.add(timestamp)
                if (!extractor.advance()) break
            }
            return times.toLongArray()
        } finally {
            extractor.release()
        }
    }

    private fun framePreview(path: String, timeUs: Long): ByteArray? {
        val retriever = MediaMetadataRetriever()
        try {
            retriever.setDataSource(path)
            val option = MediaMetadataRetriever.OPTION_CLOSEST
            val frame = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
                retriever.getScaledFrameAtTime(timeUs, option, 960, 960)
            } else {
                retriever.getFrameAtTime(timeUs, option)
            } ?: return null
            try {
                // Flutter에는 편집에 필요한 축소 스틸 한 장만 보낸다.
                val data = ByteArrayOutputStream()
                return if (frame.compress(Bitmap.CompressFormat.JPEG, 88, data)) {
                    data.toByteArray()
                } else null
            } finally {
                frame.recycle()
            }
        } finally {
            retriever.release()
        }
    }
}
