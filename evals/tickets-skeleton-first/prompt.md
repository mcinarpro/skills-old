---
max_turns: 6
allowed_tools: [Read, Glob, Grep, Skill]
---

/mehmetcinar-skills:tickets

The spec, for a new project with no code yet:

## Problem

People near a roofer's town who want solar panels do not find him, and call bigger firms.

## Solution

A small website: what he installs, photos of past work, and a form to ask for a quote.

## Decisions

- A static site built with Astro, deployed on Cloudflare.
- The quote form sends him an email. No account, no database.
- French only.

## Checks

- The site builds, and its links resolve.
- A quote request reaches his mailbox.

## Out of scope

- A price simulator. A blog.
