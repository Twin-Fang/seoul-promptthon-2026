import AVFoundation
import Flutter
import UIKit

@main
@objc class AppDelegate: FlutterAppDelegate {
  override func application(
    _ application: UIApplication,
    didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?
  ) -> Bool {
    GeneratedPluginRegistrant.register(with: self)
    if let registrar = registrar(forPlugin: "ShotigraphyVideoFrames") {
      registerVideoFrames(registrar.messenger())
    }
    return super.application(application, didFinishLaunchingWithOptions: launchOptions)
  }

  private func registerVideoFrames(_ messenger: FlutterBinaryMessenger) {
    let channel = FlutterMethodChannel(
      name: "shotigraphy/video_frames", binaryMessenger: messenger)
    let queue = DispatchQueue(label: "kr.twinfang.shotigraphy.video-frames", qos: .userInitiated)
    channel.setMethodCallHandler { call, result in
      guard call.method == "timestamps" || call.method == "preview" else {
        result(FlutterMethodNotImplemented)
        return
      }
      guard let arguments = call.arguments as? [String: Any],
        let path = arguments["path"] as? String
      else {
        result(FlutterError(code: "bad_arguments", message: "A local video path is required.", details: nil))
        return
      }
      let time = (arguments["timeUs"] as? NSNumber)?.int64Value
      queue.async {
        do {
          let asset = AVURLAsset(url: URL(fileURLWithPath: path))
          let payload: Any?
          if call.method == "timestamps" {
            payload = try Self.frameTimestamps(asset)
          } else if let time {
            payload = try Self.framePreview(asset, at: time)
          } else {
            payload = nil
          }
          DispatchQueue.main.async { result(payload) }
        } catch {
          let failure = FlutterError(
            code: "video_frame_error", message: error.localizedDescription, details: nil)
          DispatchQueue.main.async { result(failure) }
        }
      }
    }
  }

  private static func frameTimestamps(_ asset: AVURLAsset) throws -> FlutterStandardTypedData {
    guard let track = asset.tracks(withMediaType: .video).first else {
      return FlutterStandardTypedData(int64: Data())
    }
    let reader = try AVAssetReader(asset: asset)
    // 압축 샘플의 시간만 읽어서 프레임 목록을 만들고 픽셀은 복호화하지 않는다.
    let output = AVAssetReaderTrackOutput(track: track, outputSettings: nil)
    output.alwaysCopiesSampleData = false
    guard reader.canAdd(output) else { throw frameReadingError() }
    reader.add(output)
    guard reader.startReading() else { throw reader.error ?? frameReadingError() }

    var times: [Int64] = []
    while let sample = output.copyNextSampleBuffer() {
      let time = CMSampleBufferGetPresentationTimeStamp(sample)
      if time.isNumeric && time.value >= 0 {
        times.append(CMTimeConvertScale(time, timescale: 1_000_000, method: .roundHalfAwayFromZero).value)
      }
    }
    guard reader.status == .completed else { throw reader.error ?? frameReadingError() }
    return FlutterStandardTypedData(int64: times.withUnsafeBufferPointer { Data(buffer: $0) })
  }

  private static func framePreview(_ asset: AVURLAsset, at time: Int64) throws -> FlutterStandardTypedData? {
    let generator = AVAssetImageGenerator(asset: asset)
    generator.appliesPreferredTrackTransform = true
    generator.maximumSize = CGSize(width: 960, height: 960)
    // 마이크로초 변환 과정에서 생기는 1μs 오차만 허용한다.
    generator.requestedTimeToleranceBefore = CMTime(value: 1, timescale: 1_000_000)
    generator.requestedTimeToleranceAfter = generator.requestedTimeToleranceBefore
    let image = try generator.copyCGImage(
      at: CMTime(value: time, timescale: 1_000_000), actualTime: nil)
    guard let data = UIImage(cgImage: image).jpegData(compressionQuality: 0.88) else { return nil }
    return FlutterStandardTypedData(bytes: data)
  }

  private static func frameReadingError() -> NSError {
    NSError(
      domain: "kr.twinfang.shotigraphy.video-frames", code: 1,
      userInfo: [NSLocalizedDescriptionKey: "Unable to read the video frames."])
  }
}
