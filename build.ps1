param($jdk="$env:JAVA_HOME",$bt="$env:ANDROID_HOME/build-tools/35.0.0",$jar="$env:ANDROID_HOME/platforms/android-35/android.jar")
$ErrorActionPreference='Stop'
$PSNativeCommandUseErrorActionPreference=$true
Set-Location $PSScriptRoot
New-Item -ItemType Directory -Force out/classes,out/dex | Out-Null
& "$jdk/bin/javac.exe" -encoding UTF-8 -source 8 -target 8 -bootclasspath "$jar;$bt/core-lambda-stubs.jar" -d out/classes MainActivity.java
& "$jdk/bin/jar.exe" cf out/classes.jar -C out/classes .
& "$jdk/bin/java.exe" -cp "$bt/lib/d8.jar" com.android.tools.r8.D8 --min-api 26 --lib $jar --output out/dex out/classes.jar
& "$bt/aapt2.exe" compile --dir res -o out/res.zip
& "$bt/aapt2.exe" link -I $jar --manifest AndroidManifest.xml -A assets -o out/base.apk out/res.zip
& "$jdk/bin/jar.exe" uf out/base.apk -C out/dex classes.dex
& "$bt/zipalign.exe" -f 4 out/base.apk out/aligned.apk
if(!(Test-Path out/test.jks)){& "$jdk/bin/keytool.exe" -genkeypair -alias dinner -keyalg RSA -keystore out/test.jks -storepass android -keypass android -dname CN=Dinner -validity 10000}
& "$jdk/bin/java.exe" -jar "$bt/lib/apksigner.jar" sign --ks out/test.jks --ks-pass pass:android --out out/Dinner.apk out/aligned.apk
& "$jdk/bin/java.exe" -jar "$bt/lib/apksigner.jar" verify --verbose out/Dinner.apk
& "$bt/aapt.exe" dump badging out/Dinner.apk

