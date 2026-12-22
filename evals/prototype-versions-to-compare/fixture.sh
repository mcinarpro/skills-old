#!/usr/bin/env bash
# A one-page site, on main.
set -euo pipefail
cat > index.html <<'EOF'
<!doctype html>
<title>Solar panels – a quote in two minutes</title>
<h1>Solar panels for your roof</h1>
<section id="quote"><!-- the quote card goes here --></section>
EOF
cat > AGENTS.md <<'EOF'
# solar

A one-page site. Open `index.html`. No build.
EOF
git init -q -b main
git config user.email eval@example.com
git config user.name eval
git add -A
git commit -q -m "chore: a one-page site"
