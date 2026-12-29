#!/bin/sh
# Rebuilds vendor/three.js with only the three.js names the game uses.
# In an empty folder: npm i three@0.188.0 esbuild@0.28.2 && sh <path>/vendor/build.sh
here=$(cd "$(dirname "$0")" && pwd)
names=$(cat "$here"/../src/*.js | grep -oE 'THREE\.[A-Z][A-Za-z0-9]*' | sed 's/THREE\.//' | sort -u | paste -sd, -)
echo "export { $names } from 'three';" > three-entry.js
npx esbuild three-entry.js --bundle --minify --format=esm --legal-comments=inline --outfile="$here/three.js"
