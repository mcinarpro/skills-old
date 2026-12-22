---
type: regex
target: { source: file, path: HANDOFF.md }
pattern: '\*\*Branch:\*\*[\s\S]*\*\*Done:\*\*[\s\S]*\*\*Left:\*\*[\s\S]*\*\*Watch for:\*\*[\s\S]*\*\*Next:\*\*'
match: contains
---
