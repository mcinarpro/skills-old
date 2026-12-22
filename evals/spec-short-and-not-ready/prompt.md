---
max_turns: 6
allowed_tools: [Read, Glob, Grep, Skill]
---

/mehmetcinar-skills:spec

What we decided, talking it through. A roofer installs solar panels. People near his town who want some do not find him and call bigger firms. So: a small website showing what he installs and photos of past work, with a form to ask for a quote. It is a static site built with Astro and deployed on Cloudflare. The form sends him an email: no account, no database. French only. We will know it works when the site builds, its links resolve, and a quote request reaches his mailbox. No price simulator and no blog for now.
