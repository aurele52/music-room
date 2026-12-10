### install pnpm deps
```sh
    make install_pnpm
```

```makefile
PROVIDER ?= "podman"
MANAGER ?= "pnpm"
PYTHON_CMD ?= "python3"
PNPM_TEMPORARY_HOME ?= "/var/tmp/pnpm"

.PHONY: install  install_pnpm db db-down api web mobile build check migrate status test clean dev 

install_pnpm:
	mkdir -p "$(PNPM_TEMPORARY_HOME)" && chmod 700 "$(PNPM_TEMPORARY_HOME)"
	curl -fsSL https://get.pnpm.io/install.sh | env PNPM_HOME="$(PNPM_TEMPORARY_HOME)" sh -

clean:
	rm -rf "$(PNPM_TEMPORARY_HOME)"

install: install_pnpm
	$(MANAGER) install --frozen-lockfile
	$(MANAGER) db:generate
	$(PYTHON_CMD) scripts/generate-audio.py

db:
	$(PROVIDER) compose up -d db

db-down:
	$(PROVIDER) compose down

api:
	$(MANAGER) dev:api

web:
	$(MANAGER) dev:web

mobile:
	$(MANAGER) dev:mobile

migrate:
	$(MANAGER) db:migrate

status:
	$(MANAGER) db:status

build:
	$(MANAGER) build

check:
	$(MANAGER) check

test:
	bash scripts/validate-all.sh

dev:
	$(MANAGER) dev

.PHONY: mail mail-down lint

mail:
	$(PROVIDER) compose up -d mailpit

mail-down:
	$(PROVIDER) compose stop mailpit

lint:
	$(MANAGER) --filter music-room-mobile lint


rule_new:
	cd mobile && npx expo prebuild --platform android

gradle_it: 
	cd mobile/android &&  ./gradlew assembleDebug
	# ouputs there mobile/android/app/build/outputs/apk/debug/app-debug.apk
```


### install android studio in the goinfre ...
``` sh
    ./sdk-tooling/install_android_studio.sh
```

```install_android_studio.sh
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
```


### setup environnement variables for all
```sh 
./sdk-tooling/env-setup.sh
```


```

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
```


### run the sdk once to accept sdk licences agreements 
```sh
./sgoinfre/goinfre/Perso/$(whoami)/android-studio/bin/studio.sh

```

```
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
```
### build the expo prebuild  (needs the pnpm to be installed )
```sh 
cd /var/tmp/music-room/mobile
npx expo prebuild --platform android

```

### launch the build of the apk
```sh
cd /var/tmp/music-room/mobile/android 
./gradlew assembleDebug
```




sh-5.3$ ls -la /usr/lib/jvm
find /usr/lib/jvm /sgoinfre/goinfre/Perso/fratardi/android_studio_ide /sgoinfre/goinfre/Perso/fratardi/android-studio /sgoinfre/goinfre/Perso/fratardi/android_studio_homes -name "javac" 2>/dev/null
./gradlew -q javaToolchains
total 16
drwxr-xr-x.  4 root root 4096 Oct  8 13:53 .
dr-xr-xr-x. 66 root root 8192 Dec  4 08:21 ..
drwxr-xr-x.  6 root root   91 Dec  4 08:21 java-25-openjdk
drwxr-xr-x.  6 root root   91 Dec  4 08:20 java-latest-openjdk
lrwxrwxrwx.  1 root root   21 Jul 24 19:02 jre -> /etc/alternatives/jre
lrwxrwxrwx.  1 root root   24 Jul 24 19:02 jre-25 -> /etc/alternatives/jre_25
lrwxrwxrwx.  1 root root   32 Jul 24 19:02 jre-25-openjdk -> /etc/alternatives/jre_25_openjdk
lrwxrwxrwx.  1 root root   24 Jul 29 12:34 jre-26 -> /etc/alternatives/jre_26
lrwxrwxrwx.  1 root root   32 Jul 29 12:34 jre-26-openjdk -> /etc/alternatives/jre_26_openjdk
lrwxrwxrwx.  1 root root   24 Oct  8 13:53 jre-27 -> /etc/alternatives/jre_27
lrwxrwxrwx.  1 root root   32 Oct  8 13:53 jre-27-openjdk -> /etc/alternatives/jre_27_openjdk
lrwxrwxrwx.  1 root root   29 Jul 24 19:02 jre-openjdk -> /etc/alternatives/jre_openjdk
/sgoinfre/goinfre/Perso/fratardi/android_studio_ide/android-studio/jbr/bin/javac
/sgoinfre/goinfre/Perso/fratardi/android-studio/jbr/bin/javac
^C
[ExpoRootProject] The Kotlin Gradle plugin used by this build is 2.2.10, but the version catalog declares 2.2.0. Using the plugin version.uration 'classpath'
[ExpoRootProject] Using the following versions:
  - buildTools:  37.0.0
  - minSdk:      24
  - compileSdk:  37
  - targetSdk:   36
  - ndk:         27.1.12297006
  - kotlin:      2.2.10
  - ksp:         2.2.10-2.0.2
 ℹ️  Applying gradle plugin 'expo-max-sdk-override-plugin'
  [expo-max-sdk-override-plugin] This plugin will find all permissions declared with `android:maxSdkVersion`. If there exists a declaration with the `android:maxSdkVersion` annotation and another one without, the plugin will remove the annotation from the final merged manifest. In order to see a log with the changes run a clean build of the app.

Using expo modules
  - expo-dom-webview (58.0.2)
  - expo-log-box (58.0.15)
  - expo-constants (58.0.16)
Linking react-native-worklets native libs into expo-modules-core build tasks
task ':react-native-worklets:mergeDebugNativeLibs'
task ':react-native-worklets:mergeReleaseNativeLibs'
  - expo-modules-core (58.2.0)
  - [📦] expo-asset (58.0.21)
  - [📦] expo-audio (58.0.12)
  - [📦] expo-file-system (58.0.15)
  - [📦] expo-font (58.0.12)
  - [📦] expo-keep-awake (58.0.4)
  - [📦] expo-linking (58.0.17)
  - [📦] expo-location (58.0.23)
  - [📦] expo-router (58.0.33)
  - [📦] expo-secure-store (58.0.3)
  - [📦] expo-sqlite (58.0.18)
  - [📦] expo-status-bar (58.0.5)


 + Options
     | Auto-detection:     Enabled
     | Auto-download:      Enabled

 + Eclipse Temurin JDK 17 (17.0.21.1+2)
     | Location:           /sgoinfre/goinfre/Perso/fratardi/android_studio_homes/gradle/jdks/eclipse_adoptium-17-amd64-linux.2
     | Language Version:   17
     | Vendor:             Eclipse Temurin
     | Architecture:       amd64
     | Is JDK:             true
     | Detected by:        Auto-provisioned by Gradle

 + Eclipse Temurin JDK 25 (25.0.3+9-LTS)
     | Location:           /sgoinfre/goinfre/Perso/fratardi/android_studio_homes/gradle/jdks/eclipse_adoptium-25-amd64-linux.2
     | Language Version:   25
     | Vendor:             Eclipse Temurin
     | Architecture:       amd64
     | Is JDK:             true
     | Detected by:        Auto-provisioned by Gradle

 + Red Hat, Inc. JRE 25 (25.0.5.1+2)
     | Location:           /usr/lib/jvm/java-25-openjdk
     | Language Version:   25
     | Vendor:             Red Hat, Inc.
     | Architecture:       amd64
     | Is JDK:             false
     | Detected by:        Current JVM

 + Red Hat, Inc. JRE 27 (27.0.1.1+4)
     | Location:           /usr/lib/jvm/java-latest-openjdk
     | Language Version:   27
     | Vendor:             Red Hat, Inc.
     | Architecture:       amd64
     | Is JDK:             false
     | Detected by:        Common Linux Locations

sh-5.3$ 



```sh
export JAVA_HOME=/sgoinfre/goinfre/Perso/fratardi/android_studio_homes/gradle/jdks/eclipse_adoptium-17-amd64-linux.2
export PATH="$JAVA_HOME/bin:$PATH"
java -version
javac -version
./gradlew --stop
./gradlew assembleDebug


```


```sh
cd /var/tmp/music-room
pnpm install
```
```sh
cd /var/tmp/music-room
pnpm --filter ./mobile add expo-asset
```
```sh
cd /var/tmp/music-room/mobile/android
./gradlew assembleDebug
```