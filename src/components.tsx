import { useState } from 'react'
import { AlarmClock, ArrowUpRight, Plus, ExternalLink, Trash2, X, Pencil, ChevronDown } from 'lucide-react'
import { dateLabel, outcomes, type Attempt, type Item } from './model'
import { topics } from './problems'

export function Topic({
  value,
  change,
  all = false,
}: {
  value: string
  change: (topic: string) => void
  all?: boolean
}) {
  return (
    <div className="select-wrap">
      <select
        aria-label={all ? 'Filter topic' : 'Current topic'}
        value={value}
        onChange={(e) => change(e.target.value)}
      >
        {all && <option value="">All topics</option>}
        {topics.map((t) => (
          <option key={t}>{t}</option>
        ))}
      </select>
      <ChevronDown />
    </div>
  )
}
export function Difficulty({ item }: { item: Item }) {
  return <span className={'badge ' + item.difficulty}>{item.difficulty}</span>
}
export function Actions({
  item,
  onLog,
  compact = false,
  defer,
}: {
  item: Item
  onLog: (item: Item) => void
  compact?: boolean
  defer?: () => void
}) {
  return (
    <div className="actions">
      {!compact && (
        <a
          className="btn open"
          href={item.neetcode}
          aria-label={'Open ' + item.name + ' on NeetCode'}
          target="_blank"
          rel="noreferrer"
        >
          NeetCode <ExternalLink />
        </a>
      )}
      {defer && (
        <button className="btn later" onClick={defer} aria-label={'Review ' + item.name + ' later'}
          title="Snooze or pause this review">
          <AlarmClock /> Later
        </button>
      )}
      <button className={compact ? 'btn slim' : 'btn primary'} onClick={() => onLog(item)}>
        <Plus />
        Log attempt
      </button>
    </div>
  )
}
export function History({
  item,
  onLog,
  onDelete,
}: {
  item: Item
  onLog: (item: Item, a: Attempt) => void
  onDelete: (id: string) => void
}) {
  const [ask, setAsk] = useState('')
  return (
    <div className="history">
      <div className="flex items-center justify-between">
        <strong>Attempt history</strong>
        <a href={item.neetcode} target="_blank" rel="noreferrer">
          NeetCode <ArrowUpRight />
        </a>
      </div>
      {!item.last && <p className="dim mt-3">No attempts yet.</p>}
      {item.history
        .slice()
        .reverse()
        .map((a) => (
          <div className="attempt" key={a.id}>
            <div className="grow">
              <span className="flex flex-wrap gap-x-3">
                <span style={{ color: outcomes[a.result][3] }}>{outcomes[a.result][0]}</span>{' '}
                {dateLabel(a.date)} {a.minutes && ' · ' + a.minutes + ' min'}
              </span>
              {a.notes && <p>{a.notes}</p>}
            </div>
            {ask === a.id ? (
              <>
                <button className="danger btn" onClick={() => onDelete(a.id)}>
                  Delete?
                </button>
                <button className="icon" aria-label="Cancel" onClick={() => setAsk('')}>
                  <X />
                </button>
              </>
            ) : (
              <>
                <button className="icon" aria-label="Edit attempt" onClick={() => onLog(item, a)}>
                  <Pencil />
                </button>
                <button className="icon" aria-label="Delete attempt" onClick={() => setAsk(a.id)}>
                  <Trash2 />
                </button>
              </>
            )}
          </div>
        ))}
    </div>
  )
}
