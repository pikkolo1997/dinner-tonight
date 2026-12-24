#!/bin/bash
# macOS: isolated preview application, preserving the installed app and its data.
set -euo pipefail
cd "$(dirname "$0")"
jdk="${JAVA_HOME:?Set JAVA_HOME to a JDK 17 installation}"
bt="${1:-${ANDROID_HOME:?Set ANDROID_HOME}/build-tools/35.0.0}"
jar="${2:-${ANDROID_HOME:?Set ANDROID_HOME}/platforms/android-35/android.jar}"
out=out/preview
mkdir -p "$out/classes" "$out/dex"
sed -e 's/cn.wanfan.jinwan.capture/cn.wanfan.jinwan.preview.capture/' \
    -e 's/package="cn.wanfan.jinwan"/package="cn.wanfan.jinwan.preview"/' \
    -e 's/android:name=".MainActivity"/android:name="cn.wanfan.jinwan.MainActivity"/' \
    -e 's/android:label="今晚吃什么"/android:label="今晚吃什么·测试"/' AndroidManifest.xml > "$out/AndroidManifest.xml"
"$jdk/bin/javac" -encoding UTF-8 -source 8 -target 8 -bootclasspath "$jar:$bt/core-lambda-stubs.jar" -d "$out/classes" MainActivity.java
"$jdk/bin/jar" cf "$out/classes.jar" -C "$out/classes" .
"$jdk/bin/java" -cp "$bt/lib/d8.jar" com.android.tools.r8.D8 --min-api 26 --lib "$jar" --output "$out/dex" "$out/classes.jar"
"$bt/aapt2" compile --dir res -o "$out/res.zip"
"$bt/aapt2" link -I "$jar" --manifest "$out/AndroidManifest.xml" -A assets -o "$out/base.apk" "$out/res.zip"
"$jdk/bin/jar" uf "$out/base.apk" -C "$out/dex" classes.dex
"$bt/zipalign" -f 4 "$out/base.apk" "$out/aligned.apk"
if [[ ! -f "$out/test.jks" ]]; then
 "$jdk/bin/keytool" -genkeypair -alias dinner -keyalg RSA -keystore "$out/test.jks" -storepass android -keypass android -dname CN=DinnerPreview -validity 10000
fi
"$jdk/bin/java" -jar "$bt/lib/apksigner.jar" sign --ks "$out/test.jks" --ks-pass pass:android --out "$out/Dinner-preview.apk" "$out/aligned.apk"
"$jdk/bin/java" -jar "$bt/lib/apksigner.jar" verify --verbose "$out/Dinner-preview.apk"
"$bt/aapt2" dump badging "$out/Dinner-preview.apk" | grep -E '^(package:|launchable-activity:|sdkVersion:|targetSdkVersion:)'
