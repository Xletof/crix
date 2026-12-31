#!/bin/bash
# PREV: another commit served on :5174 beside the working tree's :5173, for A/B.   bash tests/rigs/prev.sh <commit> <empty dir>
# Prints the server's PID; stop it with `kill <pid>`.
set -e
R=$(cd "$(dirname "$0")/../.." && pwd); D=$2; [ -n "$1" ] && [ -n "$D" ] || { echo "usage: prev.sh <commit> <empty dir>"; exit 2; }
mkdir -p "$D"; [ -z "$(ls -A "$D")" ] || { echo "$D is not empty"; exit 2; }
git -C "$R" archive "$1" | tar -x -C "$D"; ln -s "$R/node_modules" "$D/node_modules"; cd "$D"
nohup node node_modules/.bin/vite --port 5174 --strictPort > "$D/vite.log" 2>&1 &
echo $!
