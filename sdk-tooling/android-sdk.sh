# #! /bin/sh


# echo "android-sdk start"


# #! /bin/sh 

# cd /sgoinfre/goinfre/Perso/$(whoami)/
# wget https://dl.google.com/android/repository/platform-tools-latest-linux.zip
# unzip platform-tools-latest-linux.zip
# rm -rf  platform-tools-latest-linux.zip
# echo  "/sgoinfre/goinfre/Perso/$(whoami)/platform-tools-latest-linux"


# echo "android-sdk end"

#!/bin/sh

USER_NAME="$(whoami)"
export SGOINFRE_BASE="/sgoinfre/goinfre/Perso/$USER_NAME"
export STUDIO_HOME_DIR="$SGOINFRE_BASE/android_studio_homes"

mkdir -p \
  "$STUDIO_HOME_DIR/android_sdk" \
  "$STUDIO_HOME_DIR/home" \
  "$STUDIO_HOME_DIR/gradle" \
  "$STUDIO_HOME_DIR/android-avd" \
  "/var/tmp/pnpm"

export ANDROID_SDK_ROOT="$STUDIO_HOME_DIR/android_sdk"
export ANDROID_HOME="$ANDROID_SDK_ROOT"
export ANDROID_SDK_HOME="$STUDIO_HOME_DIR/home"
export GRADLE_USER_HOME="$STUDIO_HOME_DIR/gradle"
export ANDROID_AVD_HOME="$STUDIO_HOME_DIR/android-avd"
export PNPM_HOME="/var/tmp/pnpm"

export PATH="$PNPM_HOME:$ANDROID_HOME/platform-tools:$ANDROID_HOME/cmdline-tools/latest/bin:$PATH"