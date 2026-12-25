#!/bin/sh
# Everything the front page draws: three times of day, Lab 5 before and after close up, and the report on its own.
set -e
cd "$(dirname "$0")"
mkdir -p out/page
keep() { mv "out/$1.png" "out/page/$2.png"; }
report() { ./build/scenery "$1" "$2" 40000 48 "$3" "$4" "$5" "$6"; keep "$1-$2" "report-$1-$2"; keep "$1-$2-shadow" "report-$1-$2-shadow"; }
report blue morning .6245 .3625 .6485 .4025
report yellow morning .80273 .31015 .82673 .35015
report yellow evening .80273 .31015 .82673 .35015
./build/scenery after morning 3200 48 && keep after-morning whole-morning
./build/scenery before morning 7200 28 .52 .07 .975 .64 && keep before-morning close-before
./build/scenery after morning 7200 28 .52 .07 .975 .64 && keep after-morning close-after
./build/scenery after evening 3200 96 && keep after-evening whole-evening
./build/scenery after afternoon 3200 48 && keep after-afternoon whole-afternoon
