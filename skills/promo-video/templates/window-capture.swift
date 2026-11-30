// Records ONE window of a Mac app to a .mov at the display's full pixels (2x on Retina), with
// ScreenCaptureKit. Only that window's pixels are captured: windows above it, notifications, the menu
// bar and the desktop never reach the file. macOS 15 or later. Build with the Swift that comes with Xcode:
//
//   swiftc -parse-as-library -O window-capture.swift -o window-capture
//   ./window-capture --list                                windows on screen: id, app, size (no titles)
//   ./window-capture <window-id> <seconds> out.mov [--cursor]
//
// The terminal running it needs Screen Recording (System Settings, Privacy and Security). Without it
// the window list is empty or the stream fails: say so, never work around it.
//
// Adapted for the promo-video skill. Window titles are not printed, so a list never leaks a document
// name; pick the window by app name and size.

import AVFoundation
import Foundation
import ScreenCaptureKit

@main
struct WindowCapture {
    static func main() async {
        let args = Array(CommandLine.arguments.dropFirst())
        // A command-line tool has no window-server connection until CoreGraphics is touched; without
        // this, SCContentFilter asserts (CGS_REQUIRE_INIT).
        _ = CGMainDisplayID()
        do {
            let content = try await SCShareableContent.excludingDesktopWindows(true, onScreenWindowsOnly: true)
            if args.first == "--list" {
                for window in content.windows where window.windowLayer == 0 || window.windowLayer == 3 {
                    let app = window.owningApplication?.applicationName ?? "?"
                    print("\(window.windowID)\t\(app)\t\(Int(window.frame.width))x\(Int(window.frame.height))\tlayer \(window.windowLayer)")
                }
                return
            }
            guard args.count >= 3, let id = UInt32(args[0]), let seconds = Double(args[1]) else {
                print("usage: window-capture --list | <window-id> <seconds> out.mov [--cursor]")
                exit(2)
            }
            guard let window = content.windows.first(where: { $0.windowID == id }) else {
                print("no on-screen window \(id); run --list")
                exit(1)
            }
            let filter = SCContentFilter(desktopIndependentWindow: window)
            let config = SCStreamConfiguration()
            // filter.pointPixelScale is 2 on Retina: record every backing pixel of the window.
            config.width = Int(window.frame.width * CGFloat(filter.pointPixelScale))
            config.height = Int(window.frame.height * CGFloat(filter.pointPixelScale))
            config.minimumFrameInterval = CMTime(value: 1, timescale: 60)
            config.showsCursor = args.contains("--cursor")
            config.ignoreShadowsSingleWindow = true

            let url = URL(fileURLWithPath: args[2])
            try? FileManager.default.removeItem(at: url)
            let recordingConfig = SCRecordingOutputConfiguration()
            recordingConfig.outputURL = url
            recordingConfig.videoCodecType = .h264
            recordingConfig.outputFileType = .mov
            // Held here: the output may not keep its delegate alive.
            let delegate = Delegate()
            let recording = SCRecordingOutput(configuration: recordingConfig, delegate: delegate)

            let stream = SCStream(filter: filter, configuration: config, delegate: nil)
            try stream.addRecordingOutput(recording)
            try await stream.startCapture()
            try await Task.sleep(nanoseconds: UInt64(seconds * 1_000_000_000))
            try await stream.stopCapture()
            // The file is finished after the stream stops. Wait for the output to say it is done or
            // failed, so a broken take never prints "wrote" or exits 0.
            Task {
                try? await Task.sleep(nanoseconds: 15_000_000_000)
                delegate.settle(.failure(CaptureError.notFinished))
            }
            try await delegate.finished()
            print("wrote \(url.path): \(config.width)x\(config.height), \(seconds) s")
        } catch {
            print("capture failed: \(error.localizedDescription)")
            exit(1)
        }
    }
}

enum CaptureError: LocalizedError {
    case notFinished
    var errorDescription: String? { "the recording did not finish within 15 s of stopping" }
}

/// Turns the output's first finish or failure into one awaitable result. A failure during the take
/// is kept until main asks, so it is never lost.
final class Delegate: NSObject, SCRecordingOutputDelegate, @unchecked Sendable {
    private let lock = NSLock()
    private var result: Result<Void, Error>?
    private var waiting: CheckedContinuation<Void, Error>?

    func finished() async throws {
        try await withCheckedThrowingContinuation { (continuation: CheckedContinuation<Void, Error>) in
            lock.lock()
            if let result {
                lock.unlock()
                continuation.resume(with: result)
            } else {
                waiting = continuation
                lock.unlock()
            }
        }
    }

    /// The first call wins; later ones are ignored.
    func settle(_ outcome: Result<Void, Error>) {
        lock.lock()
        guard result == nil else { lock.unlock(); return }
        result = outcome
        let continuation = waiting
        waiting = nil
        lock.unlock()
        continuation?.resume(with: outcome)
    }

    func recordingOutputDidFinishRecording(_ recordingOutput: SCRecordingOutput) {
        settle(.success(()))
    }

    func recordingOutput(_ recordingOutput: SCRecordingOutput, didFailWithError error: Error) {
        settle(.failure(error))
    }
}
