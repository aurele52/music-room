
#! /bin/sh

export DIRECTORY="/sgoinfre/goinfre/Perso/$(whoami)/android_studio_homes"


# in case we cant supress 
#lsof +D android-studio
# then  kil, pid 
# kill -f 9   

# DIRECTORY="/var/tmp/android_studio"



mkdir -p "$DIRECTORY/android_sdk" 
mkdir -p "$DIRECTORY/home"
mkdir -p "$DIRECTORY/gradle" 
mkdir -p "$DIRECTORY/android-avd"
cd "$DIRECTORY"

export ANDROID_SDK_HOME="/sgoinfre/goinfre/Perso/$(whoami)/android-studio"
export ANDROID_HOME="$DIRECTORY/"
export GRADLE_USER_HOME="$DIRECTORY/gradle"
export ANDROID_AVD_HOME="$DIRECTORY/android-avd"

cd /var/tmp/music-room/mobile

npx expo prebuild --platform android

cd  android 

./gradlew assembleDebug

cd "/sgoinfre/goinfre/Perso/$(whoami)/android-studio/bin"
./studio.sh