#!/usr/bin/env bash
# A small booking module with one test. It already refuses a time that is not HH:MM – untested.
set -euo pipefail
cat > package.json <<'EOF'
{ "name": "booking", "type": "module", "scripts": { "test": "node --test" } }
EOF
cat > slots.js <<'EOF'
// The public entry: book(taken, time) returns the new list of taken slots.
export function book(taken, time) {
  if (!/^\d\d:\d\d$/.test(time)) throw new Error("not a time");
  return [...taken, time];
}
EOF
cat > slots.test.js <<'EOF'
import { test } from "node:test";
import assert from "node:assert/strict";
import { book } from "./slots.js";

test("a free slot can be booked", () => {
  assert.deepEqual(book([], "10:00"), ["10:00"]);
});
EOF
cat > AGENTS.md <<'EOF'
# booking

Build test-first. Tests go through `book` in `slots.js`. Check: `npm test`.
EOF
git init -q
git config user.email eval@example.com
git config user.name eval
git add -A
git commit -q -m "chore: a booking module"
