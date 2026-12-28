#!/usr/bin/env sh
set -e
cd "$(dirname "$0")"
if [ ! -d node_modules ]; then
  echo "Installing dependencies, this only happens the first time..."
  npm install
fi
echo
echo "Open the Network address below on your phone, on the same Wi-Fi."
echo
npm run mobile
