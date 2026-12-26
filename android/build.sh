#!/usr/bin/env bash
# Turns the game into an Android app: android/build/BytePet.apk
#
# An APK is a zip file with a set layout. These are the steps an app like
# Android Studio normally hides. On Ubuntu, install the tools with:
#   sudo apt install default-jdk aapt apksigner zipalign dalvik-exchange libandroid-23-java
#
# Every app must be signed, so that Android can tell that an update comes from
# the same maker. Set these first, and keep the key file private:
#   export BYTEPET_KEY=/path/to/bytepet.jks
#   export BYTEPET_PASS_FILE=/path/to/password.txt
set -euo pipefail
cd "$(dirname "$0")"
: "${BYTEPET_KEY:?Set BYTEPET_KEY to your signing key file}"
: "${BYTEPET_PASS_FILE:?Set BYTEPET_PASS_FILE to a file holding its password}"
ANDROID_JAR=${ANDROID_JAR:-/usr/lib/android-sdk/platforms/android-23/android.jar}

rm -rf build
mkdir -p build/assets/game build/classes

echo "1. Copy the game files"
cp -r ../index.html ../style.css ../js ../img ../fonts build/assets/game/

echo "2. Pack the manifest, icon and game files"
aapt package -f -M AndroidManifest.xml -S res -A build/assets -I "$ANDROID_JAR" -F build/unsigned.apk

echo "3. Compile the Java code, then convert it to Android's format"
aapt package -f -m -J build -M AndroidManifest.xml -S res -I "$ANDROID_JAR"
javac --release 8 -Xlint:-options -cp "$ANDROID_JAR" -d build/classes \
  build/com/fincazerostudio/bytepet/R.java src/com/fincazerostudio/bytepet/MainActivity.java
dalvik-exchange --dex --min-sdk-version=26 --output=build/classes.dex build/classes
(cd build && aapt add unsigned.apk classes.dex >/dev/null)

echo "4. Line up the contents, then sign"
zipalign -f 4 build/unsigned.apk build/BytePet.apk
apksigner sign --ks "$BYTEPET_KEY" --ks-pass "file:$BYTEPET_PASS_FILE" --min-sdk-version 26 build/BytePet.apk
apksigner verify --min-sdk-version 26 build/BytePet.apk
rm -f build/BytePet.apk.idsig
echo "Done: android/build/BytePet.apk"
