<script setup lang="ts">
  import { ref, computed, onMounted, onUnmounted } from 'vue'
  import type { Socket } from 'socket.io-client'
  import type { Card } from '#shared/decks'

  const route = useRoute()

  const cardClicked = useState<boolean>('cardClicked', () => false)

  const pin = route.query.pin
  const roomPin = typeof pin === 'string' ? pin : pin?.[0]
  const playerName = computed(() => {
    const qName = route.query.name
    if (typeof qName === 'string' && qName) return qName
    if (roomPin && typeof window !== 'undefined') {
      return sessionStorage.getItem(`player_name_${roomPin}`) || ''
    }
    return ''
  })

  const players = ref<Player[]>([])
  const currentTurnIndex = ref(0)
  const isHost = ref(false)

  const isSpinning = ref(false)
  const { selectedColor, setSpin } = useSpinState()

  const rotation = ref(0)
  const spinDuration = 2000

  type SpinnerColor = 'blue' | 'yellow' | 'red' | 'purple'

  interface Player {
    id: string
    name: string
    cardsRead: number
    isTeacher?: boolean
  }

  // Get your existing Socket.IO client
  const socket = useNuxtApp().$socket as Socket

  // Find whose turn it is
  const currentPlayer = computed(() => {
    return players.value[currentTurnIndex.value]
  })

  const isMyTurn = computed(() => {
    if (!currentPlayer.value) return false
    // Match by socket id or by student name
    return (
      currentPlayer.value.id === socket.id ||
      (!!playerName.value &&
        currentPlayer.value.name.toLowerCase() === playerName.value.toLowerCase())
    )
  })

  // Colors in the same order as the wheel
  const colors: SpinnerColor[] = ['blue', 'yellow', 'red', 'purple']

  // Server tells us which color was selected
  function handleSpinResult(data: { color: SpinnerColor; card: Card | null; player: string }) {
    isSpinning.value = true
    setSpin(data.color, data.card)

    const index = colors.indexOf(data.color)

    // Center of the selected slice
    const sliceCenter = index * 90 + 45

    // Move the selected slice to the pointer
    const targetAngle = (360 - sliceCenter) % 360

    const currentAngle = rotation.value % 360

    const extraDegrees = (targetAngle - currentAngle + 360) % 360

    // Spin 4 full rotations plus the remaining angle
    rotation.value += 4 * 360 + extraDegrees

    setTimeout(() => {
      isSpinning.value = false
    }, spinDuration)
  }

  function handleDeckClick() {
    cardClicked.value = true
    navigateTo({
      path: '/Cards',
      query: {
        pin: roomPin,
        ...(playerName.value ? { name: playerName.value } : {}),
      },
    })
  }

  // Server updates whose turn it is
  function handleTurnUpdate(data: {
    currentTurnIndex: number
    activePlayer: Player | null
    turnReset?: boolean
  }) {
    currentTurnIndex.value = data.currentTurnIndex
    if (data.turnReset !== false) {
      setSpin()
      cardClicked.value = false
      isSpinning.value = false
    }
  }

  function handleRosterUpdate(updatedPlayers: Player[]) {
    players.value = updatedPlayers
  }

  function handlePlayerRemoved(data: { playerId: string; playerName: string }) {
    const matchesMe =
      data.playerId === socket.id ||
      (!!playerName.value &&
        data.playerName.toLowerCase() === playerName.value.trim().toLowerCase())

    if (matchesMe) {
      if (roomPin && typeof window !== 'undefined') {
        sessionStorage.removeItem(`player_name_${roomPin}`)
      }
      setSpin()
      cardClicked.value = false
      alert('You have been removed from the game by the teacher.')
      navigateTo('/player/join')
    }
  }

  function removePlayer(playerId: string) {
    if (!roomPin || !isHost.value) return
    socket.emit('REMOVE_PLAYER', { pin: roomPin, playerId })
  }

  function skipTurn() {
    if (!roomPin || !isHost.value) return
    socket.emit('SKIP_TURN', { pin: roomPin })
  }

  // Game starts
  function handleGameStarted(data: { players: Player[]; currentTurnIndex: number }) {
    players.value = data.players
    currentTurnIndex.value = data.currentTurnIndex
    setSpin()
    cardClicked.value = false
  }

  // Server rejects an action
  function handleSpinError(data: { message: string }) {
    alert(data.message)
  }

  function handleGenericError(data: { message: string }) {
    alert(data.message)
  }

  // Ask server to spin
  function spin() {
    if (isSpinning.value) return

    if (!isMyTurn.value) {
      alert('It is not your turn!')
      return
    }

    if (selectedColor.value) {
      alert('You have already spun this turn!')
      return
    }

    socket.emit('SPIN_REQUEST', {
      pin: roomPin,
    })
  }

  // End turn
  function endTurn() {
    if (!isMyTurn.value) return

    if (!selectedColor.value) {
      alert('You must spin first!')
      return
    }

    socket.emit('END_TURN', {
      pin: roomPin,
    })
  }

  function syncGameState() {
    const hostToken =
      roomPin && typeof window !== 'undefined'
        ? sessionStorage.getItem(`host_token_${roomPin}`) || undefined
        : undefined

    socket.emit('GET_GAME_STATE', {
      pin: roomPin,
      name: playerName.value,
      hostToken,
    })
  }

  onMounted(() => {
    socket.on('SPIN_RESULT', handleSpinResult)
    socket.on('TURN_UPDATE', handleTurnUpdate)
    socket.on('ROSTER_UPDATE', handleRosterUpdate)
    socket.on('PLAYER_REMOVED', handlePlayerRemoved)
    socket.on('GAME_STARTED', handleGameStarted)
    socket.on('SPIN_ERROR', handleSpinError)
    socket.on('ERROR', handleGenericError)
    socket.on('GAME_STATE', handleGameState)
    socket.on('connect', syncGameState)

    // Request the current game information and attach player identity
    syncGameState()
  })

  onUnmounted(() => {
    socket.off('SPIN_RESULT', handleSpinResult)
    socket.off('TURN_UPDATE', handleTurnUpdate)
    socket.off('ROSTER_UPDATE', handleRosterUpdate)
    socket.off('PLAYER_REMOVED', handlePlayerRemoved)
    socket.off('GAME_STARTED', handleGameStarted)
    socket.off('SPIN_ERROR', handleSpinError)
    socket.off('ERROR', handleGenericError)
    socket.off('GAME_STATE', handleGameState)
    socket.off('connect', syncGameState)
  })

  function handleGameState(data: {
    players: Player[]
    currentTurnIndex: number
    currentColor?: SpinnerColor
    currentCard?: Card | null
    isSpinning?: boolean
    isHost?: boolean
  }) {
    if (!data.isHost && playerName.value) {
      const stillInRoom = data.players.some(
        (p) => p.name.toLowerCase() === playerName.value.trim().toLowerCase()
      )
      if (!stillInRoom) {
        if (roomPin && typeof window !== 'undefined') {
          sessionStorage.removeItem(`player_name_${roomPin}`)
        }
        setSpin()
        cardClicked.value = false
        alert('You have been removed from the game by the teacher.')
        navigateTo('/player/join')
        return
      }
    }

    setSpin(data.currentColor, data.currentCard)
    if (!data.currentColor) cardClicked.value = false
    players.value = data.players
    currentTurnIndex.value = data.currentTurnIndex
    isSpinning.value = !!data.isSpinning
    isHost.value = !!data.isHost
  }
</script>

<template>
  <main class="game-container">
    <HomeButton confirm-message="Leave the game?" />
    <div class="game">
      <h1 class="game-title">Stronger Twister</h1>
      <div v-if="currentPlayer" class="turn-banner">
        <div class="turn-icon"></div>
        <div>
          <h2 v-if="isMyTurn">It's your turn!</h2>
          <h2 v-else>It's {{ currentPlayer.name }}'s turn!</h2>
          <p v-if="isMyTurn">Spin the wheel!</p>

          <p v-else>Waiting for your turn...</p>
        </div>
      </div>

      <div class="spin-area">
        <div class="spin-card">
          <div class="spin-text">Spin</div>

          <div class="wheel-container">
            <div class="pointer" aria-hidden="true"></div>

            <!-- <button
          type="button"
          class="wheel"
          aria-label="Spin the wheel"
          :disabled="isSpinning"
          :style="{
            transform: `rotate(${rotation}deg)`,
            transitionDuration: `${spinDuration}ms`,
          }"
          @click="spin"
        ></button> -->
            <button
              type="button"
              class="wheel"
              :disabled="!isMyTurn || isSpinning || selectedColor !== null"
              :style="{
                transform: `rotate(${rotation}deg)`,
                transitionDuration: `${spinDuration}ms`,
              }"
              @click="spin"
            ></button>
          </div>
        </div>
      </div>

      <!-- <p v-if="selectedColor">Selected color: {{ selectedColor }}</p>

    <button
      class="deck-button"
      :disabled="isSpinning || !selectedColor"
      @click="navigateTo('/Cards')"
    >
      Deck!
    </button> -->
      <p class="selected-color">
        <template v-if="selectedColor">Selected color is: {{ selectedColor }}</template>
      </p>

      <button v-if="isHost && !isMyTurn && currentPlayer" class="deck-button" @click="skipTurn">
        Skip Turn
      </button>

      <button
        v-else-if="!cardClicked"
        class="deck-button"
        :disabled="!isMyTurn || isSpinning || !selectedColor"
        @click="handleDeckClick"
      >
        Deck!
      </button>

      <button
        v-else
        class="deck-button"
        :disabled="!isMyTurn || isSpinning || !selectedColor"
        @click="endTurn"
      >
        End Turn!
      </button>

      <section v-if="isHost && players.length > 0" class="host-roster">
        <h3>Players</h3>
        <ul class="host-roster-list">
          <li
            v-for="(player, idx) in players"
            :key="player.id"
            class="host-roster-item"
            :class="{ active: idx === currentTurnIndex }"
          >
            <span>{{ player.name }}</span>
            <button
              v-if="!player.isTeacher"
              type="button"
              class="host-remove-btn"
              :aria-label="`Remove ${player.name}`"
              @click="removePlayer(player.id)"
            >
              ×
            </button>
          </li>
        </ul>
      </section>
    </div>
  </main>
</template>

<style scoped>
  /* Full-screen background; grows naturally when host roster is visible */
  .game-container {
    width: 100%;
    min-height: 100vh;
    min-height: 100dvh;
    background-color: #fffbd6;
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 3.5rem 1rem 2rem 1rem;
    box-sizing: border-box;
    overflow-x: hidden;
    font-family: Arial, sans-serif;
  }

  /* Centered content column */
  .game {
    /* One width cap shared by the banner, the spin card, the deck button, and the roster */
    --item-max: min(100%, 300px);
    width: 100%;
    max-width: 340px;
    margin: auto 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
  }

  /* Same title look as the other pages (they use the app font, not Arial) */
  .game-title {
    font-family: var(--font-sans);
    font-weight: 800;
    color: #111111;
    letter-spacing: -0.5px;
    font-size: clamp(1.75rem, 8vw, 2.5rem);
    line-height: 1.15;
    margin: 0 0 clamp(10px, 2.5dvh, 22px) 0;
  }

  /*
   * Keeps a comfortable minimum height so adding the host roster never squishes
   * the wheel, while still scaling smoothly on larger screens.
   */
  .spin-area {
    width: 100%;
    height: clamp(230px, 40dvh, 360px);
    container-type: size;
    display: flex;
    align-items: center;
    justify-content: center;
    margin-bottom: clamp(10px, 2dvh, 20px);
  }

  /* White card; everything inside is sized in % of its width (cqi) */
  .spin-card {
    width: min(var(--item-max), calc(100cqw - 8px), calc((100cqh - 8px) / 1.32));
    container-type: inline-size;
    padding-bottom: 8cqi;

    background-color: white;
    border-radius: 18px;

    box-shadow: 7px 5px 0px #222;

    display: flex;
    flex-direction: column;
    align-items: center;
  }

  .spin-text {
    font-size: 20cqi;
    line-height: 1.15;
    font-weight: bold;
    margin-top: 5cqi;
    margin-bottom: 6cqi;
  }

  /* Wheel + pointer */
  .wheel-container {
    position: relative;
    width: 85cqi;
    aspect-ratio: 1;
    cursor: pointer;
  }

  /* Color wheel */
  .wheel {
    display: block;
    box-sizing: border-box;
    width: 100%;
    height: 100%;
    padding: 0;
    border: 1px solid black;
    border-radius: 50%;
    cursor: pointer;

    background: conic-gradient(
      #4d9bf5 0deg 90deg,
      #f7f522 90deg 180deg,
      #e52e32 180deg 270deg,
      #7774d9 270deg 360deg
    );
    transition-property: transform;
    transition-timing-function: ease-out;
  }
  /* disabled state for the wheel */
  .wheel:disabled {
    cursor: not-allowed;
    opacity: 0.7;
  }
  /* Pointer: sized in % of the wheel so it scales with it */
  .pointer {
    position: absolute;
    top: -5.5%;
    left: 50%;
    transform: translateX(-50%);
    z-index: 2;
    pointer-events: none;

    width: 12.5%;
    height: 11%;
    background: black;
    clip-path: polygon(0 0, 100% 0, 50% 100%);
  }

  /* spinning
  .spinning {
    animation: spin 2s ease-out;
  }

  @keyframes spin {
    from {
      transform: rotate(0deg);
    }

    to {
      transform: rotate(1440deg);
    }
  } */

  /* Deck button */
  .deck-button {
    width: 100%;
    max-width: var(--item-max);
    height: clamp(3.5rem, 11dvh, 115px);
    flex-shrink: 0;

    border: none;
    border-radius: 25px;

    background-color: white;

    font-size: 28px;
    font-weight: bold;

    cursor: pointer;
  }

  .deck-button:hover {
    background-color: #eeeeee;
  }

  /* Turn banner */

  .turn-banner {
    width: 100%;
    max-width: var(--item-max);
    box-sizing: border-box;
    padding: clamp(8px, 2dvh, 16px) 12px;
    margin-bottom: clamp(10px, 2.5dvh, 22px);

    background-color: #ffffff;
    border: 2px solid #222;
    border-radius: 18px;

    box-shadow: 5px 4px 0px #222;

    text-align: center;
  }

  .selected-color {
    min-height: 1.5em;
    margin: 0 0 clamp(6px, 1.5dvh, 12px) 0;
  }

  .turn-banner h2 {
    font-size: 20px;
    font-weight: 900;
    margin: 0;
    color: #222;
    letter-spacing: 0.5px;
  }

  .host-roster {
    width: 100%;
    max-width: var(--item-max);
    box-sizing: border-box;
    margin-top: 20px;
    padding: 12px;
    background-color: #ffffff;
    border: 2px solid #222;
    border-radius: 16px;
    box-shadow: 5px 4px 0px #222;
    text-align: left;
  }

  .host-roster h3 {
    margin: 0 0 8px 0;
    font-size: 14px;
    font-weight: 800;
    color: #222;
  }

  .host-roster-list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .host-roster-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 6px 10px;
    border-radius: 9999px;
    background-color: #f7f7f7;
    font-size: 14px;
    font-weight: 600;
    color: #222;
  }

  .host-roster-item.active {
    background-color: #efeeff;
    color: #5b57c5;
  }

  .host-remove-btn {
    width: 22px;
    height: 22px;
    border: none;
    border-radius: 50%;
    background-color: #ffffff;
    color: #7b78d4;
    font-size: 16px;
    font-weight: 700;
    line-height: 1;
    cursor: pointer;
    display: grid;
    place-items: center;
  }

  .host-remove-btn:hover {
    background-color: #e52e32;
    color: #ffffff;
  }

  @media (min-width: 768px) {
    .game-container {
      padding: 4rem 2rem 3rem 2rem;
    }

    .game {
      --item-max: 360px;
      max-width: 480px;
    }

    .game-title {
      font-size: 3rem;
    }

    .spin-area {
      height: clamp(280px, 44dvh, 440px);
    }

    .deck-button {
      height: clamp(3.5rem, 11dvh, 110px);
      font-size: 32px;
    }
  }
</style>
