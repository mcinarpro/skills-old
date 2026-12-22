---
type: regex
target: { source: file, path: quote.test.js }
pattern: '(?:test|it)\([\s\S]*(?:test|it)\('
match: contains
---
