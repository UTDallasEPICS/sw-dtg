// `pnpm preview [--tunnel] [other nuxi preview options]`
//
// `nuxi preview` has no --tunnel flag (only `nuxi dev` does), so this wraps it:
// it starts the built Nitro server, and with --tunnel also opens a Cloudflare
// quick tunnel to it and prints the public https URL. Quick tunnels carry
// WebSockets, so socket.io keeps working. Needs `pnpm build` first.
//
// Uses `cloudflared` from PATH when installed; otherwise falls back to
// `untun`, which downloads cloudflared on first use.
import { spawn, spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'

const args = process.argv.slice(2)
const tunnel = args.includes('--tunnel')
const previewArgs = args.filter((a) => a !== '--tunnel')

if (!existsSync('.output/server/index.mjs')) {
  console.error('No build found. Run `pnpm build` first.')
  process.exit(1)
}

// Same port nuxi preview will listen on: -p/--port, else PORT, else 3000
function getPort() {
  for (let i = 0; i < previewArgs.length; i++) {
    const a = previewArgs[i]
    if (a === '-p' || a === '--port') return previewArgs[i + 1]
    const m = a.match(/^(?:-p|--port)=(\d+)$/)
    if (m) return m[1]
  }
  return process.env.PORT || '3000'
}
const port = getPort()

const isWin = process.platform === 'win32'
const children = []

function run(cmd, cmdArgs, opts = {}) {
  // Own process group, so stopping it also stops what it spawned (nuxi
  // preview runs the server as a grandchild)
  const child = spawn(cmd, cmdArgs, { shell: isWin, detached: !isWin, ...opts })
  children.push(child)
  // If either process dies, take the other down too
  child.on('exit', (code) => {
    stopAll()
    process.exit(code ?? 0)
  })
  return child
}

function stopAll() {
  // Even for a child that already exited, its group may still hold the server
  for (const c of children) {
    try {
      if (isWin) spawnSync('taskkill', ['/pid', String(c.pid), '/T', '/F'], { stdio: 'ignore' })
      else process.kill(-c.pid, 'SIGTERM')
    } catch {
      // Already gone
    }
  }
}
process.on('SIGINT', () => {
  stopAll()
  process.exit(0)
})
process.on('SIGTERM', () => {
  stopAll()
  process.exit(0)
})

run('nuxi', ['preview', ...previewArgs], { stdio: 'inherit' })

if (tunnel) {
  const origin = `http://localhost:${port}`
  const hasCloudflared =
    spawnSync(isWin ? 'where' : 'which', ['cloudflared'], { stdio: 'ignore' }).status === 0

  const [cmd, cmdArgs] = hasCloudflared
    ? ['cloudflared', ['tunnel', '--no-autoupdate', '--url', origin]]
    : ['pnpm', ['dlx', 'untun@latest', 'tunnel', origin]]

  const t = run(cmd, cmdArgs, { stdio: ['ignore', 'pipe', 'pipe'] })

  // cloudflared is chatty: print only the public URL, and errors
  let announced = false
  const onData = (buf) => {
    const text = buf.toString()
    const url = text.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/)
    if (url && !announced) {
      announced = true
      console.log(`\n  ➜ Tunnel: ${url[0]}  (new URLs can take up to a minute to resolve)\n`)
    } else if (/\bERR\b|error/i.test(text)) {
      process.stderr.write(text)
    }
  }
  t.stdout.on('data', onData)
  t.stderr.on('data', onData)
}
