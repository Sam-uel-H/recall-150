import { problems } from './problems.ts'
import { localDate, validDate, type Data, type Attempt } from './model.ts'

type Pair = [string, number]
export type Profile = {
  levels: number[]
  skills: Pair[]
  languages: Pair[]
  submissions: number
  asOf: string
}
export type Sync = {
  profile?: Profile
  ignored?: string[]
  disabled?: boolean
  lc?: string
  nc?: string
}
type Site = 'nc' | 'lc'
type Row = { id?: number; slug?: string; name?: string; date?: string; at?: number }
type Response = { rows?: Row[]; limited?: boolean; stats?: Profile; error?: string }
export type Payload = Partial<Record<Site, Response>>

const count = (n: unknown) => typeof n === 'number' && Number.isSafeInteger(n) && n >= 0
function validProfile(p: Profile) {
  return (
    p &&
    validDate(p.asOf) &&
    count(p.submissions) &&
    Array.isArray(p.levels) &&
    p.levels.length === 3 &&
    p.levels.every(count) &&
    [p.languages, p.skills].every(
      (list) =>
        Array.isArray(list) &&
        list.length <= 500 &&
        list.every(
          (e) =>
            Array.isArray(e) &&
            e.length === 2 &&
            typeof e[0] === 'string' &&
            e[0].length <= 80 &&
            count(e[1]),
        ),
    )
  )
}
export function validSync(s: Sync) {
  return (
    s &&
    typeof s === 'object' &&
    !Array.isArray(s) &&
    (s.disabled === undefined || typeof s.disabled === 'boolean') &&
    (s.profile === undefined || validProfile(s.profile)) &&
    [s.lc, s.nc].every((d) => d === undefined || validDate(d)) &&
    (s.ignored === undefined ||
      (Array.isArray(s.ignored) && s.ignored.every((i) => typeof i === 'string' && i.length <= 100)))
  )
}
const bySlug = new Map(problems.map((p) => [p.leetcode.split('/')[4], p.id]))
const byName = new Map(problems.map((p) => [p.name.toLowerCase(), p.id]))
const ids = new Set(problems.map((p) => p.id))
export function mergeProgress(data: Data, payload: Payload, today: string) {
  const sync = { ...data.sync }
  const attempts = [...data.attempts]
  const labels: string[] = []
  const incoming = new Map<number, { dates: Set<string>; sites: Set<Site> }>()
  for (const site of ['lc', 'nc'] as Site[]) {
    const reply = payload[site]
    const title = site === 'lc' ? 'LeetCode' : 'NeetCode'
    if (!Array.isArray(reply?.rows) || reply.rows.length === 0 || reply.rows.length > 30000) {
      labels.push(
        title + (reply?.error === 'empty' ? ' · no solves or signed out' : ' · check sign-in or retry'),
      )
      continue
    }
    const matches = new Set<number>()
    for (const r of reply.rows) {
      if (!r || typeof r !== 'object') continue
      const id =
        bySlug.get(r.slug ?? '') ??
        (typeof r.name === 'string' ? byName.get(r.name.trim().toLowerCase()) : undefined) ??
        r.id
      if (!id || !ids.has(id)) continue
      matches.add(id)
      if (!incoming.has(id)) incoming.set(id, { dates: new Set(), sites: new Set() })
      const entry = incoming.get(id)!
      entry.sites.add(site)
      const date = typeof r.at === 'number' && r.at > 0 ? localDate(new Date(r.at * 1000)) : r.date
      if (validDate(date) && date <= today) entry.dates.add(date)
    }
    if (site === 'lc' && reply.stats) {
      const profile = { ...reply.stats, asOf: today }
      if (validProfile(profile)) sync.profile = profile
    }
    if (matches.size && !reply.limited) sync[site] = today
    labels.push(title + ' · ' + matches.size + ' matched' + (reply.limited ? ' (partial)' : ''))
  }

  for (const [problem, { dates, sites }] of incoming) {
    const previous = attempts.filter((a) => a.problem === problem && a.result !== 'unfinished')
    const known = new Set(previous.map((a) => a.date))
    const unknown = previous.find((a) => !a.date && a.result === 'imported')
    const source = [sites.has('lc') ? 'LeetCode' : '', sites.has('nc') ? 'NeetCode 150' : '']
      .filter(Boolean)
      .join(' and ')
    for (const date of dates.size ? [...dates].sort() : ['']) {
      if (known.has(date) || (!date && previous.length)) continue
      const id = date ? 'lc-' + problem + '-' + date : 'nc-' + problem
      if (sync.ignored?.includes(id) || attempts.some((a) => a.id === id)) continue
      if (
        unknown &&
        date &&
        !unknown.date &&
        unknown.detectedOn &&
        date <= unknown.detectedOn &&
        !known.has(date)
      ) {
        const index = attempts.indexOf(unknown)
        if (index !== -1) {
          attempts[index] = { ...unknown, date }
          continue
        }
      }
      const entry: Attempt = {
        id,
        problem,
        date,
        result: 'imported',
        notes: 'Synced from ' + source + '.',
        ...(!date ? { detectedOn: today } : {}),
      }
      attempts.push(entry)
    }
  }
  return { data: { ...data, attempts, sync }, labels, added: attempts.length - data.attempts.length }
}
