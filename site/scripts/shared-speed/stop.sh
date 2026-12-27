#!/bin/bash
# Stops the site that measure.sh left running with TOUR=1, and nothing else.   stop.sh COPY
cd "$1" && [ -f .speed-pid ] || { echo "No site of ours is running"; exit 0; }
pid=$(cat .speed-pid)
case "$(ps -o command= -p "$pid")" in *next*) pkill -P "$pid"; kill "$pid" ;; *) echo "Process $pid isn't our site, left alone" ;; esac
rm -f .speed-pid
