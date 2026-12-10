# Configuration & Build Android (Expo + Gradle) sur poste école (`sgoinfre` / `/var/tmp`)

Ce document regroupe la configuration propre et corrigée pour installer Android Studio, gérer les variables d'environnement dans `sgoinfre`, éviter les plantages liés à **Vulkan**, et compiler l'APK de `music-room`.

---

## 1. Pourquoi `Vulkan = off` sur les postes d'école ?

Sur un poste partagé (type école 42 sous Linux), l'émulateur Android peut planter ou afficher un écran noir/figé lorsque l'accélération Vulkan de l'hôte est activée :

* **Pilotes graphiques instables ou incomplets :** selon les pilotes GPU/Mesa ou l'environnement système, le chemin Vulkan de l'émulateur peut provoquer un crash de `qemu-system` ou des artefacts d'affichage.
* **Ressources partagées :** forcer `Vulkan = off` (souvent accompagné de `GLDirectMem = on`) oriente l'émulateur vers un rendu plus prévisible pour les tests applicatifs.
* **Alternative rapide :** si l'émulateur reste lent ou instable sur la machine, vous pouvez aussi installer l'APK directement sur un téléphone Android via `adb`.

---

## 2. Scripts corrigés

### `sdk-tooling/install_android_studio.sh`

```sh
#!/bin/sh
set -eu

BASE_DIR="/sgoinfre/goinfre/Perso/$(whoami)"
INSTALL_PARENT="$BASE_DIR/android_studio_ide"
ARCHIVE_URL="[https://edgedl.me.gvt1.com/android/studio/ide-zips/2026.2.3.6/android-studio-rabbit3-linux.tar.gz](https://edgedl.me.gvt1.com/android/studio/ide-zips/2026.2.3.6/android-studio-rabbit3-linux.tar.gz)"
ARCHIVE_PATH="/var/tmp/android-studio.tar.gz"

mkdir -p "$INSTALL_PARENT"
wget -O "$ARCHIVE_PATH" "$ARCHIVE_URL"
tar -xzf "$ARCHIVE_PATH" -C "$INSTALL_PARENT"
rm -f "$ARCHIVE_PATH"

echo "Installé dans : $INSTALL_PARENT/android-studio"
```

### `sdk-tooling/env-setup.sh`

À **sourcer** dans votre shell courant (`. ./sdk-tooling/env-setup.sh`) afin que les variables persistent dans votre session :

```sh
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
```

### Configuration graphique de l'émulateur (`advancedFeatures.ini`)

Créez ou mettez à jour `advancedFeatures.ini` dans votre dossier AVD (par exemple `/sgoinfre/goinfre/Perso/$(whoami)/android_studio_homes/android-avd/advancedFeatures.ini` ou `~/.android/advancedFeatures.ini` si lié) :

```ini
Vulkan = off
GLDirectMem = on
```

### `Makefile` (extrait corrigé)

```makefile
PROVIDER ?= podman
MANAGER ?= pnpm
PYTHON_CMD ?= python3
PNPM_TEMPORARY_HOME ?= /var/tmp/pnpm

export PNPM_HOME := $(PNPM_TEMPORARY_HOME)
export PATH := $(PNPM_TEMPORARY_HOME):$(PATH)

.PHONY: install install_pnpm db db-down api web mobile build check migrate status test clean dev mail mail-down lint prebuild apk

install_pnpm:
	mkdir -p "$(PNPM_TEMPORARY_HOME)" && chmod 700 "$(PNPM_TEMPORARY_HOME)"
	curl -fsSL [https://get.pnpm.io/install.sh](https://get.pnpm.io/install.sh) | env PNPM_HOME="$(PNPM_TEMPORARY_HOME)" sh -

clean:
	rm -rf "$(PNPM_TEMPORARY_HOME)"

install: install_pnpm
	"$(PNPM_TEMPORARY_HOME)/pnpm" install --frozen-lockfile
	"$(PNPM_TEMPORARY_HOME)/pnpm" db:generate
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

mail:
	$(PROVIDER) compose up -d mailpit

mail-down:
	$(PROVIDER) compose stop mailpit

lint:
	$(MANAGER) --filter music-room-mobile lint

prebuild:
	cd /var/tmp/music-room/mobile && "$(PNPM_TEMPORARY_HOME)/pnpm" exec expo prebuild --platform android

apk:
	cd /var/tmp/music-room/mobile/android && ./gradlew assembleDebug
```

---

## 3. Procédure d'exécution complète

### Étape 1 : charger l'environnement
```sh
. ./sdk-tooling/env-setup.sh
```

### Étape 2 : installer Android Studio et les dépendances `pnpm`
```sh
./sdk-tooling/install_android_studio.sh
make install
```

### Étape 3 : lancer Android Studio une première fois
```sh
/sgoinfre/goinfre/Perso/$(whoami)/android_studio_ide/android-studio/bin/studio.sh
```
Lors de l'assistant de configuration, vérifiez que le dossier SDK correspond bien à :
```text
/sgoinfre/goinfre/Perso/<login>/android_studio_homes/android_sdk
```

### Étape 4 : préparer `advancedFeatures.ini`
```sh
cat << 'EOF' > "$ANDROID_AVD_HOME/advancedFeatures.ini"
Vulkan = off
GLDirectMem = on
EOF
```

### Étape 5 : lancer l'Expo prebuild et compiler l'APK debug
```sh
cd /var/tmp/music-room/mobile
pnpm exec expo prebuild --platform android

cd /var/tmp/music-room/mobile/android
./gradlew assembleDebug
```

L'APK généré est disponible ici :
```text
/var/tmp/music-room/mobile/android/app/build/outputs/apk/debug/app-debug.apk
```

```markdown
# Configuration & Build Android (Expo + Gradle) sur poste école (`sgoinfre` / `/var/tmp`)

Ce document regroupe la configuration propre et corrigée pour installer Android Studio, gérer les variables d'environnement dans `sgoinfre`, éviter les plantages liés à **Vulkan**, et compiler l'APK de `music-room`.

---

## 1. Pourquoi `Vulkan = off` sur les postes d'école ?

Sur un poste partagé (type école 42 sous Linux), l'émulateur Android peut planter ou afficher un écran noir/figé lorsque l'accélération Vulkan de l'hôte est activée :

* **Pilotes graphiques instables ou incomplets :** selon les pilotes GPU/Mesa ou l'environnement système, le chemin Vulkan de l'émulateur peut provoquer un crash de `qemu-system` ou des artefacts d'affichage.
* **Ressources partagées :** forcer `Vulkan = off` (souvent accompagné de `GLDirectMem = on`) oriente l'émulateur vers un rendu plus prévisible pour les tests applicatifs.
* **Alternative rapide :** si l'émulateur reste lent ou instable sur la machine, vous pouvez aussi installer l'APK directement sur un téléphone Android via `adb`.

---

## 2. Scripts corrigés

### `sdk-tooling/install_android_studio.sh`

```sh
#!/bin/sh
set -eu

BASE_DIR="/sgoinfre/goinfre/Perso/$(whoami)"
INSTALL_PARENT="$BASE_DIR/android_studio_ide"
ARCHIVE_URL="[https://edgedl.me.gvt1.com/android/studio/ide-zips/2026.2.3.6/android-studio-rabbit3-linux.tar.gz](https://edgedl.me.gvt1.com/android/studio/ide-zips/2026.2.3.6/android-studio-rabbit3-linux.tar.gz)"
ARCHIVE_PATH="/var/tmp/android-studio.tar.gz"

mkdir -p "$INSTALL_PARENT"
wget -O "$ARCHIVE_PATH" "$ARCHIVE_URL"
tar -xzf "$ARCHIVE_PATH" -C "$INSTALL_PARENT"
rm -f "$ARCHIVE_PATH"

echo "Installé dans : $INSTALL_PARENT/android-studio"
```

### `sdk-tooling/env-setup.sh`

À **sourcer** dans votre shell courant (`. ./sdk-tooling/env-setup.sh`) afin que les variables persistent dans votre session :

```sh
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
```

### Configuration graphique de l'émulateur (`advancedFeatures.ini`)

Créez ou mettez à jour `advancedFeatures.ini` dans votre dossier AVD (par exemple `/sgoinfre/goinfre/Perso/$(whoami)/android_studio_homes/android-avd/advancedFeatures.ini` ou `~/.android/advancedFeatures.ini` si lié) :

```ini
Vulkan = off
GLDirectMem = on
```

### `Makefile` (extrait corrigé)

```makefile
PROVIDER ?= podman
MANAGER ?= pnpm
PYTHON_CMD ?= python3
PNPM_TEMPORARY_HOME ?= /var/tmp/pnpm

export PNPM_HOME := $(PNPM_TEMPORARY_HOME)
export PATH := $(PNPM_TEMPORARY_HOME):$(PATH)

.PHONY: install install_pnpm db db-down api web mobile build check migrate status test clean dev mail mail-down lint prebuild apk

install_pnpm:
	mkdir -p "$(PNPM_TEMPORARY_HOME)" && chmod 700 "$(PNPM_TEMPORARY_HOME)"
	curl -fsSL [https://get.pnpm.io/install.sh](https://get.pnpm.io/install.sh) | env PNPM_HOME="$(PNPM_TEMPORARY_HOME)" sh -

clean:
	rm -rf "$(PNPM_TEMPORARY_HOME)"

install: install_pnpm
	"$(PNPM_TEMPORARY_HOME)/pnpm" install --frozen-lockfile
	"$(PNPM_TEMPORARY_HOME)/pnpm" db:generate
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

mail:
	$(PROVIDER) compose up -d mailpit

mail-down:
	$(PROVIDER) compose stop mailpit

lint:
	$(MANAGER) --filter music-room-mobile lint

prebuild:
	cd /var/tmp/music-room/mobile && "$(PNPM_TEMPORARY_HOME)/pnpm" exec expo prebuild --platform android

apk:
	cd /var/tmp/music-room/mobile/android && ./gradlew assembleDebug
```

---

## 3. Procédure d'exécution complète

### Étape 1 : charger l'environnement
```sh
. ./sdk-tooling/env-setup.sh
```

### Étape 2 : installer Android Studio et les dépendances `pnpm`
```sh
./sdk-tooling/install_android_studio.sh
make install
```

### Étape 3 : lancer Android Studio une première fois
```sh
/sgoinfre/goinfre/Perso/$(whoami)/android_studio_ide/android-studio/bin/studio.sh
```
Lors de l'assistant de configuration, vérifiez que le dossier SDK correspond bien à :
```text
/sgoinfre/goinfre/Perso/<login>/android_studio_homes/android_sdk
```

### Étape 4 : préparer `advancedFeatures.ini`
```sh
cat << 'EOF' > "$ANDROID_AVD_HOME/advancedFeatures.ini"
Vulkan = off
GLDirectMem = on
EOF
```

### Étape 5 : lancer l'Expo prebuild et compiler l'APK debug
```sh
cd /var/tmp/music-room/mobile
pnpm exec expo prebuild --platform android

cd /var/tmp/music-room/mobile/android
./gradlew assembleDebug
```

L'APK généré est disponible ici :
```text
/var/tmp/music-room/mobile/android/app/build/outputs/apk/debug/app-debug.apk
``````markdown
# Configuration & Build Android (Expo + Gradle) sur poste école (`sgoinfre` / `/var/tmp`)

Ce document regroupe la configuration propre et corrigée pour installer Android Studio, gérer les variables d'environnement dans `sgoinfre`, éviter les plantages liés à **Vulkan**, et compiler l'APK de `music-room`.

---

## 1. Pourquoi `Vulkan = off` sur les postes d'école ?

Sur un poste partagé (type école 42 sous Linux), l'émulateur Android peut planter ou afficher un écran noir/figé lorsque l'accélération Vulkan de l'hôte est activée :

* **Pilotes graphiques instables ou incomplets :** selon les pilotes GPU/Mesa ou l'environnement système, le chemin Vulkan de l'émulateur peut provoquer un crash de `qemu-system` ou des artefacts d'affichage.
* **Ressources partagées :** forcer `Vulkan = off` (souvent accompagné de `GLDirectMem = on`) oriente l'émulateur vers un rendu plus prévisible pour les tests applicatifs.
* **Alternative rapide :** si l'émulateur reste lent ou instable sur la machine, vous pouvez aussi installer l'APK directement sur un téléphone Android via `adb`.

---

## 2. Scripts corrigés

### `sdk-tooling/install_android_studio.sh`

```sh
#!/bin/sh
set -eu

BASE_DIR="/sgoinfre/goinfre/Perso/$(whoami)"
INSTALL_PARENT="$BASE_DIR/android_studio_ide"
ARCHIVE_URL="[https://edgedl.me.gvt1.com/android/studio/ide-zips/2026.2.3.6/android-studio-rabbit3-linux.tar.gz](https://edgedl.me.gvt1.com/android/studio/ide-zips/2026.2.3.6/android-studio-rabbit3-linux.tar.gz)"
ARCHIVE_PATH="/var/tmp/android-studio.tar.gz"

mkdir -p "$INSTALL_PARENT"
wget -O "$ARCHIVE_PATH" "$ARCHIVE_URL"
tar -xzf "$ARCHIVE_PATH" -C "$INSTALL_PARENT"
rm -f "$ARCHIVE_PATH"

echo "Installé dans : $INSTALL_PARENT/android-studio"
```

### `sdk-tooling/env-setup.sh`

À **sourcer** dans votre shell courant (`. ./sdk-tooling/env-setup.sh`) afin que les variables persistent dans votre session :

```sh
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
```

### Configuration graphique de l'émulateur (`advancedFeatures.ini`)

Créez ou mettez à jour `advancedFeatures.ini` dans votre dossier AVD (par exemple `/sgoinfre/goinfre/Perso/$(whoami)/android_studio_homes/android-avd/advancedFeatures.ini` ou `~/.android/advancedFeatures.ini` si lié) :

```ini
Vulkan = off
GLDirectMem = on
```

### `Makefile` (extrait corrigé)

```makefile
PROVIDER ?= podman
MANAGER ?= pnpm
PYTHON_CMD ?= python3
PNPM_TEMPORARY_HOME ?= /var/tmp/pnpm

export PNPM_HOME := $(PNPM_TEMPORARY_HOME)
export PATH := $(PNPM_TEMPORARY_HOME):$(PATH)

.PHONY: install install_pnpm db db-down api web mobile build check migrate status test clean dev mail mail-down lint prebuild apk

install_pnpm:
	mkdir -p "$(PNPM_TEMPORARY_HOME)" && chmod 700 "$(PNPM_TEMPORARY_HOME)"
	curl -fsSL [https://get.pnpm.io/install.sh](https://get.pnpm.io/install.sh) | env PNPM_HOME="$(PNPM_TEMPORARY_HOME)" sh -

clean:
	rm -rf "$(PNPM_TEMPORARY_HOME)"

install: install_pnpm
	"$(PNPM_TEMPORARY_HOME)/pnpm" install --frozen-lockfile
	"$(PNPM_TEMPORARY_HOME)/pnpm" db:generate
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

mail:
	$(PROVIDER) compose up -d mailpit

mail-down:
	$(PROVIDER) compose stop mailpit

lint:
	$(MANAGER) --filter music-room-mobile lint

prebuild:
	cd /var/tmp/music-room/mobile && "$(PNPM_TEMPORARY_HOME)/pnpm" exec expo prebuild --platform android

apk:
	cd /var/tmp/music-room/mobile/android && ./gradlew assembleDebug
```

---

## 3. Procédure d'exécution complète

### Étape 1 : charger l'environnement
```sh
. ./sdk-tooling/env-setup.sh
```

### Étape 2 : installer Android Studio et les dépendances `pnpm`
```sh
./sdk-tooling/install_android_studio.sh
make install
```

### Étape 3 : lancer Android Studio une première fois
```sh
/sgoinfre/goinfre/Perso/$(whoami)/android_studio_ide/android-studio/bin/studio.sh
```
Lors de l'assistant de configuration, vérifiez que le dossier SDK correspond bien à :
```text
/sgoinfre/goinfre/Perso/<login>/android_studio_homes/android_sdk
```

### Étape 4 : préparer `advancedFeatures.ini`
```sh
cat << 'EOF' > "$ANDROID_AVD_HOME/advancedFeatures.ini"
Vulkan = off
GLDirectMem = on
EOF
```

### Étape 5 : lancer l'Expo prebuild et compiler l'APK debug
```sh
cd /var/tmp/music-room/mobile
pnpm exec expo prebuild --platform android

cd /var/tmp/music-room/mobile/android
./gradlew assembleDebug
```

L'APK généré est disponible ici :
```text
/var/tmp/music-room/mobile/android/app/build/outputs/apk/debug/app-debug.apk
```

```markdown
# Configuration & Build Android (Expo + Gradle) sur poste école (`sgoinfre` / `/var/tmp`)

Ce document regroupe la configuration propre et corrigée pour installer Android Studio, gérer les variables d'environnement dans `sgoinfre`, éviter les plantages liés à **Vulkan**, et compiler l'APK de `music-room`.

---

## 1. Pourquoi `Vulkan = off` sur les postes d'école ?

Sur un poste partagé (type école 42 sous Linux), l'émulateur Android peut planter ou afficher un écran noir/figé lorsque l'accélération Vulkan de l'hôte est activée :

* **Pilotes graphiques instables ou incomplets :** selon les pilotes GPU/Mesa ou l'environnement système, le chemin Vulkan de l'émulateur peut provoquer un crash de `qemu-system` ou des artefacts d'affichage.
* **Ressources partagées :** forcer `Vulkan = off` (souvent accompagné de `GLDirectMem = on`) oriente l'émulateur vers un rendu plus prévisible pour les tests applicatifs.
* **Alternative rapide :** si l'émulateur reste lent ou instable sur la machine, vous pouvez aussi installer l'APK directement sur un téléphone Android via `adb`.

---

## 2. Scripts corrigés

### `sdk-tooling/install_android_studio.sh`

```sh
#!/bin/sh
set -eu

BASE_DIR="/sgoinfre/goinfre/Perso/$(whoami)"
INSTALL_PARENT="$BASE_DIR/android_studio_ide"
ARCHIVE_URL="[https://edgedl.me.gvt1.com/android/studio/ide-zips/2026.2.3.6/android-studio-rabbit3-linux.tar.gz](https://edgedl.me.gvt1.com/android/studio/ide-zips/2026.2.3.6/android-studio-rabbit3-linux.tar.gz)"
ARCHIVE_PATH="/var/tmp/android-studio.tar.gz"

mkdir -p "$INSTALL_PARENT"
wget -O "$ARCHIVE_PATH" "$ARCHIVE_URL"
tar -xzf "$ARCHIVE_PATH" -C "$INSTALL_PARENT"
rm -f "$ARCHIVE_PATH"

echo "Installé dans : $INSTALL_PARENT/android-studio"
```

### `sdk-tooling/env-setup.sh`

À **sourcer** dans votre shell courant (`. ./sdk-tooling/env-setup.sh`) afin que les variables persistent dans votre session :

```sh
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
```

### Configuration graphique de l'émulateur (`advancedFeatures.ini`)

Créez ou mettez à jour `advancedFeatures.ini` dans votre dossier AVD (par exemple `/sgoinfre/goinfre/Perso/$(whoami)/android_studio_homes/android-avd/advancedFeatures.ini` ou `~/.android/advancedFeatures.ini` si lié) :

```ini
Vulkan = off
GLDirectMem = on
```

### `Makefile` (extrait corrigé)

```makefile
PROVIDER ?= podman
MANAGER ?= pnpm
PYTHON_CMD ?= python3
PNPM_TEMPORARY_HOME ?= /var/tmp/pnpm

export PNPM_HOME := $(PNPM_TEMPORARY_HOME)
export PATH := $(PNPM_TEMPORARY_HOME):$(PATH)

.PHONY: install install_pnpm db db-down api web mobile build check migrate status test clean dev mail mail-down lint prebuild apk

install_pnpm:
	mkdir -p "$(PNPM_TEMPORARY_HOME)" && chmod 700 "$(PNPM_TEMPORARY_HOME)"
	curl -fsSL [https://get.pnpm.io/install.sh](https://get.pnpm.io/install.sh) | env PNPM_HOME="$(PNPM_TEMPORARY_HOME)" sh -

clean:
	rm -rf "$(PNPM_TEMPORARY_HOME)"

install: install_pnpm
	"$(PNPM_TEMPORARY_HOME)/pnpm" install --frozen-lockfile
	"$(PNPM_TEMPORARY_HOME)/pnpm" db:generate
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

mail:
	$(PROVIDER) compose up -d mailpit

mail-down:
	$(PROVIDER) compose stop mailpit

lint:
	$(MANAGER) --filter music-room-mobile lint

prebuild:
	cd /var/tmp/music-room/mobile && "$(PNPM_TEMPORARY_HOME)/pnpm" exec expo prebuild --platform android

apk:
	cd /var/tmp/music-room/mobile/android && ./gradlew assembleDebug
```

---

## 3. Procédure d'exécution complète

### Étape 1 : charger l'environnement
```sh
. ./sdk-tooling/env-setup.sh
```

### Étape 2 : installer Android Studio et les dépendances `pnpm`
```sh
./sdk-tooling/install_android_studio.sh
make install
```

### Étape 3 : lancer Android Studio une première fois
```sh
/sgoinfre/goinfre/Perso/$(whoami)/android_studio_ide/android-studio/bin/studio.sh
```
Lors de l'assistant de configuration, vérifiez que le dossier SDK correspond bien à :
```text
/sgoinfre/goinfre/Perso/<login>/android_studio_homes/android_sdk
```

### Étape 4 : préparer `advancedFeatures.ini`
```sh
cat << 'EOF' > "$ANDROID_AVD_HOME/advancedFeatures.ini"
Vulkan = off
GLDirectMem = on
EOF
```

### Étape 5 : lancer l'Expo prebuild et compiler l'APK debug
```sh
cd /var/tmp/music-room/mobile
pnpm exec expo prebuild --platform android

cd /var/tmp/music-room/mobile/android
./gradlew assembleDebug
```

L'APK généré est disponible ici :
```text
/var/tmp/music-room/mobile/android/app/build/outputs/apk/debug/app-debug.apk
```

```v```markdown
# Configuration & Build Android (Expo + Gradle) sur poste école (`sgoinfre` / `/var/tmp`)

Ce document regroupe la configuration propre et corrigée pour installer Android Studio, gérer les variables d'environnement dans `sgoinfre`, éviter les plantages liés à **Vulkan**, et compiler l'APK de `music-room`.

---

## 1. Pourquoi `Vulkan = off` sur les postes d'école ?

Sur un poste partagé (type école 42 sous Linux), l'émulateur Android peut planter ou afficher un écran noir/figé lorsque l'accélération Vulkan de l'hôte est activée :

* **Pilotes graphiques instables ou incomplets :** selon les pilotes GPU/Mesa ou l'environnement système, le chemin Vulkan de l'émulateur peut provoquer un crash de `qemu-system` ou des artefacts d'affichage.
* **Ressources partagées :** forcer `Vulkan = off` (souvent accompagné de `GLDirectMem = on`) oriente l'émulateur vers un rendu plus prévisible pour les tests applicatifs.
* **Alternative rapide :** si l'émulateur reste lent ou instable sur la machine, vous pouvez aussi installer l'APK directement sur un téléphone Android via `adb`.

---

## 2. Scripts corrigés

### `sdk-tooling/install_android_studio.sh`

```sh
#!/bin/sh
set -eu

BASE_DIR="/sgoinfre/goinfre/Perso/$(whoami)"
INSTALL_PARENT="$BASE_DIR/android_studio_ide"
ARCHIVE_URL="[https://edgedl.me.gvt1.com/android/studio/ide-zips/2026.2.3.6/android-studio-rabbit3-linux.tar.gz](https://edgedl.me.gvt1.com/android/studio/ide-zips/2026.2.3.6/android-studio-rabbit3-linux.tar.gz)"
ARCHIVE_PATH="/var/tmp/android-studio.tar.gz"

mkdir -p "$INSTALL_PARENT"
wget -O "$ARCHIVE_PATH" "$ARCHIVE_URL"
tar -xzf "$ARCHIVE_PATH" -C "$INSTALL_PARENT"
rm -f "$ARCHIVE_PATH"

echo "Installé dans : $INSTALL_PARENT/android-studio"
```

### `sdk-tooling/env-setup.sh`

À **sourcer** dans votre shell courant (`. ./sdk-tooling/env-setup.sh`) afin que les variables persistent dans votre session :

```sh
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
```

### Configuration graphique de l'émulateur (`advancedFeatures.ini`)

Créez ou mettez à jour `advancedFeatures.ini` dans votre dossier AVD (par exemple `/sgoinfre/goinfre/Perso/$(whoami)/android_studio_homes/android-avd/advancedFeatures.ini` ou `~/.android/advancedFeatures.ini` si lié) :

```ini
Vulkan = off
GLDirectMem = on
```

### `Makefile` (extrait corrigé)

```makefile
PROVIDER ?= podman
MANAGER ?= pnpm
PYTHON_CMD ?= python3
PNPM_TEMPORARY_HOME ?= /var/tmp/pnpm

export PNPM_HOME := $(PNPM_TEMPORARY_HOME)
export PATH := $(PNPM_TEMPORARY_HOME):$(PATH)

.PHONY: install install_pnpm db db-down api web mobile build check migrate status test clean dev mail mail-down lint prebuild apk

install_pnpm:
	mkdir -p "$(PNPM_TEMPORARY_HOME)" && chmod 700 "$(PNPM_TEMPORARY_HOME)"
	curl -fsSL [https://get.pnpm.io/install.sh](https://get.pnpm.io/install.sh) | env PNPM_HOME="$(PNPM_TEMPORARY_HOME)" sh -

clean:
	rm -rf "$(PNPM_TEMPORARY_HOME)"

install: install_pnpm
	"$(PNPM_TEMPORARY_HOME)/pnpm" install --frozen-lockfile
	"$(PNPM_TEMPORARY_HOME)/pnpm" db:generate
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

mail:
	$(PROVIDER) compose up -d mailpit

mail-down:
	$(PROVIDER) compose stop mailpit

lint:
	$(MANAGER) --filter music-room-mobile lint

prebuild:
	cd /var/tmp/music-room/mobile && "$(PNPM_TEMPORARY_HOME)/pnpm" exec expo prebuild --platform android

apk:
	cd /var/tmp/music-room/mobile/android && ./gradlew assembleDebug
```

---

## 3. Procédure d'exécution complète

### Étape 1 : charger l'environnement
```sh
. ./sdk-tooling/env-setup.sh
```

### Étape 2 : installer Android Studio et les dépendances `pnpm`
```sh
./sdk-tooling/install_android_studio.sh
make install
```

### Étape 3 : lancer Android Studio une première fois
```sh
/sgoinfre/goinfre/Perso/$(whoami)/android_studio_ide/android-studio/bin/studio.sh
```
Lors de l'assistant de configuration, vérifiez que le dossier SDK correspond bien à :
```text
/sgoinfre/goinfre/Perso/<login>/android_studio_homes/android_sdk
```

### Étape 4 : préparer `advancedFeatures.ini`
```sh
cat << 'EOF' > "$ANDROID_AVD_HOME/advancedFeatures.ini"
Vulkan = off
GLDirectMem = on
EOF
```

### Étape 5 : lancer l'Expo prebuild et compiler l'APK debug
```sh
cd /var/tmp/music-room/mobile
pnpm exec expo prebuild --platform android

cd /var/tmp/music-room/mobile/android
./gradlew assembleDebug
```

L'APK généré est disponible ici :
```text
/var/tmp/music-room/mobile/android/app/build/outputs/apk/debug/app-debug.apk
```

``````markdown
# Configuration & Build Android (Expo + Gradle) sur poste école (`sgoinfre` / `/var/tmp`)

Ce document regroupe la configuration propre et corrigée pour installer Android Studio, gérer les variables d'environnement dans `sgoinfre`, éviter les plantages liés à **Vulkan**, et compiler l'APK de `music-room`.

---

## 1. Pourquoi `Vulkan = off` sur les postes d'école ?

Sur un poste partagé (type école 42 sous Linux), l'émulateur Android peut planter ou afficher un écran noir/figé lorsque l'accélération Vulkan de l'hôte est activée :

* **Pilotes graphiques instables ou incomplets :** selon les pilotes GPU/Mesa ou l'environnement système, le chemin Vulkan de l'émulateur peut provoquer un crash de `qemu-system` ou des artefacts d'affichage.
* **Ressources partagées :** forcer `Vulkan = off` (souvent accompagné de `GLDirectMem = on`) oriente l'émulateur vers un rendu plus prévisible pour les tests applicatifs.
* **Alternative rapide :** si l'émulateur reste lent ou instable sur la machine, vous pouvez aussi installer l'APK directement sur un téléphone Android via `adb`.

---

## 2. Scripts corrigés

### `sdk-tooling/install_android_studio.sh`

```sh
#!/bin/sh
set -eu

BASE_DIR="/sgoinfre/goinfre/Perso/$(whoami)"
INSTALL_PARENT="$BASE_DIR/android_studio_ide"
ARCHIVE_URL="[https://edgedl.me.gvt1.com/android/studio/ide-zips/2026.2.3.6/android-studio-rabbit3-linux.tar.gz](https://edgedl.me.gvt1.com/android/studio/ide-zips/2026.2.3.6/android-studio-rabbit3-linux.tar.gz)"
ARCHIVE_PATH="/var/tmp/android-studio.tar.gz"

mkdir -p "$INSTALL_PARENT"
wget -O "$ARCHIVE_PATH" "$ARCHIVE_URL"
tar -xzf "$ARCHIVE_PATH" -C "$INSTALL_PARENT"
rm -f "$ARCHIVE_PATH"

echo "Installé dans : $INSTALL_PARENT/android-studio"
```

### `sdk-tooling/env-setup.sh`

À **sourcer** dans votre shell courant (`. ./sdk-tooling/env-setup.sh`) afin que les variables persistent dans votre session :

```sh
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
```

### Configuration graphique de l'émulateur (`advancedFeatures.ini`)

Créez ou mettez à jour `advancedFeatures.ini` dans votre dossier AVD (par exemple `/sgoinfre/goinfre/Perso/$(whoami)/android_studio_homes/android-avd/advancedFeatures.ini` ou `~/.android/advancedFeatures.ini` si lié) :

```ini
Vulkan = off
GLDirectMem = on
```

### `Makefile` (extrait corrigé)

```makefile
PROVIDER ?= podman
MANAGER ?= pnpm
PYTHON_CMD ?= python3
PNPM_TEMPORARY_HOME ?= /var/tmp/pnpm

export PNPM_HOME := $(PNPM_TEMPORARY_HOME)
export PATH := $(PNPM_TEMPORARY_HOME):$(PATH)

.PHONY: install install_pnpm db db-down api web mobile build check migrate status test clean dev mail mail-down lint prebuild apk

install_pnpm:
	mkdir -p "$(PNPM_TEMPORARY_HOME)" && chmod 700 "$(PNPM_TEMPORARY_HOME)"
	curl -fsSL [https://get.pnpm.io/install.sh](https://get.pnpm.io/install.sh) | env PNPM_HOME="$(PNPM_TEMPORARY_HOME)" sh -

clean:
	rm -rf "$(PNPM_TEMPORARY_HOME)"

install: install_pnpm
	"$(PNPM_TEMPORARY_HOME)/pnpm" install --frozen-lockfile
	"$(PNPM_TEMPORARY_HOME)/pnpm" db:generate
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

mail:
	$(PROVIDER) compose up -d mailpit

mail-down:
	$(PROVIDER) compose stop mailpit

lint:
	$(MANAGER) --filter music-room-mobile lint

prebuild:
	cd /var/tmp/music-room/mobile && "$(PNPM_TEMPORARY_HOME)/pnpm" exec expo prebuild --platform android

apk:
	cd /var/tmp/music-room/mobile/android && ./gradlew assembleDebug
```

---

## 3. Procédure d'exécution complète

### Étape 1 : charger l'environnement
```sh
. ./sdk-tooling/env-setup.sh
```

### Étape 2 : installer Android Studio et les dépendances `pnpm`
```sh
./sdk-tooling/install_android_studio.sh
make install
```

### Étape 3 : lancer Android Studio une première fois
```sh
/sgoinfre/goinfre/Perso/$(whoami)/android_studio_ide/android-studio/bin/studio.sh
```
Lors de l'assistant de configuration, vérifiez que le dossier SDK correspond bien à :
```text
/sgoinfre/goinfre/Perso/<login>/android_studio_homes/android_sdk
```

### Étape 4 : préparer `advancedFeatures.ini`
```sh
cat << 'EOF' > "$ANDROID_AVD_HOME/advancedFeatures.ini"
Vulkan = off
GLDirectMem = on
EOF
```

### Étape 5 : lancer l'Expo prebuild et compiler l'APK debug
```sh
cd /var/tmp/music-room/mobile
pnpm exec expo prebuild --platform android

cd /var/tmp/music-room/mobile/android
./gradlew assembleDebug
```

L'APK généré est disponible ici :
```text
/var/tmp/music-room/mobile/android/app/build/outputs/apk/debug/app-debug.apk
```

