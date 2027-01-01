// Check the index as well as nonignored working files before sharing a checkout.
import { execFileSync } from 'node:child_process'
import { existsSync, lstatSync, readFileSync } from 'node:fs'
import { basename } from 'node:path'

const git = (...args) => execFileSync('git', args, { maxBuffer: 32 * 1024 * 1024 })
const names = (...args) => git('ls-files', '-z', ...args).toString().split('\0').filter(Boolean)
const privateName = /^(?:handoff.*\.md|recall-.*\.json|\.env(?:\..*)?|\.npmrc|.*\.local(?:\..*)?|.*\.(?:pem|key|bak|zip|sqlite|db|lnk|exe))$/i
const suspicious = [
  /(?:[a-z]:[\\/]Users[\\/]|\/(?:Users|home)\/)[a-z0-9_.-]+[\\/]/i,
  /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i,
  /(?:github_pat_|gh[pousr]_)[a-z0-9_]{20,}/i,
  /(?:AKIA|ASIA)[A-Z0-9]{16}|AIza[\w-]{35}|sk-[\w-]{24,}|xox[baprs]-[\w-]{10,}/,
  /(?:password|secret|api[_-]?key|authorization|LEETCODE_SESSION)\s*[:=]\s*["'][^"'\n]{6,}/i,
  /-----BEGIN (?:[A-Z]+ )?PRIVATE KEY-----/,
  /https?:\/\/[^/\s]+:[^/\s]+@/,
]
const failures = new Set()
function check(file, bytes) {
  if (privateName.test(basename(file)) || /(^|\/)(backups|exports|dist|dist-pages|node_modules)\//i.test(file)) {
    failures.add(file)
    return
  }
  if (bytes.includes(0)) return
  const text = bytes.toString()
  if (suspicious.some((pattern) => pattern.test(text)) ||
      (/"attempts"\s*:/.test(text) && /"settings"\s*:/.test(text)) ||
      (/"skills"\s*:/.test(text) && /"submissions"\s*:/.test(text))) {
    failures.add(file)
  }
}

const tracked = names('--cached')
for (const file of tracked) check(file, git('show', ':' + file))
for (const file of [...tracked, ...names('--others', '--exclude-standard')]) {
  if (existsSync(file) && lstatSync(file).isFile()) check(file, readFileSync(file))
}
if (failures.size) {
  console.error('Review these files locally before sharing. Matching contents are omitted.')
  for (const file of failures) console.error(file)
  process.exitCode = 1
} else {
  console.log('No matching private files or text patterns. Review history and images separately.')
}
