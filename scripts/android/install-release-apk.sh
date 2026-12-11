#!/usr/bin/env bash
set -euo pipefail
# Installs the locally built release APK to the connected adb device.
# Usage: ./scripts/android/install-release-apk.sh [path-to-apk]
APK="${1:-$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)/android/app/build/outputs/apk/release/app-release.apk}"
if [ ! -f "$APK" ]; then
  echo "APK not found: $APK" >&2
  echo "Build it first: ./scripts/android/build-release-apk.sh" >&2
  exit 1
fi
echo "Installing: $APK"
adb devices
adb install -r "$APK"
