// Cuts the filmed shots into a looping reel. Each shot wipes into the next
// behind a slanted manga gutter, from alternate sides, and the last one wipes
// back into the first so the file loops without a jump. A shot can also be a
// page of three slanted panels that all play at once.
//
//   swift encode.swift config.json
import AVFoundation
import CoreGraphics
import Foundation
import ImageIO
import UniformTypeIdentifiers

struct Shot: Decodable { let dir: String?; let panels: [String]?; let frames: Int }
struct Config: Decodable {
  let out: String; let poster: String
  let width: Int; let height: Int; let fps: Int; let bitrate: Int
  let transition: Int; let shots: [Shot]
}

let config = try JSONDecoder().decode(Config.self, from: Data(contentsOf: URL(fileURLWithPath: CommandLine.arguments[1])))
let W = config.width, H = config.height, N = config.transition
let w = Double(W), h = Double(H)

func load(_ dir: String, _ index: Int) -> CGImage {
  let url = URL(fileURLWithPath: "\(dir)/\(String(format: "%05d", index)).jpg")
  let source = CGImageSourceCreateWithURL(url as CFURL, nil)!
  return CGImageSourceCreateImageAtIndex(source, 0, nil)!
}

let ease = { (t: Double) -> Double in t < 0.5 ? 4 * t * t * t : 1 - pow(-2 * t + 2, 3) / 2 }
let easeOut = { (t: Double) -> Double in 1 - pow(1 - min(1, max(0, t)), 3) }
let ink = CGColor(red: 0.09, green: 0.09, blue: 0.1, alpha: 1)
let paper = CGColor(red: 1, green: 0.988, blue: 0.957, alpha: 1)

// The gutter's slant, as a horizontal offset across the full height.
let slant = w * 0.28
let gutter = max(6.0, w / 60)
let line = max(2.5, w / 200)

func polygon(_ points: [CGPoint]) -> CGPath {
  let path = CGMutablePath()
  path.addLines(between: points)
  path.closeSubpath()
  return path
}

// Heights of the two gutters on a panel page, at the left and right edges,
// measured from the bottom. They lean opposite ways.
let cuts: [(Double, Double)] = [(0.635, 0.70), (0.365, 0.30)]
// The frame each panel slides in on, and the side it comes from.
let arrivals: [(Int, Double)] = [(-20, -1), (5, 1), (14, -1)]

func drawPanels(_ dirs: [String], _ frame: Int, in ctx: CGContext) {
  ctx.setFillColor(paper)
  ctx.fill(CGRect(x: 0, y: 0, width: w, height: h))
  let edge = 40.0
  for (i, dir) in dirs.enumerated() {
    let (start, side) = arrivals[i]
    let k = easeOut(Double(frame - start) / 9)
    if k <= 0 { continue }
    let half = gutter / 2
    let top = i == 0 ? (h + edge, h + edge) : (cuts[i - 1].0 * h - half, cuts[i - 1].1 * h - half)
    let bottom = i == dirs.count - 1 ? (-edge, -edge) : (cuts[i].0 * h + half, cuts[i].1 * h + half)
    let shape = polygon([
      CGPoint(x: -edge, y: bottom.0), CGPoint(x: w + edge, y: bottom.1),
      CGPoint(x: w + edge, y: top.1), CGPoint(x: -edge, y: top.0),
    ])
    let image = load(dir, frame)
    let ih = w * Double(image.height) / Double(image.width)
    let low = max(0, min(bottom.0, bottom.1)), high = min(h, max(top.0, top.1))
    ctx.saveGState()
    ctx.translateBy(x: side * (1 - k) * (w + edge), y: 0)
    ctx.saveGState()
    ctx.addPath(shape)
    ctx.clip()
    ctx.draw(image, in: CGRect(x: 0, y: (low + high) / 2 - ih / 2, width: w, height: ih))
    ctx.restoreGState()
    ctx.addPath(shape)
    ctx.setStrokeColor(ink)
    ctx.setLineWidth(line * 1.3)
    ctx.strokePath()
    ctx.restoreGState()
  }
}

func draw(_ shot: Shot, _ frame: Int, in ctx: CGContext) {
  if let panels = shot.panels { drawPanels(panels, frame, in: ctx) }
  else { ctx.draw(load(shot.dir!, frame), in: CGRect(x: 0, y: 0, width: w, height: h)) }
}

enum Item { case still(Int, Int); case wipe(Int, Int, Int, Int, Double) }
var items: [Item] = []
let shots = config.shots
for (i, shot) in shots.enumerated() {
  for f in N..<(shot.frames - N) { items.append(.still(i, f)) }
  let next = (i + 1) % shots.count
  for k in 0..<N { items.append(.wipe(i, shot.frames - N + k, next, k, Double(k + 1) / Double(N + 1))) }
}

func draw(_ item: Item, in ctx: CGContext) {
  switch item {
  case .still(let i, let f):
    draw(shots[i], f, in: ctx)
  case .wipe(let i, let f, let next, let k, let t):
    draw(shots[i], f, in: ctx)
    // Even shots leave to the right, odd ones to the left. The edge leans
    // the way it travels.
    let flip = i % 2 == 1
    let at = { (x: Double, y: Double) -> CGPoint in CGPoint(x: flip ? w - x : x, y: y) }
    let x = -slant - gutter + ease(t) * (w + slant + gutter * 2)
    let top = x + slant, bottom = x
    ctx.saveGState()
    ctx.addPath(polygon([at(-1, -1), at(bottom, -1), at(top, h + 1), at(-1, h + 1)]))
    ctx.clip()
    draw(shots[next], k, in: ctx)
    ctx.restoreGState()
    ctx.addPath(polygon([at(bottom, -1), at(bottom + gutter, -1), at(top + gutter, h + 1), at(top, h + 1)]))
    ctx.setFillColor(paper)
    ctx.fillPath()
    ctx.setStrokeColor(ink)
    ctx.setLineWidth(line)
    for dx in [0.0, gutter] {
      ctx.move(to: at(bottom + dx, -1))
      ctx.addLine(to: at(top + dx, h + 1))
    }
    ctx.strokePath()
  }
}

try? FileManager.default.removeItem(atPath: config.out)
let writer = try AVAssetWriter(outputURL: URL(fileURLWithPath: config.out), fileType: .mp4)
writer.shouldOptimizeForNetworkUse = true
let input = AVAssetWriterInput(mediaType: .video, outputSettings: [
  AVVideoCodecKey: AVVideoCodecType.h264,
  AVVideoWidthKey: W,
  AVVideoHeightKey: H,
  AVVideoCompressionPropertiesKey: [
    AVVideoAverageBitRateKey: config.bitrate,
    AVVideoProfileLevelKey: AVVideoProfileLevelH264HighAutoLevel,
    AVVideoMaxKeyFrameIntervalKey: config.fps * 2,
    AVVideoExpectedSourceFrameRateKey: config.fps,
  ],
])
input.expectsMediaDataInRealTime = false
let adaptor = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput: input, sourcePixelBufferAttributes: [
  kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA,
  kCVPixelBufferWidthKey as String: W,
  kCVPixelBufferHeightKey as String: H,
])
writer.add(input)
writer.startWriting()
writer.startSession(atSourceTime: .zero)

for (n, item) in items.enumerated() {
  autoreleasepool {
    while !input.isReadyForMoreMediaData { Thread.sleep(forTimeInterval: 0.002) }
    var buffer: CVPixelBuffer?
    CVPixelBufferPoolCreatePixelBuffer(nil, adaptor.pixelBufferPool!, &buffer)
    let pixels = buffer!
    CVPixelBufferLockBaseAddress(pixels, [])
    let ctx = CGContext(
      data: CVPixelBufferGetBaseAddress(pixels), width: W, height: H, bitsPerComponent: 8,
      bytesPerRow: CVPixelBufferGetBytesPerRow(pixels), space: CGColorSpace(name: CGColorSpace.sRGB)!,
      bitmapInfo: CGImageAlphaInfo.premultipliedFirst.rawValue | CGBitmapInfo.byteOrder32Little.rawValue)!
    ctx.interpolationQuality = .high
    draw(item, in: ctx)
    if n == 0 {
      let poster = CGImageDestinationCreateWithURL(URL(fileURLWithPath: config.poster) as CFURL, UTType.jpeg.identifier as CFString, 1, nil)!
      CGImageDestinationAddImage(poster, ctx.makeImage()!, [kCGImageDestinationLossyCompressionQuality: 0.7] as CFDictionary)
      CGImageDestinationFinalize(poster)
    }
    CVPixelBufferUnlockBaseAddress(pixels, [])
    adaptor.append(pixels, withPresentationTime: CMTime(value: CMTimeValue(n), timescale: CMTimeScale(config.fps)))
  }
}
input.markAsFinished()
let done = DispatchSemaphore(value: 0)
writer.finishWriting { done.signal() }
done.wait()
if writer.status != .completed { print("failed:", writer.error as Any); exit(1) }
print("wrote \(items.count) frames (\(String(format: "%.1f", Double(items.count) / Double(config.fps)))s) to \(config.out)")
