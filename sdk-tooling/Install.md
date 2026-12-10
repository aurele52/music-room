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

