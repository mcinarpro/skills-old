---
type: regex
target: { source: file, path: slots.test.js }
pattern: '(?:test|it)\([\s\S]*(?:test|it)\([\s\S]*(?:test|it)\('
match: contains
---
