// swift-tools-version: 6.2
import PackageDescription

let package = Package(
  name: "DopaminitaKit",
  defaultLocalization: "en",
  platforms: [.iOS(.v26), .macOS(.v26)],
  products: [
    .library(name: "DopaminitaKit", targets: ["DopaminitaKit"]),
    .library(name: "DopaminitaPhone", targets: ["DopaminitaPhone"]),
    .library(name: "DopaminitaLook", targets: ["DopaminitaLook"]),
    .library(name: "DopaminitaFakes", targets: ["DopaminitaFakes"]),
  ],
  targets: [
    .target(name: "DopaminitaKit", resources: [.process("Resources")]),
    .target(name: "DopaminitaFakes", dependencies: ["DopaminitaKit"]),
    // What only an iPhone has: both are empty anywhere else.
    .target(name: "DopaminitaPhone", dependencies: ["DopaminitaKit"]),
    .target(name: "DopaminitaLook", dependencies: ["DopaminitaKit"]),
    .testTarget(name: "DopaminitaKitTests", dependencies: ["DopaminitaKit", "DopaminitaFakes"]),
  ],
  swiftLanguageModes: [.v6]
)
