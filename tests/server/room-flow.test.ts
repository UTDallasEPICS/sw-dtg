// @vitest-environment node
import { EventEmitter } from 'node:events'
import { describe, it, expect, beforeAll, beforeEach, vi } from 'vitest'
import { activeRooms, type GameRoom } from '../../server/utils/rooms'
import { drawColor, drawCard, resetDraws } from '../../server/utils/draw'
import { DEFAULT_DECK_IDS } from '../../shared/decks'

const { mockIoHolder } = vi.hoisted(() => ({
  mockIoHolder: { current: null as MockSocketIOServer | null },
}))

class MockServerSocket extends EventEmitter {
  id: string
  rooms = new Set<string>()
  clientEvents = new EventEmitter()
  private eventHistory = new Map<string, unknown[]>()

  constructor(id: string) {
    super()
    this.id = id
    this.rooms.add(id)
  }

  join(room: string) {
    this.rooms.add(room)
  }

  leave(room: string) {
    this.rooms.delete(room)
  }

  // Called by server code (socket.emit / io.to(room).emit) to send an event to this client
  override emit(event: string | symbol, ...args: unknown[]): boolean {
    // Let EventEmitter handle its own internal lifecycle events
    if (event === 'newListener' || event === 'removeListener') {
      return super.emit(event, ...args)
    }

    if (typeof event === 'string') {
      const existing = this.eventHistory.get(event) ?? []
      existing.push(args[0])
      this.eventHistory.set(event, existing)
    }

    return this.clientEvents.emit(event, ...args)
  }

  // Called by tests to simulate client -> server event
  send(event: string, payload?: unknown) {
    super.emit(event, payload)
  }

  // Called by tests to simulate client disconnect
  disconnect() {
    mockIoHolder.current?.sockets.sockets.delete(this.id)
    super.emit('disconnect', 'client namespace disconnect')
  }

  onClient<T = unknown>(event: string, cb: (data: T) => void) {
    this.clientEvents.on(event, cb)
  }

  lastEvent<T = unknown>(event: string): T | undefined {
    const history = this.eventHistory.get(event)
    return history?.[history.length - 1] as T | undefined
  }

  allEvents<T = unknown>(event: string): T[] {
    return (this.eventHistory.get(event) ?? []) as T[]
  }
}

class MockSocketIOServer extends EventEmitter {
  sockets = {
    sockets: new Map<string, MockServerSocket>(),
  }

  connect(id: string): MockServerSocket {
    const sock = new MockServerSocket(id)
    this.sockets.sockets.set(id, sock)
    super.emit('connection', sock)
    return sock
  }

  to(room: string) {
    return {
      emit: (event: string, ...args: unknown[]) => {
        for (const sock of this.sockets.sockets.values()) {
          if (sock.rooms.has(room)) {
            sock.emit(event, ...args)
          }
        }
      },
    }
  }

  in(room: string) {
    return this.to(room)
  }
}

vi.mock('socket.io', () => ({
  Server: vi.fn().mockImplementation(() => {
    const instance = new MockSocketIOServer()
    mockIoHolder.current = instance
    return instance
  }),
}))

describe('Room lifecycle , mid-game join, and host player removal (socket.io.ts)', () => {
  let sockCounter = 0

  function connectClient(): MockServerSocket {
    sockCounter += 1
    return mockIoHolder.current!.connect(`sock-${sockCounter}`)
  }

  function seedRoom(pin: string, status: GameRoom['status'] = 'LOBBY'): GameRoom {
    const room: GameRoom = {
      pin,
      hostSocketId: null,
      createdAt: Date.now(),
      status,
      players: [],
      deckIds: [...DEFAULT_DECK_IDS],
    }
    activeRooms.set(pin, room)
    return room
  }

  beforeAll(async () => {
    const g = globalThis as Record<string, unknown>
    let hookHandler: ((event: unknown) => void) | null = null

    g.defineNitroPlugin = (fn: (app: unknown) => void) => {
      fn({
        hooks: {
          hook: (_name: string, cb: (event: unknown) => void) => {
            hookHandler = cb
          },
        },
      })
      return fn
    }
    g.activeRooms = activeRooms
    g.drawColor = drawColor
    g.drawCard = drawCard
    g.resetDraws = resetDraws

    await import('../../server/plugins/socket.io')

    const fakeServer: Record<string, unknown> = {}
    hookHandler!({ node: { res: { socket: { server: fakeServer } } } })
  })

  beforeEach(() => {
    activeRooms.clear()
    mockIoHolder.current!.sockets.sockets.clear()
  })

  it('supports pre-game join, start game, mid-game join, and full GET_GAME_STATE snapshot', () => {
    seedRoom('111111')
    const host = connectClient()
    const alice = connectClient()
    const bob = connectClient()

    let hostToken = ''
    host.onClient('HOST_REGISTERED', (d) => {
      hostToken = (d as { hostToken: string }).hostToken
    })
    host.send('REGISTER_HOST', { pin: '111111' })
    expect(hostToken).toBeTruthy()

    alice.send('PLAYER_JOIN', { pin: '111111', name: 'Alice' })
    bob.send('PLAYER_JOIN', { pin: '111111', name: 'Bob' })

    let gameStartedData: { players: unknown[]; currentTurnIndex: number } | null = null
    alice.onClient('GAME_STARTED', (d) => {
      gameStartedData = d as { players: unknown[]; currentTurnIndex: number }
    })
    host.send('START_GAME', { pin: '111111' })
    expect(gameStartedData!.players).toHaveLength(2)
    expect(gameStartedData!.currentTurnIndex).toBe(0)

    // Alice spins
    let spinRes: { color: string } | null = null
    host.onClient('SPIN_RESULT', (d) => {
      spinRes = d as { color: string }
    })
    alice.send('SPIN_REQUEST', { pin: '111111' })
    expect(['blue', 'yellow', 'red', 'purple']).toContain(spinRes!.color)

    // Charlie joins MID-GAME
    const charlie = connectClient()
    let hostRoster: { name: string }[] = []
    let charlieStarted = false
    host.onClient('ROSTER_UPDATE', (d) => {
      hostRoster = d as { name: string }[]
    })
    charlie.onClient('GAME_STARTED', () => {
      charlieStarted = true
    })
    charlie.send('PLAYER_JOIN', { pin: '111111', name: 'Charlie' })

    expect(charlieStarted).toBe(true)
    expect(hostRoster.map((p) => p.name)).toEqual(['Alice', 'Bob', 'Charlie'])

    // Charlie requests full snapshot on gamepage mount
    let snapshot: {
      players: { name: string }[]
      currentTurnIndex: number
      activePlayer: { name: string }
      currentColor: string
      currentCard: unknown
      isHost: boolean
    } | null = null
    charlie.onClient('GAME_STATE', (d) => {
      snapshot = d as typeof snapshot
    })
    charlie.send('GET_GAME_STATE', { pin: '111111', name: 'Charlie' })

    expect(snapshot!.players.map((p) => p.name)).toEqual(['Alice', 'Bob', 'Charlie'])
    expect(snapshot!.currentTurnIndex).toBe(0)
    expect(snapshot!.activePlayer.name).toBe('Alice')
    expect(snapshot!.currentColor).toBe(spinRes!.color)
    expect(snapshot!.currentCard).toBeTruthy()
    expect(snapshot!.isHost).toBe(false)
  })

  it('preserves host permissions and player list after host reloads gamepage', () => {
    seedRoom('222222')
    const host = connectClient()
    const alice = connectClient()

    let hostToken = ''
    host.onClient('HOST_REGISTERED', (d) => {
      hostToken = (d as { hostToken: string }).hostToken
    })
    host.send('REGISTER_HOST', { pin: '222222' })
    alice.send('PLAYER_JOIN', { pin: '222222', name: 'Alice' })
    host.send('START_GAME', { pin: '222222' })

    // Host reloads -> new socket with stored hostToken
    const hostReloaded = connectClient()
    let state: { isHost: boolean; players: { name: string }[] } | null = null
    hostReloaded.onClient('GAME_STATE', (d) => {
      state = d as typeof state
    })
    hostReloaded.send('GET_GAME_STATE', { pin: '222222', hostToken })

    expect(state!.isHost).toBe(true)
    expect(state!.players.map((p) => p.name)).toEqual(['Alice'])
  })

  it('handles kicking players before, during, and after active turn, and rejects non-host kicks', () => {
    seedRoom('333333')
    const host = connectClient()
    const p0 = connectClient()
    const p1 = connectClient()
    const p2 = connectClient()

    host.send('REGISTER_HOST', { pin: '333333' })
    p0.send('PLAYER_JOIN', { pin: '333333', name: 'P0' })
    p1.send('PLAYER_JOIN', { pin: '333333', name: 'P1' })
    p2.send('PLAYER_JOIN', { pin: '333333', name: 'P2' })
    host.send('START_GAME', { pin: '333333' })

    // Advance turn P0 -> P1
    p0.send('SPIN_REQUEST', { pin: '333333' })
    const room = activeRooms.get('333333')!
    room.isSpinning = false
    p0.send('END_TURN', { pin: '333333' })
    expect(room.currentPlayer).toBe(1)

    // Non-host cannot kick
    let nonHostErr = ''
    p2.onClient('ERROR', (d) => {
      nonHostErr = (d as { message: string }).message
    })
    p2.send('REMOVE_PLAYER', { pin: '333333', playerId: p0.id })
    expect(nonHostErr).toMatch(/only the host/i)

    // P1 spins, then host kicks P0 (idx < currentPlayer) -> turn stays on P1 (index 1 -> 0), turnReset: false
    p1.send('SPIN_REQUEST', { pin: '333333' })
    room.isSpinning = false

    let p0Kicked = false
    let latestTurn: {
      currentTurnIndex: number
      activePlayer: { name: string } | null
      turnReset: boolean
    } | null = null
    p0.onClient('PLAYER_REMOVED', () => {
      p0Kicked = true
    })
    host.onClient('TURN_UPDATE', (d) => {
      latestTurn = d as typeof latestTurn
    })

    host.send('REMOVE_PLAYER', { pin: '333333', playerId: p0.id })
    expect(p0Kicked).toBe(true)
    expect(p0.rooms.has('333333')).toBe(false)
    expect(latestTurn!.currentTurnIndex).toBe(0)
    expect(latestTurn!.activePlayer!.name).toBe('P1')
    expect(latestTurn!.turnReset).toBe(false)

    // Host kicks active player P1 (idx === currentPlayer) -> wraps to P2 and resets turn
    let p1Kicked = false
    p1.onClient('PLAYER_REMOVED', () => {
      p1Kicked = true
    })
    host.send('REMOVE_PLAYER', { pin: '333333', playerId: p1.id })
    expect(p1Kicked).toBe(true)
    expect(latestTurn!.currentTurnIndex).toBe(0)
    expect(latestTurn!.activePlayer!.name).toBe('P2')
    expect(latestTurn!.turnReset).toBe(true)
    expect(room.hasSpunThisTurn).toBe(false)
    expect(room.currentColor).toBeUndefined()

    // Host kicks last player P2 -> players.length === 0, activePlayer = null
    host.send('REMOVE_PLAYER', { pin: '333333', playerId: p2.id })
    expect(latestTurn!.currentTurnIndex).toBe(0)
    expect(latestTurn!.activePlayer).toBeNull()
    expect(room.players).toHaveLength(0)
  })

  it('supports teacher participation (first in queue) and host SKIP_TURN', () => {
    const room = seedRoom('444444')
    room.teacherParticipates = true
    room.teacherName = 'Ms. Frizzle'
    room.players.unshift({
      id: 'teacher-pending',
      name: 'Ms. Frizzle',
      cardsRead: 0,
      isTeacher: true,
    })

    const host = connectClient()
    const student = connectClient()

    let hostToken = ''
    host.onClient('HOST_REGISTERED', (d) => {
      hostToken = (d as { hostToken: string }).hostToken
    })
    host.send('REGISTER_HOST', { pin: '444444' })
    student.send('PLAYER_JOIN', { pin: '444444', name: 'Arnold' })

    expect(room.players.map((p) => p.name)).toEqual(['Ms. Frizzle', 'Arnold'])
    expect(room.players[0]!.id).toBe(host.id)

    host.send('START_GAME', { pin: '444444' })
    expect(room.currentPlayer).toBe(0)

    // Teacher spins & ends turn -> moves to Arnold (index 1)
    host.send('SPIN_REQUEST', { pin: '444444' })
    expect(room.hasSpunThisTurn).toBe(true)
    room.isSpinning = false
    host.send('END_TURN', { pin: '444444' })
    expect(room.currentPlayer).toBe(1)

    // Non-host cannot skip turn
    let nonHostErr = ''
    student.onClient('ERROR', (d) => {
      nonHostErr = (d as { message: string }).message
    })
    student.send('SKIP_TURN', { pin: '444444' })
    expect(nonHostErr).toMatch(/only the host/i)

    // Host skips Arnold's turn -> wraps back to Ms. Frizzle (index 0) and resets turn flags
    let turnUpdate: {
      currentTurnIndex: number
      activePlayer: { name: string }
      turnReset: boolean
    } | null = null
    host.onClient('TURN_UPDATE', (d) => {
      turnUpdate = d as typeof turnUpdate
    })
    host.send('SKIP_TURN', { pin: '444444' })
    expect(turnUpdate!.currentTurnIndex).toBe(0)
    expect(turnUpdate!.activePlayer.name).toBe('Ms. Frizzle')
    expect(turnUpdate!.turnReset).toBe(true)

    // Host reload re-binds teacher player's socket id
    const hostReloaded = connectClient()
    hostReloaded.send('GET_GAME_STATE', { pin: '444444', hostToken })
    expect(room.hostSocketId).toBe(hostReloaded.id)
    expect(room.players[0]!.id).toBe(hostReloaded.id)
  })
})
