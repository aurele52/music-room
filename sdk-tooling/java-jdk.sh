#! /bin/sh 

mkdir /sgoinfre/goinfre/Perso/$(whoami)/
cd /sgoinfre/goinfre/Perso/$(whoami)/
wget https://download.oracle.com/java/27/latest/jdk-27_linux-x64_bin.tar.gz 
tar -xvf jdk-27_linux-x64_bin.tar.gz
rm -rf  jdk-27_linux-x64_bin.tar.gz
echo  "/sgoinfre/goinfre/Perso/$(whoami)/jdk-27.0.1.1"