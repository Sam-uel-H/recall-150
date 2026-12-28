// Only the worker can request a read. Normal visits to either site are untouched.
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const source = location.hostname === 'neetcode.io' ? 'nc' : 'lc'
function onTarget() {
  return source === 'nc'
    ? /^\/practice\/practice\/neetcode150\/?$/.test(location.pathname)
    : /^\/progress\/?$/.test(location.pathname)
}
const all = (selector, scope = document) => Array.from(scope.querySelectorAll(selector))
const text = (el) => el?.textContent?.trim() ?? ''
async function neetcode() {
  const end = Date.now() + 28000
  let doneAt = 0
  while (Date.now() < end && onTarget()) {
    if (!document.body) {
      await wait(250)
      continue
    }
    const counts = all('[aria-label$="problems solved"]')
      .map((el) => el.getAttribute('aria-label').match(/^(\d+) of 150 problems solved$/))
      .filter(Boolean)
    const expected = counts.length ? Number(counts[0][1]) : null
    // Group headings, never the problem or save toggles.
    for (const b of all('button[aria-expanded="false"]')) {
      if (/\d+\s*\/\s*\d+\s*$/.test(text(b)) && !b.hasAttribute('aria-pressed')) b.click()
    }
    const toggles = all('[aria-label^="Toggle "][aria-label$=" solved status"][aria-pressed]')
    const checked = toggles.filter((t) => t.getAttribute('aria-pressed') === 'true')
    if (toggles.length === 150 && expected === checked.length && checked.length > 0) {
      if (!doneAt) doneAt = Date.now()
      if (Date.now() - doneAt > 900) {
        const rows = checked.map((t) => {
          const link = t.closest('tr')?.querySelector('a[href*="leetcode.com/problems/"]')
          return {
            name: t.getAttribute('aria-label').slice(7, -14),
            slug: link?.href.match(/problems\/([^/?#]+)/)?.[1] || '',
          }
        })
        return { rows }
      }
    } else doneAt = 0
    if (expected === 0 && toggles.length === 150 && Date.now() > end - 19000) return { error: 'empty' }
    await wait(450)
  }
  return { error: 'unavailable' }
}

async function json(path, init = {}) {
  const r = await fetch(path, {
    ...init,
    credentials: 'same-origin',
    signal: AbortSignal.timeout(11500),
  })
  if (!r.ok) throw new Error('unavailable')
  return r.json()
}
async function query(q, variables = {}) {
  const result = await json('/graphql/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: q, variables }),
  })
  return result.data
}
async function account() {
  const user = (await query('query { userStatus { isSignedIn username } }'))?.userStatus
  if (!user?.isSignedIn || !user.username) return {}
  const data = await query(
    `query RecallProgress($username:String!){
    recentAcSubmissionList(username:$username, limit:20){titleSlug timestamp}
    matchedUser(username:$username){
      submitStatsGlobal {acSubmissionNum {difficulty count submissions} totalSubmissionNum {difficulty submissions}}
      tagProblemCounts {advanced {tagName problemsSolved} intermediate {tagName problemsSolved} fundamental {tagName problemsSolved}}
      languageProblemCount {languageName problemsSolved}
    }
  }`,
    { username: user.username },
  )
  const profile = data?.matchedUser
  const byLevel = profile?.submitStatsGlobal?.acSubmissionNum || []
  const recent = (data?.recentAcSubmissionList || []).map((a) => ({
    slug: a.titleSlug,
    at: Number(a.timestamp),
  }))
  const skills = Object.values(profile?.tagProblemCounts || {})
    .flat()
    .map((t) => [t.tagName, t.problemsSolved])
  const languages = (profile?.languageProblemCount || []).map((l) => [l.languageName, l.problemsSolved])
  const stats = byLevel.length
    ? {
        levels: ['Easy', 'Medium', 'Hard'].map(
          (d) => byLevel.find((t) => t.difficulty === d)?.count ?? 0,
        ),
        submissions: profile.submitStatsGlobal.totalSubmissionNum.find((t) => t.difficulty === 'All')
          ?.submissions,
        skills,
        languages,
      }
    : undefined
  return { recent, stats }
}
async function accepted() {
  const result = await json('/api/problems/algorithms/')
  if (!result.user_name || !Array.isArray(result.stat_status_pairs)) return []
  return result.stat_status_pairs
    .filter((p) => p.status === 'ac')
    .map((p) => ({ id: p.stat.frontend_question_id, slug: p.stat.question__title_slug }))
}
function practiceRows() {
  const rows = []
  for (const tr of all('tr')) {
    const cells = all(':scope > td', tr)
    if (cells.length < 4 || !/^Accepted$/i.test(text(cells[2]))) continue
    const id = Number(text(cells[1]).match(/^(\d+)\s*\./)?.[1])
    const slug = tr.querySelector('a[href*="/problems/"]')?.href.match(/problems\/([^/?#]+)/)?.[1] || ''
    if (!id && !slug) continue
    const raw = text(cells[0])
    const d = raw.match(/^(\d{4})[.\/-](\d\d?)[.\/-](\d\d?)$/)
    const date = d ? [d[1], d[2].padStart(2, '0'), d[3].padStart(2, '0')].join('-') : ''
    rows.push({ id, slug, date })
  }
  return rows
}
async function leetcode() {
  const [rows, info] = await Promise.all([accepted().catch(() => []), account().catch(() => ({}))])
  const end = Date.now() + 8700
  while (!rows.length && !practiceRows().length && Date.now() < end && onTarget()) await wait(500)
  const page = practiceRows()
  if (!rows.length && !page.length && !info.recent?.length) return { error: 'empty' }
  return {
    rows: [...rows, ...page, ...(info.recent || [])],
    stats: info.stats,
    limited: !rows.length || !info.recent,
  }
}
let task
chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (sender.id !== chrome.runtime.id || source !== msg.source || !onTarget()) return
  if (msg.type === 'stillHere') {
    reply(true)
    return
  }
  if (msg.type !== 'read') return
  if (!task) task = (source === 'nc' ? neetcode() : leetcode()).catch(() => ({ error: 'unavailable' }))
  task.then(reply)
  return true
})
