#!/bin/bash
# usage: tune.sh name '{"ASCEND":{...}}'
d=tune/$1; mkdir -p $d
node rre.mjs thy.mjs $d 48000 "$2" > $d/info.json && python3 zanal2.py $d/R7dry.wav $d/R8dry.wav | sed "s|$d/||" && python3 -c "import json;d=json.load(open('$d/info.json'));print('  gainR8',d['gainR8'],'layerIdentMs',d['layerIdenticalToR7UntilMs'])"
