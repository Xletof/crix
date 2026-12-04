# Build commit-pinned production bundles in isolated worktrees (never touches the canonical checkout).
set -e
S=/tmp/claude-0/s/128968870405/scratchpad
cd /home/user/crix
for c in "$@"; do
  W=$S/wt-$c
  [ -d $W ] || git worktree add --detach $W $c >/dev/null 2>&1
  ln -sfn /home/user/crix/node_modules $W/node_modules
  (cd $W && npx vite build --outDir $S/dist-$c --emptyOutDir > $S/build-$c.log 2>&1) && echo "built $c $(git rev-parse --short $c)"
done
