// Serve only Recall's built files on this computer. No API, storage or remote connections.
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {extname} from 'node:path'

const types = {'.html':'text/html; charset=utf-8','.svg':'image/svg+xml','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.woff2':'font/woff2'}
const server=createServer(async (req,res)=>{
  const route=req.url.split('?')[0]
  const name=route==='/'?'/index.html':route
  if(req.headers.host!=='127.0.0.1:5187' || !['GET','HEAD'].includes(req.method) ||
    !/^\/(?:index\.html|mark\.svg|night\.svg|assets\/[a-zA-Z0-9_-]+\.(?:js|css|woff2))$/.test(name)){
    res.writeHead(404).end()
    return
  }
  try {
    const bytes=await readFile(new URL('../dist'+name,import.meta.url))
    res.writeHead(200,{'Content-Type':types[extname(name)],'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'})
    res.end(req.method==='HEAD'?undefined:bytes)
  } catch {res.writeHead(404).end()}
})
server.on('error', (err) => {
  if (err.code !== 'EADDRINUSE') throw err
  console.error('Port 5187 is busy. Check if Recall is already running at http://127.0.0.1:5187/')
  process.exitCode = 1
})
server.listen(5187, '127.0.0.1', () => {
  console.log('Recall    http://127.0.0.1:5187/')
  console.log('Demo      http://127.0.0.1:5187/?demo')
  console.log('Press Ctrl+C to stop.')
})
