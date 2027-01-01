import assert from 'node:assert/strict'
import { lstatSync, readFileSync, readdirSync } from 'node:fs'
import { join, sep } from 'node:path'

// Vite also copies public/ verbatim. Fail closed before uploading any unexpected file.
const dir = 'dist-pages'
const files = readdirSync(dir, { recursive: true }).map((f) => f.split(sep).join('/'))
const allowed = /^(?:index\.html|mark\.svg|night\.svg|assets\/(?:index-[\w-]+\.(?:js|css)|inter-[\w-]+\.woff2))$/
let script = ''
for (const file of files) {
  const path = join(dir, file)
  const stat = lstatSync(path)
  if (file === 'assets' && stat.isDirectory()) continue
  assert(stat.isFile() && allowed.test(file), 'Unexpected file in Pages build')
  if (file.endsWith('.js')) script += readFileSync(path, 'utf8')
}
const html = readFileSync(join(dir, 'index.html'), 'utf8')
assert(html.includes("connect-src 'none'"), 'Missing connection policy')
assert(html.includes('src="/recall-150/assets/index-'), 'Incorrect Pages base path')
assert(script.includes('demo-'), 'Missing sample data')
// Never print the bundle in public CI logs, even on failure.
const forbidden = /localStorage|sessionStorage|indexedDB|document\.cookie|recall\.nc150|recall:(request|result|connected)|Import JSON|Export JSON|Reset progress|Exit demo|127\.0\.0\.1/
assert(!forbidden.test(script), 'Found storage or personal tracker features in the demo bundle')
console.log('Pages artifact contains only demo assets, without tracker storage or sync hooks.')
