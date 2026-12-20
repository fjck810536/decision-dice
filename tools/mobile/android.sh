#!/bin/bash
# Local sideload build. Only package the offline player, never the development server.
set -euo pipefail
umask 077
cd "$(dirname "$0")/../.."
cache="$HOME/Library/Caches/DecisionDice"
if [[ -d "$cache/jdk17/Contents/Home" ]]; then
    export JAVA_HOME="${JAVA_HOME:-$cache/jdk17/Contents/Home}"
fi
if [[ -d "$cache/sdk" ]]; then
    export ANDROID_HOME="${ANDROID_HOME:-$cache/sdk}"
fi
export PATH="${JAVA_HOME:?Set JAVA_HOME to JDK 17}/bin:$PATH"
bt="${BUILD_TOOLS:-${ANDROID_HOME:?Set ANDROID_HOME}/build-tools/35.0.0}"
jarfile="${ANDROID_JAR:-${ANDROID_HOME:?Set ANDROID_HOME}/platforms/android-35/android.jar}"
key="$HOME/.android/decision-dice-debug.keystore"
apk="$PWD/dist/DecisionDice-android.apk"
work=$(mktemp -d)
mkdir -p "$work/classes" "$work/dex" "$work/assets"
cp dist/player/index.html "$work/assets/index.html"
"$bt/aapt2" compile --dir mobile/android/res -o "$work/res.zip"
"$bt/aapt2" link --manifest mobile/android/AndroidManifest.xml -I "$jarfile" \
    -o "$work/base.apk" -A "$work/assets" "$work/res.zip"
javac -encoding UTF-8 -source 8 -target 8 -bootclasspath "$jarfile" \
    -d "$work/classes" mobile/android/MainActivity.java
jar cf "$work/classes.jar" -C "$work/classes" .
"$bt/d8" --min-api 26 --lib "$jarfile" --output "$work/dex" "$work/classes.jar"
(cd "$work/dex" && zip -q "$work/base.apk" classes.dex)
"$bt/zipalign" -f -p 4 "$work/base.apk" "$work/aligned.apk"
if [[ ! -e "$key" ]]; then
    mkdir -p "$(dirname "$key")"
    keytool -genkeypair -keystore "$key" -storepass android -keypass android \
        -alias androiddebugkey -keyalg RSA -keysize 2048 -validity 10000 \
        -dname 'CN=Android Debug,O=Android,C=US'
fi
"$bt/apksigner" sign --ks "$key" --ks-pass pass:android --key-pass pass:android \
    --v4-signing-enabled false --out "$work/player.apk" "$work/aligned.apk"
"$bt/apksigner" verify --verbose "$work/player.apk"
"$bt/zipalign" -c 4 "$work/player.apk"
unzip -p "$work/player.apk" assets/index.html | cmp - dist/player/index.html
cp "$work/player.apk" "$apk"
echo "$apk"
