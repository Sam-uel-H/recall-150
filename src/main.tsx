import { useState, useEffect, useMemo, useRef, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import {
  CalendarDays,
  AlarmClock,
  PauseCircle,
  LibraryBig,
  ChartNoAxesColumn,
  Settings as Gear,
  Check,
  X,
  Trash2,
  Download,
  Upload,
  CirclePause,
  RefreshCw,
} from 'lucide-react'
import '@fontsource-variable/inter/index.css'
import './style.css'
import {
  clean,
  parseData,
  backup,
  storageKey,
  analyze,
  put,
  remove,
  localDate,
  dateLabel,
  outcomes,
  schedule,
  setReviewHold,
  shift,
  type Attempt,
  type Item,
  type Result,
  type Data,
  type Settings,
} from './model'
import { mergeProgress } from './sync'
import { demoData } from './demo'
import { Difficulty, Topic } from './components'
import { Today, Library, Progress } from './pages'

const nav = [
  ['Today', CalendarDays],
  ['NeetCode 150', LibraryBig],
  ['Progress', ChartNoAxesColumn],
] as const
// The Pages bundle is always a demo, regardless of URL or browser state.
const hosted = import.meta.env.MODE === 'pages'
const demo = hosted || new URLSearchParams(location.search).has('demo')

function load() {
  if (demo) return { data: demoData(localDate()), raw: null }
  try {
    const raw = localStorage.getItem(storageKey)
    const data = raw === null ? clean() : parseData(raw, localDate())
    return { data, raw }
  } catch {
    return null
  }
}

function App() {
  const [page, setPage] = useState(0)
  const [stored, setStored] = useState(load)
  const [today, setToday] = useState(localDate)
  const [log, setLog] = useState<{ item: Item; edit?: Attempt }>()
  const [later, setLater] = useState<Item[]>()
  const [settings, setSettings] = useState(false)
  const [msg, notify] = useState('')
  const [undo, setUndo] = useState<{ after: Data; before: Data['reviewHolds'] }>()
  const [error, setError] = useState('')
  const [showSync, setShowSync] = useState(false)
  const [syncStatus, setSyncStatus] = useState('Checking sync')
  const [details, setDetails] = useState<string[]>([])
  const [run, rerun] = useState(0)
  const disabled = stored?.data.sync?.disabled === true
  const ready = !!stored
  useEffect(() => {
    if (demo) return
    if (!ready || disabled) {
      setSyncStatus('Sync off')
      setDetails([])
      return
    }
    let finished = false
    let connected = false
    setDetails([])
    setSyncStatus('Checking sync')
    const request = () => {
      if (!connected && !finished) window.dispatchEvent(new Event('recall:request'))
    }
    const onConnect = () => {
      connected = true
      setSyncStatus('Syncing…')
    }
    const onResult = (e: Event) => {
      if (finished || !connected) return
      finished = true
      try {
        const payload = JSON.parse((e as CustomEvent).detail)
        const current = load()
        if (!current || current.data.sync?.disabled) return
        const { data, labels, added } = mergeProgress(current.data, payload, localDate())
        const raw = backup(parseData(backup(data), localDate()))
        if (localStorage.getItem(storageKey) !== current.raw) throw new Error()
        if (raw !== current.raw) {
          localStorage.setItem(storageKey, raw)
          setStored({ data, raw })
        }
        setDetails([...labels, added + ' new practice ' + (added === 1 ? 'entry' : 'entries')])
        setSyncStatus(
          labels.every((l) => /· [1-9].*matched$/.test(l))
            ? 'Synced'
            : labels.some((l) => l.includes('matched'))
              ? 'Partial sync'
              : 'Check sync',
        )
        if (added) notify('Imported ' + added + ' practice ' + (added === 1 ? 'entry' : 'entries'))
      } catch {
        setSyncStatus('Check sync')
        setDetails(['Could not save the results. Your previous progress is still available.'])
      }
    }
    window.addEventListener('recall:connected', onConnect)
    window.addEventListener('recall:result', onResult)
    request()
    const retry = window.setTimeout(request, 450)
    const check = window.setTimeout(() => {
      if (!connected) {
        finished = true
        setSyncStatus('Connect sync')
      }
    }, 2000)
    const timeout = window.setTimeout(() => {
      if (!finished) {
        finished = true
        setSyncStatus('Check sync')
        setDetails(['Sync timed out. Check your connection and retry.'])
      }
    }, 48000)
    return () => {
      window.removeEventListener('recall:connected', onConnect)
      window.removeEventListener('recall:result', onResult)
      clearTimeout(retry)
      clearTimeout(check)
      clearTimeout(timeout)
    }
  }, [disabled, run, ready])
  useEffect(() => {
    const refresh = () => setToday(localDate())
    const sync = (e: StorageEvent) => {
      if (e.key === storageKey || !e.key) {
        setStored(load())
        setLog(undefined)
        setLater(undefined)
        setSettings(false)
        notify('Updated from another tab')
      }
    }
    const timer = setInterval(refresh, 15000)
    window.addEventListener('focus', refresh)
    if (!demo) window.addEventListener('storage', sync)
    return () => {
      clearInterval(timer)
      window.removeEventListener('focus', refresh)
      if (!demo) window.removeEventListener('storage', sync)
    }
  }, [])
  useEffect(() => {
    if (msg) {
      const id = setTimeout(() => {
        notify('')
        setUndo(undefined)
      }, undo ? 8000 : 3200)
      return () => clearTimeout(id)
    }
  }, [msg, undo])
  const stats = useMemo(() => stored && analyze(stored.data, today), [stored, today])
  if (!stored || !stats)
    return (
      <main>
        <h1>Local data unavailable</h1>
        <p>
          Check that browser storage is enabled and that your system date is correct. Your saved data has
          not been overwritten.
        </p>
        <button className="btn" onClick={() => location.reload()}>
          Retry
        </button>
      </main>
    )
  const data = stored.data
  const prefs = { ...data.settings, topic: stats.topic }
  function save(next: Data, message: string, undoable = false) {
    try {
      let raw: string | null = null
      if (!demo) {
        if (localStorage.getItem(storageKey) !== stored!.raw) {
          setError('Your data changed in another tab. Reload before saving.')
          return
        }
        raw = backup(next)
        localStorage.setItem(storageKey, raw)
      }
      setStored({ data: next, raw })
      setUndo(undoable ? { after: next, before: data.reviewHolds } : undefined)
      setError('')
      notify(message)
      setLog(undefined)
      setLater(undefined)
      setShowSync(false)
      setSettings(false)
    } catch {
      setError('Could not save. Check your browser’s storage permissions and free space.')
    }
  }
  const shared = { stats, prefs, onLog: (item: Item, edit?: Attempt) => setLog({ item, edit }) }
  const close = () => {
    setShowSync(false)
    setSettings(false)
    setLog(undefined)
    setLater(undefined)
    setError('')
  }
  return (
    <>
      <header>
        <div className="wrap topbar">
          <button className="brand" onClick={() => setPage(0)}>
            <img src={import.meta.env.BASE_URL + 'mark.svg'} alt="" />
            Recall
          </button>
          <nav>
            {nav.map(([name, Icon], i) => (
              <button
                key={name}
                aria-current={page === i ? 'page' : undefined}
                onClick={() => setPage(i)}
              >
                <Icon />
                {name}
              </button>
            ))}
          </nav>
          {demo ? (
            <div className="demo-mode">
              <span>Demo</span>
              <small>Sample data · Resets on refresh</small>
              {hosted ? (
                <a className="link" href="https://github.com/Sam-uel-H/recall-150" target="_blank" rel="noreferrer">
                  GitHub ↗
                </a>
              ) : (
                <a href="./" className="link">Exit demo</a>
              )}
            </div>
          ) : (
            <button
              className="sync-control"
              onClick={() => setShowSync(true)}
              title="Manage automatic sync"
            >
              <RefreshCw className={syncStatus === 'Syncing…' ? 'animate-spin' : ''} />
              {syncStatus}
            </button>
          )}
          <button
            className="icon gear"
            title="Settings"
            aria-label="Settings"
            onClick={() => setSettings(true)}
          >
            <Gear />
          </button>
        </div>
      </header>
      <main className="wrap">
        {page === 0 ? (
          <Today
            {...shared}
            defer={setLater}
            resume={(item) => save(setReviewHold(data, [item.id]), 'Resumed ' + item.name, true)}
            changeTopic={(topic) => save({ ...data, settings: { ...prefs, topic } }, 'Topic updated')}
            openSettings={() => setSettings(true)}
            browse={() => setPage(1)}
          />
        ) : page === 1 ? (
          <Library {...shared} onDelete={(id) => save(remove(data, id), 'Attempt deleted')} />
        ) : (
          <Progress {...shared} openSettings={() => setSettings(true)} />
        )}
      </main>
      {!demo && showSync && (
        <Modal title="Automatic sync" close={close} error={error}>
          <div className="grid gap-3">
            <strong className="mint">{syncStatus}</strong>
            {details.map((d) => (
              <p key={d}>{d}</p>
            ))}
            {syncStatus === 'Connect sync' && (
              <p>
                In Chrome, open <b>chrome://extensions</b>. Choose Load unpacked in Developer mode,
                select Recall’s <b>extension</b> folder and reload this page.
              </p>
            )}
            <p className="dim">
              On launch, Recall Sync checks your signed-in{' '}
              <a className="link" href="https://leetcode.com/progress/" target="_blank" rel="noreferrer">
                LeetCode
              </a>{' '}
              and{' '}
              <a
                className="link"
                href="https://neetcode.io/practice/practice/neetcode150"
                target="_blank"
                rel="noreferrer"
              >
                NeetCode 150
              </a>{' '}
              pages in temporary tabs. New solves stay unrated until you rate them.
            </p>
            <p className="dim text-sm">
              Last full check · LeetCode {data.sync?.lc ? dateLabel(data.sync.lc) : '—'} · NeetCode{' '}
              {data.sync?.nc ? dateLabel(data.sync.nc) : '—'}
            </p>
            <button
              className="btn primary"
              disabled={syncStatus === 'Syncing…' || syncStatus === 'Checking sync'}
              onClick={() => {
                if (disabled)
                  save({ ...data, sync: { ...data.sync, disabled: false } }, 'Automatic sync on')
                else rerun((r) => r + 1)
              }}
            >
              {disabled ? 'Enable sync' : 'Sync now'}
            </button>
            {!disabled && (
              <button
                className="btn"
                onClick={() =>
                  save({ ...data, sync: { ...data.sync, disabled: true } }, 'Automatic sync off')
                }
              >
                Turn off automatic sync
              </button>
            )}
          </div>
        </Modal>
      )}
      {later && (
        <Modal title="Review later" close={close} error={error}>
          <ReviewLater
            items={later}
            today={today}
            apply={(ids, until) => {
              const count = ids.length === 1 ? '1 review' : ids.length + ' reviews'
              const action = until === 'paused' ? ' paused' : ' snoozed until ' + dateLabel(until)
              save(setReviewHold(data, ids, until), count + action, true)
            }}
          />
        </Modal>
      )}
      {log && (
        <Modal title={log.edit ? 'Edit attempt' : 'Log attempt'} close={close} error={error}>
          <Log
            {...log}
            defer={() => {
              setLog(undefined)
              setLater([log.item])
            }}
            today={today}
            submit={(a) => {
              const next = put(data, a)
              const state = analyze(next, today).items.find((p) => p.id === a.problem)!
              save(
                next,
                (log.edit ? 'Attempt updated' : 'Attempt logged') +
                  ' · ' +
                  (state.paused ? 'Reviews paused' : state.ready ? 'Review due' : 'Review ' + dateLabel(state.due)),
              )
            }}
          />
        </Modal>
      )}
      {settings && (
        <Modal title="Settings" close={close} error={error}>
          {demo && (
            <p className="dim mb-4">
              Sample data only. Changes disappear on refresh. Sync and backups are off.
            </p>
          )}
          <Preferences data={data} prefs={prefs} save={save} today={today} />
        </Modal>
      )}
      {!settings && !log && !later && !showSync && (error || msg) && (
        <div className="toast" role="status">
          {error ? <X /> : <Check />}
          <span>{error || msg}</span>
          {!error && undo?.after === data && (
            <button className="link font-semibold" onClick={() =>
              save({ ...data, reviewHolds: undo.before }, 'Review schedule restored')
            }>Undo</button>
          )}
          <button className="icon" aria-label="Dismiss message" onClick={() => {
            notify('')
            setError('')
            setUndo(undefined)
          }}><X /></button>
        </div>
      )}
    </>
  )
}

function Modal({
  title,
  children,
  close,
  error,
}: {
  title: string
  children: ReactNode
  close: () => void
  error: string
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current!
    d.showModal()
    return () => d.close()
  }, [])
  return (
    <dialog
      aria-label={title}
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="dialog-body">
        <div className="flex items-center justify-between mb-4">
          <h2>{title}</h2>
          <button className="icon" aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {error && <p role="alert">{error}</p>}
        {children}
      </div>
    </dialog>
  )
}

function ReviewLater({
  items,
  today,
  apply,
}: {
  items: Item[]
  today: string
  apply: (ids: number[], until: string) => void
}) {
  const [ids, select] = useState(() => items.map((i) => i.id))
  return (
    <>
      {items.length === 1 ? (
        <div className="problem-head">#{items[0].id} {items[0].name}</div>
      ) : (
        <>
          <p className="dim text-sm">30+ days overdue · {ids.length} of {items.length} selected</p>
          <div className="review-list">
            {items.map((item) => (
              <label className="check" key={item.id}>
                <input
                  type="checkbox"
                  checked={ids.includes(item.id)}
                  onChange={(e) => select(e.target.checked
                    ? [...ids, item.id]
                    : ids.filter((id) => id !== item.id))}
                />
                {item.name}
                <span className="dim ml-auto whitespace-nowrap">Due {dateLabel(item.due)}</span>
              </label>
            ))}
          </div>
        </>
      )}
      <p className="dim text-sm mb-4">
        This keeps your history and won’t count as practice. You can resume from Today → Set aside.
      </p>
      {([1, 7, 30] as const).map((n) => {
        const until = shift(today, n)
        return (
          <button key={n} className="outcome" disabled={!ids.length} onClick={() => apply(ids, until)}>
            <AlarmClock className="mint" />
            {n === 1 ? 'Tomorrow' : 'In ' + n + ' days'}
            <small>{dateLabel(until)}</small>
          </button>
        )
      })}
      <button className="outcome retry" disabled={!ids.length} onClick={() => apply(ids, 'paused')}>
        <PauseCircle className="dim" />
        <span>Pause reviews<small>Until you resume or log a new attempt</small></span>
      </button>
    </>
  )
}

function Log({
  item,
  defer,
  edit,
  today,
  submit,
}: {
  item: Item
  defer: () => void
  edit?: Attempt
  today: string
  submit: (a: Attempt) => void
}) {
  const [date, setDate] = useState(edit?.date ?? today)
  const [minutes, setMinutes] = useState(edit?.minutes?.toString() ?? '')
  const [notes, setNotes] = useState(edit?.notes ?? '')
  const [id] = useState(() => edit?.id ?? crypto.randomUUID())
  const attempt = (result: Result): Attempt => ({
    id,
    date,
    problem: item.id,
    notes,
    result,
    minutes: minutes ? Number(minutes) : undefined,
  })
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        const button = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null
        if (button) submit(attempt(button.value as Result))
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' && e.target instanceof HTMLInputElement) e.preventDefault()
      }}
    >
      <div className="problem-head">
        <span>#{item.id}</span> {item.name} <Difficulty item={item} />
      </div>
      {!edit && item.last && (
        <div className="last-attempt">
          <span>Last attempt · {dateLabel(item.last.date)}<br />
            <strong style={{ color: outcomes[item.last.result][3] }}>{outcomes[item.last.result][0]}</strong>
          </span>
          {item.ready && !notes && !minutes && date === today && (
            <button type="button" className="link" onClick={defer}>Review later</button>
          )}
          {item.held && <span>Logging resumes reviews</span>}
        </div>
      )}
      <div className="grid grid-cols-2 gap-3 mb-3">
        <label>
          Attempt date
          <input
            type="date"
            min="1900-01-01"
            max={today}
            required
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </label>
        <label>
          Minutes <small>optional</small>
          <input
            type="number"
            placeholder="e.g. 20"
            min="1"
            max="1440"
            value={minutes}
            onChange={(e) => setMinutes(e.target.value)}
          />
        </label>
      </div>
      <label>
        Notes <small>optional</small>
        <textarea
          maxLength={1000}
          placeholder="What do you want to remember?"
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </label>
      <p className="mt-4 mb-2 text-sm">
        {edit ? 'Choose an outcome to save changes' : 'Choose an outcome to log your attempt'}
      </p>
      {(Object.keys(outcomes) as Result[])
        .filter((r) => r !== 'imported' || edit?.result === 'imported')
        .map((r) => {
          const [name, desc, , color] = outcomes[r]
          const history = [...item.history.filter((a) => a.id !== id && a.date <= date), attempt(r)]
          const interval = date ? schedule(history).interval : 0
          return (
            <button
              key={r}
              type="submit"
              value={r}
              className={
                'outcome ' +
                (r === edit?.result ? 'selected ' : '') +
                (r === 'unfinished' ? 'retry' : '')
              }
            >
              {r === 'unfinished' ? <CirclePause /> : <i style={{ backgroundColor: color }} />}
              <span>
                {name}
                <small>{desc}</small>
              </span>
              <small title="Review interval">{interval ? '+' + interval + 'd' : '—'}</small>
            </button>
          )
        })}
    </form>
  )
}

function Preferences({
  data,
  prefs,
  save,
  today,
}: {
  data: Data
  prefs: Settings
  save: (d: Data, s: string) => void
  today: string
}) {
  const [s, set] = useState(prefs)
  const [warning, warn] = useState('')
  const [pending, confirm] = useState<Data | 'reset'>()
  const file = useRef<HTMLInputElement>(null)
  function download() {
    const url = URL.createObjectURL(new Blob([backup(data)], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = 'recall-' + today + '.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 10000)
  }
  async function read(f?: File) {
    if (!f) return
    warn('')
    confirm(undefined)
    try {
      const next = parseData(await f.text(), today)
      if (backup(next) === backup(parseData(backup(data), today))) warn('This backup is already loaded.')
      else confirm(next)
    } catch (e) {
      warn(e instanceof Error ? e.message : 'Unable to read this backup.')
    }
  }
  const number = (key: 'dailyNew' | 'dailyReviews' | 'goal', label: string) => (
    <label>
      {label}
      <input
        type="number"
        min="1"
        max="150"
        value={s[key] || ''}
        required
        onChange={(e) => set({ ...s, [key]: Number(e.target.value) })}
      />
    </label>
  )
  if (!demo && pending)
    return (
      <div>
        <h3>{pending === 'reset' ? 'Reset all progress?' : 'Replace local data?'}</h3>
        <p className="my-4 dim">
          {pending === 'reset'
            ? 'This permanently removes your ' +
              data.attempts.length +
              ' saved attempts and turns off automatic sync. Your study goals will stay the same.'
            : 'This backup contains ' +
              pending.attempts.length +
              ' attempts. It will replace your current history and settings. Repeated imports never add duplicates.'}
        </p>
        <div className="flex gap-2 justify-end">
          <button className="btn" onClick={() => confirm(undefined)}>
            Cancel
          </button>
          <button
            className="btn danger"
            onClick={() =>
              pending === 'reset'
                ? save(
                    { ...data, attempts: [], reviewHolds: undefined, snapshot: false, sync: { disabled: true } },
                    'Progress reset',
                  )
                : save({ ...pending, snapshot: pending.snapshot ?? false }, 'Backup restored')
            }
          >
            {pending === 'reset' ? 'Reset progress' : 'Replace and import'}
          </button>
        </div>
      </div>
    )
  return (
    <>
      <form
        className="grid gap-4"
        onSubmit={(e) => {
          e.preventDefault()
          save({ ...data, settings: s }, 'Settings saved')
        }}
      >
        <div className="grid grid-cols-2 gap-3">
          {number('dailyNew', 'New problems / day')}
          {number('dailyReviews', 'Reviews / day')}
        </div>
        <label>
          Current topic
          <Topic value={s.topic} change={(topic) => set({ ...s, topic })} />
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={s.hideHard}
            onChange={(e) => set({ ...s, hideHard: e.target.checked })}
          />
          Hide Hard problems
        </label>
        <div className="grid grid-cols-2 gap-3">
          {number('goal', 'Completion goal')}
          <label>
            Deadline <small>optional</small>
            <input
              type="date"
              min="1900-01-01"
              max="9999-12-31"
              value={s.deadline}
              onChange={(e) => set({ ...s, deadline: e.target.value })}
            />
          </label>
        </div>
        {s.deadline && (
          <button
            type="button"
            className="link justify-self-end -mt-2"
            onClick={() => set({ ...s, deadline: '' })}
          >
            Clear deadline
          </button>
        )}
        <button className="btn primary">Save settings</button>
      </form>
      {!demo && (
        <div className="storage">
          <h3>Local data</h3>
          <p>Saved in this browser. Export a backup before switching browsers or clearing site data.</p>
          <div className="flex gap-3 my-3">
            <button className="btn grow" onClick={download}>
              <Download />
              Export JSON
            </button>
            <button className="btn grow" onClick={() => file.current?.click()}>
              <Upload />
              Import JSON
            </button>
          </div>
          <input
            type="file"
            hidden
            accept=".json,application/json"
            ref={file}
            onChange={(e) => {
              read(e.target.files?.[0])
              e.target.value = ''
            }}
          />
          {warning && <p role="alert">{warning}</p>}
          <button className="danger flex gap-2 items-center" onClick={() => confirm('reset')}>
            <Trash2 />
            Reset progress
          </button>
        </div>
      )}
    </>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
