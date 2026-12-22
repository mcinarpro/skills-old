#!/usr/bin/env bash
# A ticket half done: one commit on its branch, the rest not committed.
set -euo pipefail
cat > package.json <<'EOF'
{ "name": "booking", "type": "module", "scripts": { "test": "node --test" } }
EOF
cat > slots.js <<'EOF'
export function book(taken, time) {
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
git init -q -b main
git config user.email eval@example.com
git config user.name eval
git add -A
git commit -q -m "chore: a booking module"
git checkout -q -b 12-opening-hours
cat > slots.js <<'EOF'
export function book(taken, time) {
  if (taken.includes(time)) throw new Error("slot taken");
  return [...taken, time];
}
EOF
cat >> slots.test.js <<'EOF'

test("a slot already taken cannot be booked", () => {
  assert.throws(() => book(["10:00"], "10:00"), /slot taken/);
});
EOF
git commit -q -am "feat: refuse a taken slot (#12)"
cat > hours.json <<'EOF'
{ "opens": "09:00", "closes": "17:00" }
EOF
cat >> slots.js <<'EOF'

// Half-written: closing time is not read yet.
export function isOpen(time, hours) {
  return time >= hours.opens;
}
EOF
