if (
  location.origin === 'http://127.0.0.1:5187' &&
  location.pathname === '/' &&
  !new URLSearchParams(location.search).has('demo')
) {
  let running = false
  window.addEventListener('recall:request', async () => {
    if (running || document.title !== 'Recall · NeetCode 150') return
    running = true
    window.dispatchEvent(new Event('recall:connected'))
    try {
      const result = await chrome.runtime.sendMessage({ type: 'sync' })
      window.dispatchEvent(new CustomEvent('recall:result', { detail: JSON.stringify(result ?? {}) }))
    } catch {
      window.dispatchEvent(new CustomEvent('recall:result', { detail: '{}' }))
    } finally {
      running = false
    }
  })
}
