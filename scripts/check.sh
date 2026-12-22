#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

npm run typecheck
npm run lint
npm run lint:css
npm run format:check
npm run test
npm run build
npm run build:firefox
