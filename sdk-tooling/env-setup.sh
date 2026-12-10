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



# sh-5.3$ export ANDROID_HOME=/sgoinfre/goinfre/Perso/fratardi/android-studio
# export ANDROID_SDK_ROOT="$ANDROID_HOME"