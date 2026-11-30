#!/bin/bash
# R7 captures through the R5 film rig against the worktree build on :5175 (one at a time)
cd /tmp/claude-0/-home-user-crix/ba42f3b2-6497-510c-b515-9798bd1bce79/scratchpad/r7
B='b2=B&b2c=1&b2r=4&b2iso=1'
while IFS='|' read -r name flags scn ticks extra; do
  [ -z "$name" ] && continue
  [ -f F/$name/log.json ] && { echo "skip $name"; continue; }
  rm -rf F/$name; CRIX_PORT=5175 timeout 2400 node /tmp/claude-0/-home-user-crix/ba42f3b2-6497-510c-b515-9798bd1bce79/scratchpad/r5/r5film.mjs F/$name "$B&$flags" $scn $ticks $extra > F/$name.log 2>&1; echo "$name exit $?"
done < "$1"
echo CAP-DONE
