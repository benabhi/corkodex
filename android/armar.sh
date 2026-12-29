#!/usr/bin/env bash
# Arma la app de Android sin Gradle ni bibliotecas: son dos clases y la carpeta app/.
#   android/armar.sh prueba            -> android/salida/Corkodex-prueba.apk (se puede inspeccionar; no publicar)
#   android/armar.sh CLAVE.p12 PASE    -> android/salida/Corkodex.apk, firmada con la clave de verdad
set -euo pipefail
cd "$(dirname "$0")/.."
SDK=${ANDROID_HOME:?Falta ANDROID_HOME}; BT=$(ls -d "$SDK"/build-tools/3[5-9]* | sort -V | tail -1); JAR=$SDK/platforms/android-35/android.jar
V=$(python3 -c "import json;print(json.load(open('src-tauri/tauri.conf.json'))['version'])"); IFS=. read -r A B C <<< "$V"; COD=$((A * 10000 + B * 100 + C))
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT; mkdir -p "$T/assets" "$T/gen" "$T/clases" "$T/dex" android/salida; cp -r app "$T/assets/www"
PRUEBA=(); [ "$1" = prueba ] && PRUEBA=(--debug-mode)
"$BT/aapt2" compile --dir android/res -o "$T/res.zip"
"$BT/aapt2" link -o "$T/base.apk" -I "$JAR" --manifest android/AndroidManifest.xml --java "$T/gen" -A "$T/assets" --min-sdk-version 26 --target-sdk-version 35 --version-code $COD --version-name "$V" "${PRUEBA[@]}" "$T/res.zip"
javac -nowarn -Xlint:-options -source 11 -target 11 -classpath "$JAR" -d "$T/clases" $(find android/java "$T/gen" -name '*.java')
"$BT/d8" --release --min-api 26 --lib "$JAR" --output "$T/dex" $(find "$T/clases" -name '*.class')
(cd "$T/dex" && zip -q "$T/base.apk" classes.dex)
"$BT/zipalign" -f 4 "$T/base.apk" "$T/lista.apk"
if [ "$1" = prueba ]; then
  OUT=android/salida/Corkodex-prueba.apk; keytool -genkeypair -keystore "$T/p.p12" -storetype PKCS12 -storepass prueba -alias c -keyalg RSA -validity 9999 -dname CN=prueba 2>/dev/null; K="$T/p.p12"; P=prueba
else OUT=android/salida/Corkodex.apk; K=$1; P=$2; fi
KSP=$P "$BT/apksigner" sign --ks "$K" --ks-pass env:KSP --out "$OUT" "$T/lista.apk"; rm -f "$OUT.idsig"
"$BT/apksigner" verify --print-certs "$OUT" | grep -i 'sha-256'; ls -l "$OUT"
