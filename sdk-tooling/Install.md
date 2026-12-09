### install pnpm deps
```sh
    make install_pnpm
```

### install android studio in the goinfre ...
``` sh
    ./sdk-tooling/install_android_studio.sh
```

### setup environnement variables for all
```sh 
./sdk-tooling/env-setup.sh
```

### run the sdk once to accept sdk licences agreements 
```sh
./sgoinfre/goinfre/Perso/$(whoami)/android-studio/bin/studio.sh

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

