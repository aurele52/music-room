#! /bin/sh


echo "android-sdk start"


#! /bin/sh 

cd /sgoinfre/goinfre/Perso/$(whoami)/
wget https://dl.google.com/android/repository/platform-tools-latest-linux.zip
unzip platform-tools-latest-linux.zip
rm -rf  platform-tools-latest-linux.zip
echo  "/sgoinfre/goinfre/Perso/$(whoami)/platform-tools-latest-linux"


echo "android-sdk end"