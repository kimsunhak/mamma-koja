// swift-tools-version: 6.0
import PackageDescription

let package = Package(
  name: "MammaKojaCore",
  platforms: [.watchOS(.v10), .macOS(.v14)],
  products: [.library(name: "MammaKojaCore", targets: ["MammaKojaCore"])],
  targets: [
    .target(name: "MammaKojaCore"),
    .testTarget(name: "MammaKojaCoreTests", dependencies: ["MammaKojaCore"]),
  ]
)
