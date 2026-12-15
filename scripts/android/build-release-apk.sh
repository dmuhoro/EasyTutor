#!/usr/bin/env bash
set -euo pipefail

# Builds a sideloadable QA/release APK for the currently checked-out revision.
# Prefers a local JDK 17 (Gradle/AGP toolchain requirement) without requiring
# sudo. Does NOT print or embed secrets.
#
# Default ABI is arm64-v8a (the attached QA device). Set
# ANDROID_ABIS=arm64-v8a,armeabi-v7a,x86,x86_64 for a universal build.

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT"

find_jdk17() {
  local candidates=(
    "${JAVA_HOME_17_X64:-}"
    "${JDK17_HOME:-}"
    "$HOME/.jdks/jdk-17"
    "$HOME/.local/jdks/jdk-17"
    "/usr/lib/jvm/java-17-openjdk-amd64"
    "/usr/lib/jvm/temurin-17-jdk-amd64"
  )
  for c in "${candidates[@]}"; do
    if [ -n "$c" ] && [ -x "$c/bin/javac" ]; then echo "$c"; return 0; fi
  done
  local found
  found=$(ls -d "$HOME"/.local/jdks/jdk-17* "$HOME"/.jdks/*17* 2>/dev/null | head -1 || true)
  if [ -n "$found" ] && [ -x "$found/bin/javac" ]; then echo "$found"; return 0; fi
  return 1
}

JDK17="$(find_jdk17 || true)"
if [ -z "$JDK17" ]; then
  echo "JDK 17 not found (a JDK, not just a JRE; needs bin/javac)." >&2
  echo "Install options:" >&2
  echo "  1) No-sudo: mkdir -p ~/.local/jdks && curl -L -o /tmp/jdk17.tar.gz <temurin-17-linux-x64.tar.gz> && tar -xzf /tmp/jdk17.tar.gz -C ~/.local/jdks && mv ~/.local/jdks/jdk-17* ~/.local/jdks/jdk-17" >&2
  echo "  2) sudo apt-get install openjdk-17-jdk" >&2
  echo "Then re-run this script." >&2
  exit 2
fi

export JAVA_HOME="$JDK17"
export PATH="$JAVA_HOME/bin:$PATH"
echo "Using JDK: $JAVA_HOME"
java -version 2>&1 | tail -2 || true

# Stamp the Settings build line with this exact revision (gitignored output).
node scripts/build-info.mjs

CI=1 npx expo prebuild --platform android

# Expo prebuild regenerates android/gradle.properties with 2GiB heap / 512MiB
# metaspace; release lintVital analysis can OOM on that (Metaspace). Raise
# metaspace (the observed OOM) while keeping heap at 2GiB. Does not weaken lint.
if grep -q '^org.gradle.jvmargs=' android/gradle.properties; then
  sed -i 's#^org.gradle.jvmargs=.*#org.gradle.jvmargs=-Xmx2048m -XX:MaxMetaspaceSize=1024m -XX:+HeapDumpOnOutOfMemoryError#' android/gradle.properties
else
  printf '\norg.gradle.jvmargs=-Xmx2048m -XX:MaxMetaspaceSize=1024m -XX:+HeapDumpOnOutOfMemoryError\n' >> android/gradle.properties
fi
echo "Gradle JVM args: $(grep '^org.gradle.jvmargs=' android/gradle.properties)"

cd android
ANDROID_ABIS="${ANDROID_ABIS:-arm64-v8a}"
./gradlew assembleRelease -PreactNativeArchitectures="$ANDROID_ABIS" "$@"

APK="app/build/outputs/apk/release/app-release.apk"
if [ -f "$APK" ]; then
  echo "APK: $(pwd)/$APK"
  ls -lh "$APK"
else
  echo "Build finished but APK not found at $APK" >&2
  exit 1
fi
