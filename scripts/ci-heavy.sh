#!/usr/bin/env bash
# Every check on a fresh full clone, without secrets or a deploy; exits 0 only if all passed.
# buildbox runs it when main has changed and sets VITEST_MAX_WORKERS for the shared machine.
set -euo pipefail
cd "$(dirname "$0")/.."

export CI=true PATH="$PWD/node_modules/.bin:$PATH"
scratch=$(mktemp -d)
trap 'rm -rf "$scratch"' EXIT

# CI's shared checks and lane runner, at the version ci.yml pins. Fetching an
# empty ref would run whatever NavHur/actions has on main.
pin=$(sed -nE 's|.*uses: NavHur/actions/checks@([0-9a-f]{40}).*|\1|p' .github/workflows/ci.yml)
[[ $pin =~ ^[0-9a-f]{40}$ ]] || {
  echo 'ci-heavy: ci.yml must pin NavHur/actions/checks to one full SHA' >&2
  exit 1
}
actions="$scratch/actions"
git init -q "$actions"
git -C "$actions" fetch -q --depth 1 https://github.com/NavHur/actions.git "$pin"
git -C "$actions" checkout -q FETCH_HEAD

# File size fails only on files that grew past the cap since the base: the last
# commit that passed here, or else the previous main.
base=$(git rev-parse --verify "${CI_HEAVY_BASE:-HEAD^}^{commit}")

free_port() {
  node -e 'const s = require("node:net").createServer().listen(0, "127.0.0.1", () => { console.log(s.address().port); s.close() })'
}

bun install --frozen-lockfile
playwright install --only-shell chromium

COMMANDS="shared-checks=SCOPE=tree BASE=$base bash '$actions/checks/run.sh'
format=vp fmt --check
lint=vp run lint
typecheck=vp run typecheck
doctor=vp run doctor
unit=vp test run
build=vp build" bash "$actions/run-parallel/run.sh"

# Another checkout may hold the default port. Assigned alone, so a failed lookup stops the run.
port=$(free_port)
PLAYWRIGHT_PORT=$port vp run test:e2e
echo 'ci-heavy: passed'
