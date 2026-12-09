import type { Server as HTTPServer } from 'node:http'
import type { Socket as NetSocket } from 'node:net'
import { Server as SocketIOServer } from 'socket.io'
import type { NitroApp } from 'nitropack'

// Interface to satisfy strict linter checks without using 'any'
interface ExtendedSocketServer extends HTTPServer {
  io?: SocketIOServer
}

interface SocketWithServer extends NetSocket {
  server?: ExtendedSocketServer
}

export default defineNitroPlugin((nitroApp: NitroApp) => {
  nitroApp.hooks.hook('request', (event) => {
    const nodeRes = event.node.res
    const socket = nodeRes.socket as SocketWithServer | undefined
    const server = socket?.server

    if (!server || server.io) return

    const io = new SocketIOServer(server, {
      path: '/socket.io/',
      cors: { origin: '*', methods: ['GET', 'POST'] },
    })

    server.io = io

    const bindTeacherSocket = (room: GameRoom, socketId: string) => {
      if (!room.teacherParticipates) return
      const teacher = room.players.find((p) => p.isTeacher)
      if (teacher) {
        teacher.id = socketId
      }
    }

    io.on('connection', (socket) => {
      // 1. Host registration
      socket.on('REGISTER_HOST', ({ pin }) => {
        const room = activeRooms.get(pin)
        if (!room) return
        room.hostSocketId = socket.id
        room.hostToken ??= crypto.randomUUID()
        bindTeacherSocket(room, socket.id)
        socket.join(pin)
        socket.emit('HOST_REGISTERED', { hostToken: room.hostToken })
        socket.emit('ROSTER_UPDATE', room.players)
      })

      // 2. Student join / channel subscription
      socket.on('PLAYER_JOIN', ({ pin, name }: { pin: string; name: string }) => {
        const room = activeRooms.get(pin)

        // Validation: room exists
        if (!room) {
          socket.emit('JOIN_ERROR', { message: 'Invalid room PIN.' })
          return
        }

        // If game has ended, don't allow new joins
        if (room.status === 'FINISHED') {
          socket.emit('JOIN_ERROR', { message: 'Game has already ended.' })
          return
        }

        const trimmedName = (name || '').trim().slice(0, 30)
        if (!trimmedName) {
          socket.emit('JOIN_ERROR', { message: 'Nickname cannot be empty.' })
          return
        }

        // Always put the student's socket into the Socket.io room channel!
        socket.join(pin)

        // Check if student was already registered via HTTP POST /api/rooms/:pin/players
        const existingPlayer = room.players.find(
          (p) => p.name.toLowerCase() === trimmedName.toLowerCase()
        )

        let playerObj: Player

        if (existingPlayer) {
          // Update socket ID on existing player record
          existingPlayer.id = socket.id
          playerObj = existingPlayer
        } else {
          // If joined directly via socket without prior HTTP POST
          playerObj = {
            id: socket.id,
            name: trimmedName,
            cardsRead: 0,
          }
          room.players.push(playerObj)
        }

        // Confirm join to student device
        socket.emit('JOIN_SUCCESS', {
          player: playerObj,
          pin,
        })

        // Broadcast updated Player[] array to host projector and all connected room sockets
        io.to(pin).emit('ROSTER_UPDATE', room.players)

        // If the game already started (e.g., student refreshed /lobby/student), send them straight to the game
        if (room.status === 'PLAYING') {
          socket.emit('GAME_STARTED', {
            pin,
            players: room.players,
            currentTurnIndex: room.currentPlayer ?? 0,
            activePlayer: room.players[room.currentPlayer ?? 0] ?? null,
          })
        }
      })

      // 3. Start game (only authorized host can trigger)
      socket.on('START_GAME', ({ pin }) => {
        const room = activeRooms.get(pin)

        if (!room) {
          socket.emit('ERROR', { message: 'Room not found.' })
          return
        }
        if (room.hostSocketId !== socket.id) {
          socket.emit('ERROR', { message: 'Only the host can start the game' })
          return
        }

        room.status = 'PLAYING'
        room.currentPlayer = 0
        room.hasSpunThisTurn = false
        room.isSpinning = false
        resetDraws(room)

        // Broadcast to ALL sockets in the room (host AND all students)
        io.to(pin).emit('GAME_STARTED', {
          pin,
          players: room.players,
          currentTurnIndex: room.currentPlayer,
          activePlayer: room.players[0],
        })
      })
      
      // 4. Player requests to spin
      socket.on('SPIN_REQUEST', ({ pin }) => {
        const room = activeRooms.get(pin)

        // Check if room exists
        if (!room) {
          socket.emit('SPIN_ERROR', {
            message: 'Room not found.'
          })
          return
        }

        // Check if game has started
        if (room.status !== 'PLAYING') {
          socket.emit('SPIN_ERROR', {
            message: 'The game has not started.'
          })
          return
        }

        // Find which player sent the request
        const playerIndex = room.players.findIndex(
          (player) => player.id === socket.id
        )

        // Check if the socket belongs to a player
        if (playerIndex === -1) {
          socket.emit('SPIN_ERROR', {
            message: 'You are not a player in this game.'
          })
          return
        }

        // Check whose turn it is
        if (playerIndex !== room.currentPlayer) {
          socket.emit('SPIN_ERROR', {
            message: 'It is not your turn!'
          })
          return
        }

        // Prevent multiple spins
        if (room.hasSpunThisTurn || room.isSpinning) {
          socket.emit('SPIN_ERROR', {
            message: 'You have already spun this turn.'
          })
          return
        }

        // Lock the spin
        room.isSpinning = true
        room.hasSpunThisTurn = true

        // Choose the color and card on the SERVER, so the whole room agrees
        const color = drawColor(room)
        const card = drawCard(room, color)
        room.currentColor = color
        room.currentCard = card

        // Send the result to everyone in the room
        io.to(pin).emit('SPIN_RESULT', {
          color,
          card,
          player: room.players[playerIndex]!.name
        })

        // Unlock after 2 seconds
        setTimeout(() => {
          room.isSpinning = false
        }, 2000)
      })

      // Player left the lobby page without disconnecting (Home, Back).
      // Only acts while the room is in LOBBY: when the game starts, the lobby
      // page unmounts after the game page has already joined the channel, and
      // leaving it then would cut the player off from SPIN_RESULT etc.
      socket.on('LEAVE_ROOM', ({ pin }: { pin: string }) => {
        const room = activeRooms.get(pin)
        if (!room || room.status !== 'LOBBY') return

        socket.leave(pin)
        const index = room.players.findIndex((p) => p.id === socket.id && !p.isTeacher)
        if (index === -1) return
        room.players.splice(index, 1)
        io.to(pin).emit('ROSTER_UPDATE', room.players)
      })

      // 4. Socket disconnection cleanup
      socket.on('disconnect', () => {
        for (const [pin, room] of activeRooms.entries()) {
          // If in lobby, remove student player from list (preserve participating teacher)
          if (room.status === 'LOBBY') {
            const index = room.players.findIndex((p) => p.id === socket.id && !p.isTeacher)
            if (index !== -1) {
              room.players.splice(index, 1)
              io.to(pin).emit('ROSTER_UPDATE', room.players)
              break
            }
          }
        }
      })

      // 5. Player ends their turn
      socket.on('END_TURN', ({ pin }) => {
        const room = activeRooms.get(pin)

        if (!room || room.status !== 'PLAYING') {
          return
        }

        const playerIndex = room.players.findIndex(
          (player) => player.id === socket.id
        )

        const isHost = room.hostSocketId === socket.id

        // Allow active player or host to end turn
        if (!isHost && playerIndex !== room.currentPlayer) {
          socket.emit('ERROR', {
            message: 'It is not your turn.'
          })
          return
        }

        // They must have spun first (host can bypass if player is unresponsive)
        if (!isHost && (!room.hasSpunThisTurn || room.isSpinning)) {
          socket.emit('ERROR', {
            message: 'You must spin before ending your turn.'
          })
          return
        }

        // Move to the next player
        room.currentPlayer =
          ((room.currentPlayer ?? 0) + 1) % room.players.length

        room.hasSpunThisTurn = false
        room.isSpinning = false
        delete room.currentColor
        delete room.currentCard

        // Tell everyone whose turn it is now
        io.to(pin).emit('TURN_UPDATE', {
          currentTurnIndex: room.currentPlayer,
          activePlayer: room.players[room.currentPlayer]
        })
      })

      // 5b. Host skips the active student's turn
      socket.on('SKIP_TURN', ({ pin }: { pin: string }) => {
        const room = activeRooms.get(pin)

        if (!room || room.status !== 'PLAYING' || room.players.length === 0) {
          return
        }

        if (room.hostSocketId !== socket.id) {
          socket.emit('ERROR', { message: 'Only the host can skip turns.' })
          return
        }

        room.currentPlayer = ((room.currentPlayer ?? 0) + 1) % room.players.length
        room.hasSpunThisTurn = false
        room.isSpinning = false
        delete room.currentColor
        delete room.currentCard

        io.to(pin).emit('TURN_UPDATE', {
          currentTurnIndex: room.currentPlayer,
          activePlayer: room.players[room.currentPlayer] ?? null,
          turnReset: true,
        })
      })

      socket.on('RECONNECT_PLAYER', ({ pin, name, hostToken }: { pin: string; name?: string; hostToken?: string }) => {
        const room = activeRooms.get(pin)
        if (!room) return

        socket.join(pin)

        if (hostToken && room.hostToken && hostToken === room.hostToken) {
          room.hostSocketId = socket.id
          bindTeacherSocket(room, socket.id)
        }

        if (name) {
          const player = room.players.find(
            (p) => p.name.toLowerCase() === name.trim().toLowerCase()
          )
          if (player) {
            player.id = socket.id
            io.to(pin).emit('ROSTER_UPDATE', room.players)
          }
        }

        socket.emit('GAME_STATE', {
          pin,
          players: room.players,
          currentTurnIndex: room.currentPlayer ?? 0,
          activePlayer: room.players[room.currentPlayer ?? 0] ?? null,
          status: room.status,
          hasSpunThisTurn: !!room.hasSpunThisTurn,
          isSpinning: !!room.isSpinning,
          currentColor: room.currentColor,
          currentCard: room.currentCard,
          isHost: room.hostSocketId === socket.id,
        })
      })

      socket.on('GET_GAME_STATE', ({ pin, name, hostToken }: { pin: string; name?: string; hostToken?: string }) => {
        const room = activeRooms.get(pin)

        if (!room) {
          socket.emit('ERROR', {
            message: 'Room not found.'
          })
          return
        }

        socket.join(pin)

        if (hostToken && room.hostToken && hostToken === room.hostToken) {
          room.hostSocketId = socket.id
          bindTeacherSocket(room, socket.id)
        }

        if (name) {
          const player = room.players.find(
            (p) => p.name.toLowerCase() === name.trim().toLowerCase()
          )
          if (player) {
            player.id = socket.id
            io.to(pin).emit('ROSTER_UPDATE', room.players)
          }
        }

        socket.emit('GAME_STATE', {
          pin,
          players: room.players,
          currentTurnIndex: room.currentPlayer ?? 0,
          activePlayer: room.players[room.currentPlayer ?? 0] ?? null,
          status: room.status,
          hasSpunThisTurn: !!room.hasSpunThisTurn,
          isSpinning: !!room.isSpinning,
          currentColor: room.currentColor,
          currentCard: room.currentCard,
          isHost: room.hostSocketId === socket.id,
        })
      })

      // 6. Host removes a student from the room (lobby or mid-game)
      socket.on('REMOVE_PLAYER', ({ pin, playerId }: { pin: string; playerId: string }) => {
        const room = activeRooms.get(pin)
        if (!room) {
          socket.emit('ERROR', { message: 'Room not found.' })
          return
        }

        if (room.hostSocketId !== socket.id) {
          socket.emit('ERROR', { message: 'Only the host can remove players.' })
          return
        }

        const idx = room.players.findIndex((p) => p.id === playerId)
        if (idx === -1) {
          socket.emit('ERROR', { message: 'Player not found.' })
          return
        }

        const removedPlayer = room.players[idx]!
        room.players.splice(idx, 1)

        const prevTurnIndex = room.currentPlayer ?? 0
        let turnChanged = false
        let turnReset = false

        if (room.status === 'PLAYING') {
          if (room.players.length === 0) {
            room.currentPlayer = 0
            room.hasSpunThisTurn = false
            room.isSpinning = false
            delete room.currentColor
            delete room.currentCard
            turnChanged = true
            turnReset = true
          } else if (idx < prevTurnIndex) {
            room.currentPlayer = prevTurnIndex - 1
            turnChanged = true
          } else if (idx === prevTurnIndex) {
            room.currentPlayer = prevTurnIndex % room.players.length
            room.hasSpunThisTurn = false
            room.isSpinning = false
            delete room.currentColor
            delete room.currentCard
            turnChanged = true
            turnReset = true
          }
        }

        io.to(pin).emit('PLAYER_REMOVED', {
          playerId: removedPlayer.id,
          playerName: removedPlayer.name,
        })

        const targetSocket = io.sockets.sockets.get(removedPlayer.id)
        if (targetSocket) {
          targetSocket.leave(pin)
        }

        io.to(pin).emit('ROSTER_UPDATE', room.players)

        if (room.status === 'PLAYING' && turnChanged) {
          io.to(pin).emit('TURN_UPDATE', {
            currentTurnIndex: room.currentPlayer ?? 0,
            activePlayer: room.players[room.currentPlayer ?? 0] ?? null,
            turnReset,
          })
        }
      })
    })
  })


})

