<template>
  <div class="card-page">
    <div class="card-container" :class="{ flipped: isFlipped }" @click="flipCard">
      <div class="card" :class="selectedColor">
        <div class="card-front" :aria-hidden="isFlipped">
          <button
            type="button"
            class="close-card"
            aria-label="Close card and return to the spinner"
            :tabindex="isFlipped ? -1 : 0"
            @click.stop="closeCard"
          >
            <span aria-hidden="true">×</span>
          </button>
          <h2>Question</h2>
          <p>{{ currentCard.question }}</p>
        </div>

        <div class="card-back" :aria-hidden="!isFlipped">
          <button
            type="button"
            class="close-card"
            aria-label="Close card and return to the spinner"
            :tabindex="isFlipped ? 0 : -1"
            @click.stop="closeCard"
          >
            <span aria-hidden="true">×</span>
          </button>
          <h2>Answer</h2>
          <p>{{ currentCard.answer }}</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
  import { ref, computed, watch, onMounted, onUnmounted } from 'vue'

  const route = useRoute()
  const { $socket: socket } = useNuxtApp()

  // Drawn by the server when the wheel was spun
  const { selectedColor, currentCard: drawnCard, setSpin } = useSpinState()
  const cardClicked = useState('cardClicked', () => false)

  const roomPin = computed(() => {
    const pin = route.query.pin
    return typeof pin === 'string' ? pin : pin?.[0] || ''
  })

  const playerName = computed(() => {
    const qName = route.query.name
    if (typeof qName === 'string' && qName) return qName
    if (roomPin.value && typeof window !== 'undefined') {
      return sessionStorage.getItem(`player_name_${roomPin.value}`) || ''
    }
    return ''
  })

  function closeCard() {
    isFlipped.value = false
    return navigateTo({
      path: '/gamepage',
      query: {
        pin: roomPin.value,
        ...(playerName.value ? { name: playerName.value } : {}),
      },
    })
  }

  /*
This is whether the card is flipped or not. If the card is not flipped(false), then it's
the question. Else(true) = answer
 */
  const isFlipped = ref(false)

  /*
current card is the current Q/A card being displayed
 */
  const currentCard = computed(() => {
    if (drawnCard.value) return drawnCard.value

    if (!selectedColor.value) {
      return {
        question: 'Spin the wheel first to select a color.',
        answer: 'Return to the game page and spin the wheel.',
      }
    }

    return {
      question: 'No questions available for this color.',
      answer: 'Please add questions to this color.',
    }
  })

  //always start a new card on the question side
  watch(drawnCard, () => (isFlipped.value = false))

  /*
flips the card around(presents the answer to the question on the card)
 */
  function flipCard() {
    isFlipped.value = !isFlipped.value
  }

  function kickToJoin(message = 'You have been removed from the game by the teacher.') {
    if (roomPin.value && typeof window !== 'undefined') {
      sessionStorage.removeItem(`player_name_${roomPin.value}`)
    }
    setSpin()
    cardClicked.value = false
    alert(message)
    navigateTo('/player/join')
  }

  /*
ask the server for this turn's card, so a reload shows the same one
 */
  function syncGameState() {
    const hostToken =
      roomPin.value && typeof window !== 'undefined'
        ? sessionStorage.getItem(`host_token_${roomPin.value}`) || undefined
        : undefined

    socket.emit('GET_GAME_STATE', {
      pin: roomPin.value,
      name: playerName.value,
      hostToken,
    })
  }

  function handleGameState(data) {
    if (!data.isHost && playerName.value) {
      const stillInRoom = data.players?.some(
        (p) => p.name.toLowerCase() === playerName.value.trim().toLowerCase()
      )
      if (!stillInRoom) {
        kickToJoin()
        return
      }
    }
    setSpin(data.currentColor, data.currentCard)
  }

  function handlePlayerRemoved(data) {
    const matchesMe =
      data.playerId === socket.id ||
      (!!playerName.value &&
        data.playerName.toLowerCase() === playerName.value.trim().toLowerCase())

    if (matchesMe) {
      kickToJoin()
    }
  }

  onMounted(() => {
    socket.on('GAME_STATE', handleGameState)
    socket.on('PLAYER_REMOVED', handlePlayerRemoved)
    socket.on('connect', syncGameState)
    syncGameState()
  })

  onUnmounted(() => {
    socket.off('GAME_STATE', handleGameState)
    socket.off('PLAYER_REMOVED', handlePlayerRemoved)
    socket.off('connect', syncGameState)
  })
</script>

<style scoped>
  .card-page {
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 100vh;
    min-height: 100dvh;
    padding: 1.5rem;
    box-sizing: border-box;
    background-color: #fffbd6;
  }
  .card-wrapper {
    position: relative;
  }

  .close-card {
    position: absolute;
    top: 12px;
    right: 12px;
    z-index: 2;

    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    padding: 0; /* Overrides the general button padding */
    border: 0;
    border-radius: 50%;

    background: white;
    color: #222;
    cursor: pointer;
  }

  .close-card span {
    font-family: Arial, sans-serif;
    font-size: 28px;
    line-height: 1;
  }

  .close-card:hover {
    background: #eee;
  }

  .close-card:focus-visible {
    outline: 3px solid #cc1a1a;
    outline-offset: 2px;
  }

  /* Grows with the screen; the vh term keeps it inside short screens */
  .card-container {
    width: min(80vw, 360px, 55dvh);
    aspect-ratio: 5 / 8;
    height: auto;
    position: relative;
    perspective: 1000px;
    cursor: pointer;
  }

  .card {
    width: 100%;
    height: 100%;

    border: 3px solid black;
    border-radius: 25px;
    padding: 30px;

    position: relative;

    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;

    text-align: center;

    box-sizing: border-box;

    transition: transform 0.6s;
    transform-style: preserve-3d;
  }

  .card-container.flipped .card {
    transform: rotateY(180deg);
  }

  /* Card colors */

  .card.yellow {
    background-color: #f7f338;
  }

  .card.green {
    background-color: #4d9bf5;
  }

  .card.blue {
    background-color: #4d9bf5;
  }

  .card.red {
    background-color: #e52e32;
  }

  .card.purple {
    background-color: #7774d9;
  }

  /* background: conic-gradient(
    #f7f522 90deg 180deg, dk wat this is lol
  ); */

  .card-front,
  .card-back {
    position: absolute;
    top: 0;
    left: 0;

    width: 100%;
    height: 100%;

    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;

    padding: 3.5rem 1.25rem;
    box-sizing: border-box;
    border-radius: 30px;

    backface-visibility: hidden;
    -webkit-backface-visibility: hidden;
  }

  .card-front {
    background: inherit;
  }
  .card-back {
    background: inherit;
    transform: rotateY(180deg);
  }
  /* White text with a dark outline reads on every card color; yellow is light enough for plain dark text */
  .card {
    color: #ffffff;
  }

  .card h2 {
    text-shadow:
      -2px -2px 0 #111,
      2px -2px 0 #111,
      -2px 2px 0 #111,
      2px 2px 0 #111,
      0 2px 0 #111,
      0 -2px 0 #111,
      2px 0 0 #111,
      -2px 0 0 #111;
  }

  .card p {
    font-weight: 700;
    text-shadow:
      -1.5px -1.5px 0 #111,
      1.5px -1.5px 0 #111,
      -1.5px 1.5px 0 #111,
      1.5px 1.5px 0 #111,
      0 1.5px 0 #111,
      0 -1.5px 0 #111,
      1.5px 0 0 #111,
      -1.5px 0 0 #111;
  }

  .card.yellow {
    color: #111111;
  }

  .card.yellow h2,
  .card.yellow p {
    text-shadow: none;
  }

  .card h2 {
    font-weight: 800;
    font-size: clamp(1.5rem, 3.5vw, 2rem);
    margin-bottom: 20px;
  }

  .card p {
    font-size: clamp(1.1rem, 2.5vw, 1.5rem);
  }

  button {
    padding: 10px 20px;
    font-size: 16px;
    cursor: pointer;
  }

  /* button for user to move on */
  button {
    padding: 10px 20px;
    font-size: 16px;
    cursor: pointer;
  }
</style>
