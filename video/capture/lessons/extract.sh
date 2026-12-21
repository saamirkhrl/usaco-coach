#!/bin/sh
# Rebuild the lesson clip frames used by the demo film's Learn chapter (see clips.json).
# Needs the lesson renders in video/out/lessons/. Run from this folder.
set -e
X(){ rm -rf "$4"; mkdir -p "$4"; ffmpeg -loglevel error -ss "$2" -t "$3" -i "../../out/lessons/$1.mp4" -vf "fps=30,crop=1920:900:0:0" -q:v 3 -start_number 0 "$4/%04d.jpg"; }
X complete-search 23.1 9.4 cs
X simulation 47.8 11.6 sim
X sorting 47.0 6.8 sort
X edge-cases 65.5 15.2 edge
