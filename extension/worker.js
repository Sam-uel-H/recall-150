const sources = {
  lc: 'https://leetcode.com/progress/',
  nc: 'https://neetcode.io/practice/practice/neetcode150',
}
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
async function read(source) {
  const target = sources[source]
  // Only the two tabs created here are eligible to receive a request or be closed.
  const tab = await chrome.tabs.create({ url: target, active: false })
  const id = tab.id
  const end = Date.now() + 38000
  let response
  try {
    while (Date.now() < end) {
      try {
        const answer = await Promise.race([
          chrome.tabs.sendMessage(id, { type: 'read', source }),
          delay(Math.max(100, end - Date.now())).then(() => ({ error: 'timeout' })),
        ])
        if (answer) {
          response = answer
          break
        }
      } catch {
        if (!(await chrome.tabs.get(id).catch(() => null))) break
      }
      await delay(500)
    }
    return response || { error: 'unavailable' }
  } finally {
    const current = await chrome.tabs.get(id).catch(() => null)
    if (current && !current.active) {
      // Leave a tab alone if the user moved it to another page.
      const same = await chrome.tabs.sendMessage(id, { type: 'stillHere', source }).catch(() => false)
      if (same === true) await chrome.tabs.remove(id).catch(() => {})
    }
  }
}
let running
chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (
    sender.id !== chrome.runtime.id ||
    sender.frameId !== 0 ||
    !sender.url ||
    new URL(sender.url).origin !== 'http://127.0.0.1:5187' ||
    message.type !== 'sync'
  )
    return
  if (!running)
    running = Promise.all(
      ['lc', 'nc'].map((source) => read(source).catch(() => ({ error: 'unavailable' }))),
    )
      .then(([lc, nc]) => ({ lc, nc }))
      .finally(() => {
        running = undefined
      })
  running.then(reply)
  return true
})
