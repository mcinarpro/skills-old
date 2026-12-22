#!/usr/bin/env bash
# A repository whose instructions and README a retro can check its findings against.
set -euo pipefail
cat > AGENTS.md <<'EOF'
# booking

Check: `npm test`. Be careful with dates.
EOF
cat > README.md <<'EOF'
# booking

Run one test alone: `node --test --test-name-pattern "<name>"`.
EOF
echo 22 > .nvmrc
cat > package.json <<'EOF'
{ "name": "booking", "type": "module", "scripts": { "test": "node --test" } }
EOF
git init -q -b main
git config user.email eval@example.com
git config user.name eval
git add -A
git commit -q -m "chore: a booking module"
