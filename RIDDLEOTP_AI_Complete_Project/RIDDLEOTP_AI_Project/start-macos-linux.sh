#!/usr/bin/env bash
set -e
(cd server && npm install && npm run dev) &
sleep 3
(cd client && npm install && npm run dev) &
wait
