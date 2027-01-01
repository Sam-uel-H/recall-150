import { validSync, type Sync } from './sync.ts'
import { problems, topics } from './problems.ts'

export const outcomes = {
  solution: ['Solution Required', 'I needed the full solution to implement it.', 1, '#fa7979'],
  hints: ['Solved With Hints', 'I used a hint to finish the problem.', 2, '#ffac63'],
  difficult: ['Independent With Difficulty', 'I solved it on my own but struggled.', 4, '#ead16a'],
  comfortable: [
    'Independent and Comfortable',
    'I solved it on my own and can explain it.',
    7,
    '#75e1ac',
  ],
  imported: ['Solved · Unrated', 'Imported solve. Review to rate your recall.', 1, '#95bdfa'],
  unfinished: ['Unfinished', 'No working solution yet. Retry tomorrow.', 1, '#a4aab6'],
} as const
export type Result = keyof typeof outcomes
export type Attempt = {
  id: string
  problem: number
  date: string
  result: Result
  minutes?: number
  notes: string
  detectedOn?: string
}
export type Settings = {
  dailyNew: number
  dailyReviews: number
  goal: number
  deadline: string
  hideHard: boolean
  topic: string
}
export type Data = {
  version: 1
  settings: Settings
  attempts: Attempt[]
  reviewHolds?: Record<number, string>
  snapshot?: boolean
  sync?: Sync
}
export function clean(): Data {
  return {
    version: 1,
    attempts: [],
    settings: {
      dailyNew: 2,
      dailyReviews: 3,
      goal: 50,
      deadline: '',
      hideHard: true,
      topic: topics[0],
    },
  }
}
export const storageKey = 'recall.nc150.v1'
export function localDate(d = new Date()) {
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-')
}
// Only local calendar labels enter the model. UTC arithmetic avoids DST shifts.
const day = 86400000
const timestamp = (s: string) => Date.parse(s + 'T00:00:00Z')
export const shift = (s: string, n: number) =>
  new Date(timestamp(s) + n * day).toISOString().slice(0, 10)
export const days = (later: string, earlier: string) => (timestamp(later) - timestamp(earlier)) / day
export const monday = (s: string) => shift(s, -((new Date(timestamp(s)).getUTCDay() + 6) % 7))
export const dateLabel = (s: string, full = false) =>
  !s
    ? 'Date unknown'
    : new Date(timestamp(s)).toLocaleDateString('en-US', {
        timeZone: 'UTC',
        month: full ? 'long' : 'short',
        day: 'numeric',
        ...(full
          ? { weekday: 'long', year: 'numeric' }
          : s.slice(0, 4) !== localDate().slice(0, 4)
            ? { year: 'numeric' }
            : {}),
      })
export const independent = (a: Attempt) => a.result === 'comfortable' || a.result === 'difficult'

export function schedule(history: Attempt[]) {
  let run = 0,
    longGap = false,
    previous = ''
  for (const a of history) {
    if (a.result !== 'comfortable') {
      run = 0
      longGap = false
    } else if (!run || a.date !== previous) {
      if (run && days(a.date, previous) >= 14) longGap = true
      run++
    }
    previous = a.date
  }
  const last = history.at(-1)
  const interval = run ? [7, 14, 30, 60][Math.min(3, run - 1)] : last ? outcomes[last.result][2] : 0
  return {
    mastered: run >= 3 && longGap,
    due: last ? (last.date ? shift(last.date, interval) : (last.detectedOn ?? localDate())) : '',
    last,
    interval,
  }
}
// Scheduling overrides are independent of practice history.
export function setReviewHold(data: Data, problems: number[], until?: string): Data {
  const { reviewHolds, ...rest } = data
  const holds = { ...reviewHolds }
  for (const id of problems) {
    if (until) holds[id] = until
    else delete holds[id]
  }
  return Object.keys(holds).length ? { ...rest, reviewHolds: holds } : rest
}

export function analyze(data: Data, today: string) {
  const { settings: s, attempts } = data
  const groups = new Map<number, Attempt[]>()
  const active = new Set<string>()
  for (const a of attempts) {
    if (!groups.has(a.problem)) groups.set(a.problem, [])
    groups.get(a.problem)!.push(a)
    if (a.date) active.add(a.date)
  }
  // Stable date sort preserves entry order when a day has multiple attempts.
  const items = problems.map((p) => {
    const history = (groups.get(p.id) ?? []).sort((a, b) => a.date.localeCompare(b.date))
    const completed = history.some((a) => a.result !== 'unfinished')
    const completedOn = history.find((a) => a.result !== 'unfinished')?.date || undefined
    const state = schedule(history)
    const hold = data.reviewHolds?.[p.id]
    const paused = hold === 'paused'
    const held = paused || (!!hold && hold > today)
    const due = paused ? '' : hold && hold > state.due ? hold : state.due
    const solo = history.some(independent)
    const status = state.mastered
      ? 'Mastered'
      : !state.last
        ? 'Unattempted'
        : state.last.result === 'imported'
          ? 'Unrated'
          : state.last.result === 'unfinished'
            ? 'Unfinished'
            : independent(state.last)
              ? 'Independent'
              : 'Assisted'
    return {
      ...p,
      ...state,
      history,
      completed,
      completedOn,
      solo,
      status,
      due,
      held,
      paused,
      ready: !!due && due <= today,
    }
  })
  const completed = items.filter((i) => i.completed)
  const newToday = completed.filter((i) => i.completedOn === today).length
  const thisWeek = completed.filter((i) => i.completedOn && i.completedOn >= monday(today)).length
  const reviews = items.flatMap((i) => i.history.filter((a) => a.date > i.history[0].date))
  const reviewed = new Set(reviews.filter((a) => a.date === today).map((a) => a.problem)).size
  const priority = Object.keys(outcomes)
  const due = items
    .filter((i) => i.ready)
    .sort(
      (a, b) =>
        a.due.localeCompare(b.due) ||
        priority.indexOf(a.last!.result) - priority.indexOf(b.last!.result),
    )
  const available = items.filter((i) => !i.completed && (!s.hideHard || i.difficulty !== 'Hard'))
  const idx = topics.indexOf(s.topic)
  const topic =
    [...topics.slice(idx), ...topics.slice(0, idx)].find((t) => available.some((i) => i.topic === t)) ??
    s.topic
  const fresh = available
    .filter((i) => i.topic === topic && !i.last)
    .slice(0, Math.max(0, s.dailyNew - newToday))
  const cap = Math.max(0, s.dailyReviews - reviewed)
  let streak = 0
  for (let d = active.has(today) ? today : shift(today, -1); active.has(d); d = shift(d, -1)) streak++
  return {
    today,
    ...(data.sync === undefined ? {} : { sync: data.sync }),
    ...(data.snapshot === undefined ? {} : { snapshot: data.snapshot }),
    unrated: completed.filter(
      (i) => !i.solo && !i.history.some((a) => a.result === 'solution' || a.result === 'hints'),
    ).length,
    items,
    completed,
    newToday,
    thisWeek,
    reviews,
    reviewed,
    due,
    held: items.filter((i) => i.held),
    topic,
    fresh,
    cap,
    streak,
    solo: items.filter((i) => i.solo).length,
    mastered: items.filter((i) => i.mastered).length,
  }
}
export type Stats = ReturnType<typeof analyze>
export type Item = Stats['items'][number]

export function pace(s: Settings, count: number, today: string) {
  const left = s.goal - count
  if (left <= 0) return 'Goal reached'
  if (!s.deadline) return ''
  const remaining = days(s.deadline, today) + 1
  if (remaining <= 0) return 'Deadline passed · ' + left + ' left'
  return Math.ceil(left / remaining) + ' new per day by ' + dateLabel(s.deadline)
}

export function put(data: Data, a: Attempt): Data {
  const exists = data.attempts.some((b) => b.id === a.id)
  return {
    ...(exists ? data : setReviewHold(data, [a.problem])),
    attempts: exists ? data.attempts.map((b) => (b.id === a.id ? a : b)) : [...data.attempts, a],
  }
}
export function remove(data: Data, id: string): Data {
  const a = data.attempts.find((v) => v.id === id)
  const ignored = new Set(data.sync?.ignored)
  if (a && /^(lc|nc)-/.test(id)) {
    ignored.add(id)
    ignored.add('nc-' + a.problem)
    if (a.date) ignored.add('lc-' + a.problem + '-' + a.date)
  }
  const attempts = data.attempts.filter((a) => a.id !== id)
  return {
    ...(a && !attempts.some((b) => b.problem === a.problem) ? setReviewHold(data, [a.problem]) : data),
    attempts,
    ...(ignored.size ? { sync: { ...data.sync, ignored: [...ignored] } } : {}),
  }
}

export const validDate = (s: unknown): s is string =>
  typeof s === 'string' &&
  /^\d{4}-\d{2}-\d{2}$/.test(s) &&
  s >= '1900-01-01' &&
  s <= '9999-12-31' &&
  Number.isFinite(timestamp(s)) &&
  shift(s, 0) === s
const integer = (n: number, max = 150) => Number.isInteger(n) && n > 0 && n <= max
const ids = new Set(problems.map((p) => p.id))
export function parseData(raw: string, today: string): Data {
  let data: Data
  try {
    data = JSON.parse(raw)
  } catch {
    throw new Error('This file is not valid JSON.')
  }
  const s = data?.settings
  if (
    data?.version !== 1 ||
    (data.sync !== undefined && !validSync(data.sync)) ||
    (data.snapshot !== undefined && typeof data.snapshot !== 'boolean') ||
    !Array.isArray(data.attempts) ||
    !s ||
    !integer(s.dailyNew) ||
    !integer(s.dailyReviews) ||
    !integer(s.goal) ||
    typeof s.hideHard !== 'boolean' ||
    !topics.includes(s.topic) ||
    (s.deadline !== '' && !validDate(s.deadline))
  )
    throw new Error('Expected a Recall backup with valid settings.')
  const seen = new Set<string>()
  const attempts = data.attempts.map((a, i) => {
    if (
      !a ||
      typeof a.id !== 'string' ||
      !a.id.trim() ||
      a.id.length > 100 ||
      seen.has(a.id) ||
      !ids.has(a.problem) ||
      typeof a.result !== 'string' ||
      !Object.hasOwn(outcomes, a.result) ||
      (!validDate(a.date) && !(a.result === 'imported' && a.date === '')) ||
      a.date > today ||
      (a.detectedOn !== undefined && !validDate(a.detectedOn)) ||
      typeof a.notes !== 'string' ||
      a.notes.length > 1000 ||
      (a.minutes !== undefined && !integer(a.minutes, 1440))
    )
      throw new Error('Invalid or duplicate attempt at row ' + (i + 1) + '.')
    seen.add(a.id)
    const { id, problem, result, date, notes, minutes } = a
    return {
      id,
      problem,
      result,
      date,
      notes,
      minutes,
      ...(a.detectedOn ? { detectedOn: a.detectedOn } : {}),
    }
  })
  const holds = data.reviewHolds
  if (holds !== undefined) {
    const attempted = new Set(attempts.map((a) => String(a.problem)))
    if (
      !holds || typeof holds !== 'object' || Array.isArray(holds) ||
      Object.entries(holds).some(([key, value]) =>
        !attempted.has(key) || (value !== 'paused' && !validDate(value)),
      )
    ) throw new Error('Invalid paused or snoozed review.')
  }
  const { dailyNew, dailyReviews, goal, deadline, hideHard, topic } = s
  return {
    version: 1,
    settings: { dailyNew, dailyReviews, goal, deadline, hideHard, topic },
    ...(holds ? { reviewHolds: holds } : {}),
    attempts,
    ...(data.sync === undefined ? {} : { sync: data.sync }),
    ...(data.snapshot === undefined ? {} : { snapshot: data.snapshot }),
  }
}
export function backup(data: Data) {
  return JSON.stringify(data, null, 2)
}
