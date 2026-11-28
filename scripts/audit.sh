#!/usr/bin/env bash
# Zero-cost audit: fails if paid/forbidden SDKs appear, and lists every external network host used by the source.
set -u
cd "$(dirname "$0")/.."
echo "== forbidden dependencies in package.json =="
if grep -Ei '"(firebase|firebase-admin|@supabase/[^"]*|openai|@anthropic-ai/[^"]*|@google/generative-ai|stripe|mapbox[^"]*|@vercel/postgres|@vercel/kv|algoliasearch|@sendgrid/[^"]*|resend|twilio)"' package.json; then echo "FOUND forbidden package"; exit 1; else echo "none"; fi
echo "== forbidden names in source =="
if grep -rEil 'firebase|supabase|openai\.com|api\.anthropic|generativelanguage|mapbox|googleapis\.com/maps' app lib components migrations scripts/seed.ts scripts/migrate.ts 2>/dev/null; then echo "FOUND"; exit 1; else echo "none"; fi
echo "== external hosts referenced in source =="
grep -rhoE 'https?://[a-zA-Z0-9._:-]+' app lib components scripts 2>/dev/null | sort -u
