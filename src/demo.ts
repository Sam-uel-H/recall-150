import { clean, shift, type Data, type Result } from './model.ts'

// Fictional attempts relative to the viewing day. Never load a user's backup for a demo.
export function demoData(today: string): Data {
  const data = clean()
  data.settings.topic = 'Trees'
  function log(problem: number, daysAgo: number, result: Result, minutes: number, notes = '') {
    data.attempts.push({
      id: 'demo-' + data.attempts.length,
      problem, result, minutes, notes, date: shift(today, -daysAgo),
    })
  }

  // A mix of first solves and successful reviews across eight weeks.
  const practiced = [125, 15, 3, 128, 167, 11, 704, 74, 875, 206, 141, 143, 19, 2, 155, 853, 226, 104]
  practiced.forEach((problem, i) => {
    const age = 50 - i * 2
    log(problem, age, i % 4 === 0 ? 'hints' : 'difficult', 18 + i)
    if (i % 3 === 0) log(problem, age - 2, 'hints', 20)
    if (i < 8) {
      log(problem, 34 - i, 'comfortable', 16)
      log(problem, 27 - i, 'comfortable', 12)
    }
    log(problem, 6 - (i % 6), 'comfortable', 9 + i)
  })
  log(42, 11, 'solution', 38, 'Trace a smaller example before coding.')
  log(42, 6, 'comfortable', 21)
  log(567, 5, 'comfortable', 17)
  log(739, 3, 'hints', 24, 'Try again without the example.')
  log(36, 4, 'difficult', 19)
  log(543, 1, 'solution', 32)
  log(110, 1, 'hints', 16)
  return data
}
