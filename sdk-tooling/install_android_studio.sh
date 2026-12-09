#!/bin/sh


cd "/sgoinfre/goinfre/Perso/$(whoami)/android_studio"
wget https://edgedl.me.gvt1.com/android/studio/ide-zips/2026.2.3.6/android-studio-rabbit3-linux.tar.gz
tar -xvf android-studio-rabbit3-linux.tar.gz
rm -rf android-studio-rabbit3-linux.tar.gz
echo "/sgoinfre/goinfre/Perso/$(whoami)/android_studio"
# rule_new:
# 	cd mobile && npx expo prebuild --platform android

# gradle_it: 
# 	cd mobile/android &&  ./gradlew assembleDebug
# 	# ouputs there mobile/android/app/build/outputs/apk/debug/app-debug.apk