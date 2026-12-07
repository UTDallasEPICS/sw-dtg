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
  import { ref, watch } from 'vue'
  import { cardsFor } from '#shared/decks'

  const route = useRoute()

  function closeCard() {
    isFlipped.value = false
    return navigateTo({
      path: '/gamepage',
      query: {
        pin: route.query.pin,
        ...(route.query.name ? { name: route.query.name } : {}),
      },
    })
  }

  /*
 I just put yellow as a placeholder, once the spinner is finished, this is where the selected color will go.
 */
  const selectedColor = useState('selectedColor', () => null)

  // Set by the game page from the room's deck selection
  const deckIds = useState('deckIds', () => [])

  /*
This is whether the card is flipped or not. If the card is not flipped(false), then it's
the question. Else(true) = answer
 */
  const isFlipped = ref(false)

  /*
current card is the current Q/A card being displayed
 */
  const currentCard = ref({
    question: '',
    answer: '',
  })

  /*
Finds the selected card color, then looks into the selected decks for Q/As corresponding to that color, and randomly
selects one.
 */
  function getRandomCard() {
    isFlipped.value = false

    if (!selectedColor.value) {
      currentCard.value = {
        question: 'Spin the wheel first to select a color.',
        answer: 'Return to the game page and spin the wheel.',
      }
      return
    }

    const cards = cardsFor(deckIds.value, selectedColor.value)

    if (cards.length === 0) {
      currentCard.value = {
        question: 'No questions available for this color.',
        answer: 'Please add questions to this color.',
      }
      return
    }
    //pick a random question
    const randomIndex = Math.floor(Math.random() * cards.length)

    //always start a new card on the question side
    currentCard.value = cards[randomIndex]
  }

  /*
flips the card around(presents the answer to the question on the card)
 */
  function flipCard() {
    isFlipped.value = !isFlipped.value
  }

  /*
load a card when the page opens
 */
  watch(selectedColor, getRandomCard, { immediate: true })
</script>

<style scoped>
  .card-page {
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 100vh;
    background-color: fffbd6;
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

  .card-container {
    width: 250px;
    height: 400px;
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
  .card h2 {
    margin-bottom: 20px;
  }

  .card p {
    font-size: 20px;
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
