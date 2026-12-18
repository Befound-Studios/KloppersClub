#!/usr/bin/env bash
# bash fallback.sh <UDID of a booted disposable Apple Watch Simulator>
set -eu
WATCH="${1:?Pass a booted watchOS Simulator UDID}"
ROOT="$PWD"
PROOF="$ROOT/proof/clockkit-watch"
mkdir -p "$PROOF"
tmp=$(mktemp -d)
cd "$tmp"
if ! command -v xcodegen >/dev/null; then HOMEBREW_NO_AUTO_UPDATE=1 brew install xcodegen; fi
mkdir -p App Faces Tests
for name in race pace performance midnight; do
  cp "$ROOT/watch-faces/km-$name.watchface" "Faces/$name.watchface"
done
shasum -a 256 Faces/* > "$PROOF/files.sha256"
xcrun simctl listapps "$WATCH" > "$PROOF/listapps.txt" || true
cat > project.yml <<'YML'
name: CheckPhotos
settings:
  base:
    SWIFT_VERSION: "5.0"
    TARGETED_DEVICE_FAMILY: "4"
targets:
  CheckPhotos:
    type: application
    platform: watchOS
    deploymentTarget: "10.0"
    sources:
      - path: App
      - path: Faces
        type: folder
        buildPhase: resources
    settings:
      base:
        PRODUCT_BUNDLE_IDENTIFIER: za.co.kloppersclub.qa.CheckPhotos
    info:
      path: Info.plist
      properties:
        WKApplication: true
        WKWatchOnly: true
  ImportUITests:
    type: bundle.ui-testing
    platform: watchOS
    deploymentTarget: "10.0"
    sources: [Tests]
    dependencies:
      - target: CheckPhotos
    settings:
      base:
        PRODUCT_BUNDLE_IDENTIFIER: za.co.kloppersclub.qa.ImportUITests
        TEST_TARGET_NAME: CheckPhotos
        GENERATE_INFOPLIST_FILE: YES
schemes:
  CheckPhotos:
    build:
      targets:
        CheckPhotos: all
        ImportUITests: [test]
    test:
      targets:
        - name: ImportUITests
          parallelizable: false
YML
cat > App/Probe.swift <<'SWIFT'
import SwiftUI
import ClockKit
@main struct Probe: App {
    var body: some Scene { WindowGroup { ImportView() } }
}
struct ImportView: View {
    let key = ProcessInfo.processInfo.environment["KM_FACE"] ?? "unknown"
    @State private var status = "idle"
    @State private var library = CLKWatchFaceLibrary()
    func record(_ value:String) {
        status = value
        let path = FileManager.default.urls(for:.documentDirectory,in:.userDomainMask)[0].appendingPathComponent(key+".txt")
        try? value.write(to:path,atomically:true,encoding:.utf8)
    }
    func requestImport() {
        guard let url = Bundle.main.url(forResource:key,withExtension:"watchface",subdirectory:"Faces") else {record("Missing file");return}
        record("PENDING")
        Task { @MainActor in
            do {
                try await library.addWatchFace(at:url)
                record("CLOCKKIT_OK")
            } catch {
                let e = error as NSError
                record("ERROR "+e.domain+" "+String(e.code)+" "+e.localizedDescription)
            }
        }
    }
    var body: some View {
        VStack {
            Text(key)
            if status == "idle" {
                Button("Import design") { requestImport() }
            } else { Text(status).font(.caption2) }
        }.onAppear {
            if ProcessInfo.processInfo.environment["AUTOPROBE"] == "yes" {
                DispatchQueue.main.asyncAfter(deadline:.now()+1.5) {requestImport()}
            }
        }
    }
}
SWIFT
cat > Tests/ImportTests.swift <<'SWIFT'
import XCTest
final class ImportTests: XCTestCase {
    @MainActor func inspect(_ name: String) {
        let app = XCUIApplication()
        app.launchEnvironment["KM_FACE"] = name
        app.launch()
        let start = app.buttons["Import design"]
        guard start.waitForExistence(timeout:12) else { XCTFail("Missing import button"); return }
        start.tap()
        sleep(3)
        let before = XCTAttachment(screenshot:XCUIScreen.main.screenshot())
        before.name = name + "-before"
        before.lifetime = .keepAlways
        add(before)
        print("BEFORE IMPORT",name,app.debugDescription)
        let board = XCUIApplication(bundleIdentifier:"com.apple.Carousel")
        let ok = NSPredicate(format:"label IN %@", ["Add to My Faces","Add Watch Face","Add to My Watch","Add Face","Add","Add to Watch","Set as current Watch Face"])
        var didTap = false
        for owner in [app,board] {
            if owner.state == .notRunning {continue}
            let button = owner.buttons.matching(ok).firstMatch
            if !button.waitForExistence(timeout:2) {continue}
            if !button.isHittable {owner.swipeUp()}
            if button.isHittable {
                print("CONFIRMING",name,button.label)
                button.tap()
                didTap = true
                break
            }
        }
        print("NATIVE BUTTON TAPPED",name,didTap)
        sleep(5)
        let after = XCTAttachment(screenshot:XCUIScreen.main.screenshot())
        after.name = name + "-after"
        after.lifetime = .keepAlways
        add(after)
        print("AFTER IMPORT",name,app.debugDescription)
        // Check Photos is a disposable test fixture. The host independently
        // reads the ClockKit callback file and captures watchOS after dismissal.
        app.terminate()
    }
    @MainActor func testrace() {inspect("race")}
    @MainActor func testpace() {inspect("pace")}
    @MainActor func testperformance() {inspect("performance")}
    @MainActor func testmidnight() {inspect("midnight")}
}
SWIFT
xcodegen generate
opts=(-project CheckPhotos.xcodeproj -scheme CheckPhotos -destination "platform=watchOS Simulator,id=$WATCH" -derivedDataPath "$tmp/Build" -parallel-testing-enabled NO CODE_SIGNING_ALLOWED=NO)
if ! xcodebuild -project CheckPhotos.xcodeproj -scheme CheckPhotos -destination "platform=watchOS Simulator,id=$WATCH" -derivedDataPath "$tmp/Build" CODE_SIGNING_ALLOWED=NO build >"$PROOF/app-build.log" 2>&1;then
  tail -28 "$PROOF/app-build.log"
  exit 1
fi
xcrun simctl install "$WATCH" "$tmp/Build/Build/Products/Debug-watchsimulator/CheckPhotos.app"
for n in race pace performance midnight; do
  SIMCTL_CHILD_KM_FACE="$n" SIMCTL_CHILD_AUTOPROBE=yes xcrun simctl launch --terminate-running-process "$WATCH" za.co.kloppersclub.qa.CheckPhotos || true
  sleep 12
  xcrun simctl io "$WATCH" screenshot "$PROOF/$n-native.png" || true
  folder=$(xcrun simctl get_app_container "$WATCH" za.co.kloppersclub.qa.CheckPhotos data || true)
  if test -f "$folder/Documents/$n.txt"; then
    cp "$folder/Documents/$n.txt" "$PROOF/$n-native.txt"
    echo "$n result: $(cat "$PROOF/$n-native.txt")"
  fi
  xcrun simctl terminate "$WATCH" za.co.kloppersclub.qa.CheckPhotos || true
done
if test "$(grep -l '^ERROR ' "$PROOF"/*-native.txt | wc -l | tr -d ' ')" = 4; then
  echo "::warning::All four watchOS requests returned errors. See native response files."
  exit 0
fi
if ! xcodebuild build-for-testing "${opts[@]}" >"$PROOF/build.log" 2>&1;then
  tail -70 "$PROOF/build.log"
  exit 1
fi
for n in race pace performance midnight;do
    echo "Testing $n on watchOS"
    status=0
    xcodebuild test-without-building "${opts[@]}" -only-testing:ImportUITests/ImportTests/test"$n" -resultBundlePath "$tmp/$n.xcresult" >"$PROOF/$n.log" 2>&1 || status=$?
    tail -18 "$PROOF/$n.log"
    container=$(xcrun simctl get_app_container "$WATCH" za.co.kloppersclub.qa.CheckPhotos data 2>/dev/null || true)
    if [ -n "$container" ] && [ -f "$container/Documents/$n.txt" ];then
      cp "$container/Documents/$n.txt" "$PROOF/$n-status.txt"
    else
      echo "NO CALLBACK FILE, xcodebuild status=$status" > "$PROOF/$n-status.txt"
    fi
    echo "ClockKit result $n: $(cat "$PROOF/$n-status.txt")"
    xcrun simctl io "$WATCH" screenshot "$PROOF/$n-final.png" || true
    if [ -d "$tmp/$n.xcresult" ];then
      xcrun xcresulttool export attachments --path "$tmp/$n.xcresult" --output-path "$PROOF/$n-images" >/dev/null || true
    fi
done
if ! [ "$(grep -l '^CLOCKKIT_OK$' "$PROOF"/*-status.txt | wc -l | tr -d ' ')" = 4 ];then
  echo "::warning::One or more native watchOS imports remain unconfirmed. Check the logs and images."
fi
