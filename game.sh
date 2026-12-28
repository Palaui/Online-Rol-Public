#!/usr/bin/env sh
set -e
cd "$(dirname "$0")"
if [ ! -d node_modules ]; then
  echo "Installing dependencies, this only happens the first time..."
  npm install
fi
npm run dev -- --open
