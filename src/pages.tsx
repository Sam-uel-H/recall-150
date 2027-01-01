import { useState, useEffect } from 'react'
import {
  AlarmClock,
  ArrowRight,
  ArrowUpRight,
  CalendarCheck,
  Check,
  ChevronDown,
  CircleCheck,
  CircleDashed,
  Clock3,
  CodeXml,
  Flame,
  Layers,
  RotateCcw,
  Search,
  Target,
  Trophy,
} from 'lucide-react'
import { Actions, Difficulty, History, Topic } from './components'

import { topics } from './problems'
import {
  dateLabel,
  days,
  independent,
  monday,
  outcomes,
  pace,
  shift,
  type Attempt,
  type Item,
  type Settings,
  type Stats,
} from './model'

type Props = { stats: Stats; prefs: Settings; onLog: (item: Item, a?: Attempt) => void }
type GoalProps = Pick<Props, 'prefs' | 'stats'> & { openSettings: () => void }

function Meter({ value, total }: { value: number; total: number }) {
  return (
    <div className="meter">
      <div style={{ width: Math.min(100, (value / total) * 100) + '%' }} />
    </div>
  )
}
function Goal({ prefs, stats, openSettings }: GoalProps) {
  const count = stats.completed.length
  const hint = pace(prefs, count, stats.today)
  return (
    <button className="goal" onClick={openSettings} title="Edit completion goal">
      <span className="flex items-center gap-2">
        <Target />
        Completion goal{' '}
        <b className="ml-auto">
          {count} <span>/ {prefs.goal}</span>
        </b>
      </span>
      <Meter value={count} total={prefs.goal} />
      {hint && <small>{hint}</small>}
    </button>
  )
}
function TitleLink({ item }: { item: Item }) {
  return (
    <a
      className="title-link"
      href={item.leetcode}
      target="_blank"
      rel="noreferrer"
      title="Open on LeetCode"
    >
      <span>#{item.id}</span> {item.name} <ArrowUpRight />
    </a>
  )
}

function Row({ item, onLog, today, defer }: {
  item: Item
  onLog: Props['onLog']
  today: string
  defer?: () => void
}) {
  const a = item.last
  const overdue = a ? days(today, item.due) : 0
  return (
    <div className="task">
      {!a && <CircleDashed className="dashed" />}
      <div className="grow min-w-0">
        <div className="task-title">
          <TitleLink item={item} />
          <Difficulty item={item} />
        </div>
        {a && (
          <div className="details">
            <span>{item.topic}</span>
            <span style={{ color: outcomes[a.result][3] }}>{outcomes[a.result][0]}</span>
            <span>{a.date ? 'Last tried ' + dateLabel(a.date) : 'Date unknown'}</span>
          </div>
        )}
      </div>
      {a && (
        <span className={'due ' + (today > item.due ? 'late' : '')}>
          {overdue > 0 ? overdue + (overdue === 1 ? ' day' : ' days') + ' overdue' : 'Due today'}
        </span>
      )}
      <Actions item={item} onLog={onLog} defer={defer} />
    </div>
  )
}

export function Today({
  stats,
  prefs,
  onLog,
  changeTopic,
  defer,
  resume,
  openSettings,
  browse,
}: Props & GoalProps & {
  changeTopic: (topic: string) => void
  browse: () => void
  defer: (items: Item[]) => void
  resume: (item: Item) => void
}) {
  const [expanded, toggle] = useState(false)
  const [showHeld, toggleHeld] = useState(false)
  const { completed, solo, due, thisWeek, streak, cap, reviewed, newToday, fresh, today } = stats
  const metrics = [
    ['Completed', CircleCheck, completed.length, '/ 150', 'mint'],
    ['Independent', CodeXml, solo, '', 'blue'],
    ['Due now', Clock3, due.length, '', 'gold'],
    ['New this week', CalendarCheck, thisWeek, '', 'purple'],
    ['Practice streak', Flame, streak, streak === 1 ? 'day' : 'days', 'orange'],
  ] as const
  const firstVisit = !stats.items.some((item) => item.last)
  const later = due.slice(cap)
  const old = due.filter((i) => days(today, i.due) >= 30)
  const next = stats.items
    .map((i) => i.due)
    .filter((d) => d > today)
    .sort()[0]
  const row = (item: Item) => (
    <Row key={item.id} item={item} onLog={onLog} today={today}
      defer={item.ready ? () => defer([item]) : undefined} />
  )
  return (
    <>
      <div className="heading">
        <div>
          <h1>Today</h1>
          <p>{dateLabel(today, true)}</p>
        </div>
        <Goal {...{ stats, prefs, openSettings }} />
      </div>
      <div className="panel metrics">
        {metrics.map(([label, Icon, n, suffix, color]) => (
          <div key={label}>
            <div className="metric-label">
              <Icon className={color} />
              {label}
            </div>
            <div className="number">
              {n} <span>{suffix}</span>
            </div>
          </div>
        ))}
      </div>
      <section>
        <div className="section-title review-heading">
          <RotateCcw />
          <h2>Today’s reviews</h2>
          <span className="fraction" title="Reviews completed today">
            {reviewed} / {prefs.dailyReviews}
          </span>
          {old.length > 0 && (
            <button className="old-reviews" onClick={() => defer(old)}>
              <AlarmClock /> Manage older reviews · {old.length} overdue by 30+ days
            </button>
          )}
        </div>
        <div className="panel">
          {!due.length ? (
            <div className="caught">
              <div className="tick">
                <Check />
              </div>
              <div>
                <h3>
                  {firstVisit ? 'Start with a new problem'
                    : stats.held.length ? 'No reviews due now' : 'You’re all caught up'}
                </h3>
                <p>
                  {next
                    ? 'Your next review is scheduled for ' + dateLabel(next) + '.'
                    : stats.held.length
                      ? 'Resume a paused review below whenever you’re ready.'
                      : 'Choose Log attempt below to schedule your first review.'}
                </p>
                {firstVisit && (
                  <a href="?demo" className="link inline-flex items-center gap-1 mt-2 text-sm">
                    Try the demo with sample data <ArrowRight />
                  </a>
                )}
              </div>
            </div>
          ) : (
            <>
              {!cap && <p className="p-5">Daily review goal reached. You can keep going below.</p>}
              {due.slice(0, cap).map(row)}
              {!!later.length && (
                <>
                  <button className="backlog" aria-expanded={expanded} onClick={() => toggle(!expanded)}>
                    <ChevronDown />
                    {expanded ? 'Hide' : 'Show'} backlog ({later.length})
                    <span>{later.filter((i) => i.due < today).length} overdue</span>
                  </button>
                  {expanded && later.map(row)}
                </>
              )}
            </>
          )}
          {stats.held.length > 0 && (
            <>
              <button className="backlog held-toggle" aria-expanded={showHeld}
                onClick={() => toggleHeld(!showHeld)}>
                <ChevronDown /> Set aside ({stats.held.length})
                <span>Paused &amp; snoozed</span>
              </button>
              {showHeld && stats.held.map((item) => (
                <div className="held-row" key={item.id}>
                  <div>
                    <TitleLink item={item} />
                    <p className="dim text-xs mt-1">
                      {item.paused ? 'Paused' : 'Snoozed until ' + dateLabel(item.due)}
                    </p>
                  </div>
                  <button className="btn" aria-label={'Resume ' + item.name}
                    onClick={() => resume(item)}>Resume</button>
                </div>
              ))}
            </>
          )}
        </div>
      </section>
      <section>
        <div className="section-title new">
          <Layers />
          <h2>New problems</h2>
          <span className="fraction">
            {newToday} / {prefs.dailyNew}
          </span>
          <Topic value={stats.topic} change={changeTopic} />
        </div>
        <div className="panel">
          {fresh.length ? (
            fresh.map(row)
          ) : (
            <div className="p-6">
              <h3>
                {newToday >= prefs.dailyNew
                  ? 'Daily goal reached'
                  : stats.items.some(
                        (i) =>
                          i.topic === stats.topic &&
                          !i.completed &&
                          i.last &&
                          (!prefs.hideHard || i.difficulty !== 'Hard'),
                      )
                    ? 'Unfinished problems are in your review schedule'
                    : 'All eligible problems complete'}
              </h3>
              <p className="dim mt-1">
                {newToday >= prefs.dailyNew
                  ? 'Come back tomorrow or pick another problem from the library.'
                  : 'You can change topics or browse the full list.'}
              </p>
            </div>
          )}
        </div>
        <button className="browse" onClick={browse}>
          Browse all problems <ArrowRight />
        </button>
      </section>
    </>
  )
}

export function Library({ stats, prefs, onLog, onDelete }: Props & { onDelete: (id: string) => void }) {
  const [search, find] = useState('')
  const [topic, select] = useState('')
  const [diff, difficulty] = useState(prefs.hideHard ? 'Easy & Medium' : 'All difficulties')
  useEffect(() => difficulty(prefs.hideHard ? 'Easy & Medium' : 'All difficulties'), [prefs.hideHard])
  const [status, filter] = useState('All statuses')
  const [open, setOpen] = useState([stats.topic])
  const [row, expand] = useState<number>()
  const query = search.toLowerCase().trim().replace(/^#/, '')
  function matchesStatus(item: Item) {
    switch (status) {
      case 'All statuses': return true
      case 'Review due': return item.ready
      case 'Set aside': return item.held
      case 'Needs practice': return item.status === 'Assisted' || item.status === 'Unfinished'
      case 'Independent': return item.mastered || item.status === 'Independent'
      default: return item.status === status
    }
  }
  const matches = stats.items.filter(
    (i) =>
      (!topic || topic === i.topic) &&
      (diff === 'All difficulties' ||
        (diff === 'Easy & Medium' ? i.difficulty !== 'Hard' : diff === i.difficulty)) &&
      matchesStatus(i) &&
      (i.name.toLowerCase().includes(query) || String(i.id).includes(query)),
  )
  const sections = topics.filter((t) => matches.some((i) => i.topic === t))
  const allOpen = sections.every((t) => open.includes(t))
  return (
    <>
      <div className="heading">
        <div>
          <h1>NeetCode 150</h1>
          <p>{stats.completed.length} of 150 completed · {matches.length} shown</p>
        </div>
        <button className="link" onClick={() => setOpen(allOpen ? [] : sections)}>
          {allOpen ? 'Collapse' : 'Expand'} all
        </button>
      </div>
      <div className="filters">
        <div className="search">
          <Search />
          <input
            type="search"
            aria-label="Search problems"
            placeholder="Search by name or number"
            value={search}
            onChange={(e) => {
              find(e.target.value)
              setOpen(e.target.value ? topics : [stats.topic])
            }}
          />
        </div>
        <Topic
          value={topic}
          change={(t) => {
            select(t)
            setOpen(t ? [t] : topics)
          }}
          all
        />
        <div className="select-wrap">
          <select
            value={diff}
            aria-label="Difficulty"
            onChange={(e) => {
              difficulty(e.target.value)
              setOpen(topics)
            }}
          >
            {['All difficulties', 'Easy & Medium', 'Easy', 'Medium', 'Hard'].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
          <ChevronDown />
        </div>
        <div className="select-wrap">
          <select
            aria-label="Status"
            value={status}
            onChange={(e) => {
              filter(e.target.value)
              if (e.target.value === 'Set aside') difficulty('All difficulties')
              setOpen(topics)
            }}
          >
            {[
              'All statuses',
              'Unattempted',
              'Unfinished',
              'Assisted',
              'Unrated',
              'Independent',
              'Needs practice',
              'Review due',
              'Set aside',
              'Mastered',
            ].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
          <ChevronDown />
        </div>
      </div>
      {!matches.length && (
        <div className="panel p-6">
          No matching problems.{' '}
          <button className="link" onClick={() => {
            find('')
            select('')
            difficulty('All difficulties')
            filter('All statuses')
            setOpen([stats.topic])
          }}>Clear filters</button>
        </div>
      )}
      {sections.map((t) => {
        const items = stats.items.filter((i) => i.topic === t)
        const n = items.filter((i) => i.completed).length
        return (
          <div className="panel group-panel" key={t}>
            <button
              className="group-head"
              aria-expanded={open.includes(t)}
              onClick={() => setOpen(open.includes(t) ? open.filter((v) => v !== t) : [...open, t])}
            >
              <ChevronDown />
              {t}
              <span>
                {n} / {items.length}
              </span>
              <Meter value={n} total={items.length} />
            </button>
            {open.includes(t) && (
              <>
                <div className="lib-row columns">
                  <span>Problem</span>
                  <span>Difficulty</span>
                  <span>Status</span>
                  <span>Attempts</span>
                  <span>Last tried</span>
                  <span>Next review</span>
                </div>
                {matches
                  .filter((i) => i.topic === t)
                  .map((i) => (
                    <div className="entry" key={i.id}>
                      <div className="lib-row">
                        <div className="lib-title">
                          <button
                            aria-label={'History for ' + i.name}
                            title="Notes & history"
                            className="icon"
                            aria-expanded={row === i.id}
                            onClick={() => expand(row === i.id ? undefined : i.id)}
                          >
                            <ChevronDown />
                          </button>
                          <TitleLink item={i} />
                        </div>
                        <Difficulty item={i} />
                        <span className={'status ' + i.status}>{i.status}</span>
                        <span className="sub">
                          <small>Attempts </small>
                          {i.history.length}
                        </span>
                        <span className="sub">
                          <small>Last </small>
                          {i.last ? dateLabel(i.last.date) : '—'}
                        </span>
                        <span className={'sub ' + (i.ready ? 'late' : '')}>
                          <small>Review </small>
                          {i.paused ? 'Paused' : i.due ? dateLabel(i.due) : '—'}
                        </span>
                        <Actions item={i} onLog={onLog} compact />
                      </div>
                      {row === i.id && <History item={i} onDelete={onDelete} onLog={onLog} />}
                    </div>
                  ))}
              </>
            )}
          </div>
        )
      })}
    </>
  )
}

function Track({ name, items }: { name: string; items: Item[] }) {
  const count = items.filter((i) => i.completed).length
  return (
    <div className="track">
      <span>{name}</span>
      <Meter value={count} total={items.length} />
      <span>
        {count} / {items.length}
      </span>
    </div>
  )
}

export function Progress({ stats, prefs, openSettings }: GoalProps) {
  const { items, completed, reviews, mastered, solo } = stats
  const profile = stats.sync?.profile
  const first = items
    .flatMap((i) => (i.last ? [i.history[0]] : []))
    .filter((a) => a.result !== 'imported')
  const rate = (a: Attempt[]) =>
    a.length ? Math.round((100 * a.filter(independent).length) / a.length) + '%' : '—'
  const [offset, set] = useState(0)
  const earliest = completed.flatMap((i) => (i.completedOn ? [i.completedOn] : [])).sort()[0]
  const weeks = Array.from({ length: 8 }, (_, i) => shift(monday(stats.today), 7 * (i - 7 - offset)))
  const counts = weeks.map(
    (w) =>
      completed.filter((i) => i.completedOn && i.completedOn >= w && i.completedOn < shift(w, 7)).length,
  )
  const top = Math.max(1, ...counts)
  return (
    <>
      <div className="heading">
        <div>
          <h1>Progress</h1>
          <p>
            {solo} independent · {completed.length - solo - stats.unrated} assisted only
            {stats.unrated > 0 && ' · ' + stats.unrated + ' unrated'}
          </p>
        </div>
        <Goal {...{ stats, prefs, openSettings }} />
      </div>
      <div className="grid sm:grid-cols-2 gap-4">
        <div className="panel pad">
          <h2>Completion</h2>
          <Track name="Overall" items={items} />
          <Track name="Easy & Medium" items={items.filter((i) => i.difficulty !== 'Hard')} />
          {['Easy', 'Medium', 'Hard'].map((d) => (
            <Track key={d} name={d} items={items.filter((i) => i.difficulty === d)} />
          ))}
        </div>
        <div className="panel pad">
          <h2>Performance</h2>
          <div className="measure">
            <CodeXml />
            Independent on first attempt<b>{rate(first)}</b>
          </div>
          <div className="measure">
            <RotateCcw />
            Review success<b>{rate(reviews.filter((a) => a.result !== 'imported'))}</b>
          </div>
          <div className="measure">
            <Trophy />
            Mastered<b>{mastered}</b>
          </div>
          <p className="dim text-xs mt-4">
            A successful review is an independent solve on a later date. Unrated solves are excluded from
            both rates.
          </p>
        </div>
      </div>
      {profile && (
        <section className="panel pad mt-4 snapshot">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h2>LeetCode skills</h2>
            <span className="dim text-xs">As of {dateLabel(profile.asOf)}</span>
          </div>
          <p className="mt-3">
            {profile.languages.map(([lang, n]) => lang + ' (' + n + ')').join(' · ')} ·{' '}
            {profile.levels[0]} Easy · {profile.levels[1]} Medium · {profile.levels[2]} Hard ·{' '}
            {profile.submissions} submissions
          </p>
          <div className="flex flex-wrap gap-2 my-4">
            {profile.skills
              .slice()
              .sort((a, b) => b[1] - a[1])
              .map(([name, n]) => (
                <span className="skill-tag" key={name}>
                  {name} <b>{n}</b>
                </span>
              ))}
          </div>
          <p className="dim text-sm">
            Counts show solved problems with each tag. A problem can have several tags.
          </p>
        </section>
      )}
      <div className="panel pad mt-4">
        <div className="flex items-center justify-between gap-2">
          <h2>New completions per week</h2>
          <div className="flex gap-2">
            <button
              className="icon"
              aria-label="Earlier weeks"
              disabled={!earliest || weeks[0] <= earliest}
              onClick={() => set(offset + 8)}
            >
              <ArrowRight className="rotate-180" />
            </button>
            <button
              className="icon"
              disabled={!offset}
              aria-label="Later weeks"
              onClick={() => set(offset - 8)}
            >
              <ArrowRight />
            </button>
          </div>
        </div>
        <div className="chart">
          {weeks.map((w, i) => (
            <div key={w}>
              <b>{counts[i]}</b>
              <i style={{ height: 3 + (counts[i] * 72) / top }} />
              <span title={dateLabel(w, true)}>{dateLabel(w).split(',')[0]}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="panel pad mt-4">
        <h2>By topic</h2>
        <div className="topics">
          {topics.map((t) => (
            <Track key={t} name={t} items={items.filter((i) => i.topic === t)} />
          ))}
        </div>
      </div>
    </>
  )
}
