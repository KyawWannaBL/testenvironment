#!/usr/bin/env node
/* Britium testing env preflight. No external packages required. */
import fs from 'node:fs'
import path from 'node:path'

const root = process.cwd()
const candidates = ['.env.local', '.env.testing', '.env']
const found = candidates.filter((name) => fs.existsSync(path.join(root, name)))

function parseEnvFile(filePath) {
  const out = {}
  if (!fs.existsSync(filePath)) return out
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/)
  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const idx = trimmed.indexOf('=')
    if (idx === -1) continue
    const key = trimmed.slice(0, idx).trim()
    const value = trimmed.slice(idx + 1).trim().replace(/^['"]|['"]$/g, '')
    out[key] = value
  }
  return out
}

const merged = { ...process.env }
for (const name of found.reverse()) {
  Object.assign(merged, parseEnvFile(path.join(root, name)))
}

const required = ['VITE_SUPABASE_URL', 'VITE_SUPABASE_ANON_KEY']
const missing = required.filter((key) => !merged[key] || String(merged[key]).includes('YOUR_') || String(merged[key]).includes('placeholder'))

const errors = []
if (missing.length) {
  errors.push(`Missing or placeholder env value(s): ${missing.join(', ')}`)
}

const url = merged.VITE_SUPABASE_URL || ''
if (url && !/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(url)) {
  errors.push('VITE_SUPABASE_URL should look like https://PROJECT-REF.supabase.co')
}

const anon = merged.VITE_SUPABASE_ANON_KEY || ''
if (anon && !anon.startsWith('eyJ')) {
  errors.push('VITE_SUPABASE_ANON_KEY should look like a JWT and usually starts with eyJ')
}

const scanned = []
for (const rel of ['.env.local', '.env.testing', '.env']) {
  const p = path.join(root, rel)
  if (fs.existsSync(p)) scanned.push(rel)
}

if (errors.length) {
  console.error('\nBritium testing env check failed.')
  console.error(`Env files found: ${scanned.length ? scanned.join(', ') : 'none'}`)
  for (const error of errors) console.error(`- ${error}`)
  console.error('\nCreate .env.local from .env.testing.example and use your TEST Supabase project values.\n')
  process.exit(1)
}

console.log('Britium testing env check passed.')
console.log(`Env files found: ${scanned.length ? scanned.join(', ') : 'process env only'}`)
console.log(`Supabase URL: ${url.replace(/^(https:\/\/).+(\.supabase\.co)$/i, '$1***$2')}`)
