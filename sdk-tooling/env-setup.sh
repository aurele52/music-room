
# export ANDROID_SDK_HOME="$HOME/sgoinfre/android"
# export ANDROID_SDK_ROOT="$HOME/sgoinfre/android"
# export ANDROID_HOME="$HOME/sgoinfre/android"
# export GRADLE_USER_HOME="$HOME/sgoinfre/gradle"

#!/bin/sh

export DIRECTORY="/sgoinfre/goinfre/Perso/$(whoami)/android_studio_homes"

#lsof +D android-studio

# DIRECTORY="/var/tmp/android_studio"

mkdir -p "$DIRECTORY/android_sdk" "$DIRECTORY/home" "$DIRECTORY/gradle" "$DIRECTORY/android-avd"
cd "$DIRECTORY"

# '/var/tmp/android_studio'
export ANDROID_SDK_HOME="$DIRECTORY/android_sdk"
# export ANDROID_SDK_ROOT="/sgoinfre/goinfre/Perso/$(whoami)/android-studio"


export ANDROID_SDK_ROOT="/sgoinfre/goinfre/Perso/$(whoami)/android-studio/"

export ANDROID_HOME="$DIRECTORY/"
export GRADLE_USER_HOME="$DIRECTORY/gradle"
export ANDROID_AVD_HOME="$DIRECTORY/android-avd"

# Pour ceux qui souhaitent utiliser android studio sur les pc de l'ecole sans utiliser leur telephone:

# faire l'installation dans le goinfre (~/goinfre/Android)
# faire un symlink pour installer les images dans le goinfre (ln -s goinfre/.android .android)
# desactiver vulkan
# 
# Vulkan = off
# GLDirectMem = on
# dans ~/goinfre/.android/advancedFeatures.ini