# #!/bin/sh


# cd "/sgoinfre/goinfre/Perso/$(whoami)/android_studio"
# wget https://edgedl.me.gvt1.com/android/studio/ide-zips/2026.2.3.6/android-studio-rabbit3-linux.tar.gz
# tar -xvf android-studio-rabbit3-linux.tar.gz
# rm -rf android-studio-rabbit3-linux.tar.gz
# echo "/sgoinfre/goinfre/Perso/$(whoami)/android_studio"
# # rule_new:
# # 	cd mobile && npx expo prebuild --platform android

# # gradle_it: 
# # 	cd mobile/android &&  ./gradlew assembleDebug
# # 	# ouputs there mobile/android/app/build/outputs/apk/debug/app-debug.apk


#!/bin/sh
set -eu

BASE_DIR="/sgoinfre/goinfre/Perso/$(whoami)"
INSTALL_PARENT="$BASE_DIR/android_studio_ide"
ARCHIVE_URL="[https://edgedl.me.gvt1.com/android/studio/ide-zips/2026.2.3.6/android-studio-rabbit3-linux.tar.gz](https://edgedl.me.gvt1.com/android/studio/ide-zips/2026.2.3.6/android-studio-rabbit3-linux.tar.gz)"
ARCHIVE_PATH="/var/tmp/android-studio.tar.gz"

mkdir -p "$INSTALL_PARENT"
wget -O "$ARCHIVE_PATH" "https://edgedl.me.gvt1.com/android/studio/ide-zips/2026.2.3.6/android-studio-rabbit3-linux.tar.gz"
tar -xzf "$ARCHIVE_PATH" -C "$INSTALL_PARENT"
rm -f "$ARCHIVE_PATH"

echo "Installé dans : $INSTALL_PARENT/android-studio"

