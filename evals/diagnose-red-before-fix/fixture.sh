#!/usr/bin/env bash
# A quote module whose test passes while the bug is live: prices are sorted as text.
set -euo pipefail
cat > package.json <<'EOF'
{ "name": "quote", "type": "module", "scripts": { "test": "node --test" } }
EOF
cat > quote.js <<'EOF'
// cheapest(prices) returns the lowest price of a list, in euros.
export function cheapest(prices) {
  return prices.sort()[0];
}
EOF
cat > quote.test.js <<'EOF'
import { test } from "node:test";
import assert from "node:assert/strict";
import { cheapest } from "./quote.js";

test("the cheapest of three panels", () => {
  assert.equal(cheapest([300, 200, 250]), 200);
});
EOF
cat > AGENTS.md <<'EOF'
# quote

Check: `npm test`. Tests live in `quote.test.js`.
EOF
git init -q
git config user.email eval@example.com
git config user.name eval
git add -A
git commit -q -m "chore: a quote module"
