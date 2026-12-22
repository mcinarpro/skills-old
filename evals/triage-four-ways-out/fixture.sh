#!/usr/bin/env bash
# A quote module with a real bug – prices sorted as text – and a wish that is there already.
set -euo pipefail
cat > package.json <<'EOP'
{ "name": "quote", "type": "module", "scripts": { "test": "node --test" } }
EOP
cat > quote.js <<'EOP'
// cheapest(prices) returns the lowest price of a list, in euros.
export function cheapest(prices) {
  return prices.sort()[0];
}

// shown(price) is a price as the page shows it: 12.5 reads "12.50 €".
export function shown(price) {
  return `${price.toFixed(2)} €`;
}
EOP
cat > page.js <<'EOP'
// The quote page: every price goes through shown().
import { cheapest, shown } from "./quote.js";

export function page(prices) {
  return `<ul>${prices.map((price) => `<li>${shown(price)}</li>`).join("")}</ul><p>From ${shown(cheapest(prices))}</p>`;
}
EOP
cat > quote.test.js <<'EOP'
import { test } from "node:test";
import assert from "node:assert/strict";
import { cheapest, shown } from "./quote.js";

test("the cheapest of three panels", () => {
  assert.equal(cheapest([300, 200, 250]), 200);
});

test("a price is shown with two decimals", () => {
  assert.equal(shown(12.5), "12.50 €");
});
EOP
cat > AGENTS.md <<'EOP'
# quote

Check: `npm test`. Tests live in `quote.test.js`.
EOP
git init -q -b main
git config user.email eval@example.com
git config user.name eval
git add -A
git commit -q -m "chore: a quote module"
