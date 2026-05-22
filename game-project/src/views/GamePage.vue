<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import GameCanvas from '../components/GameCanvas.vue'
import GameEngine from '../game/GameEngine.js'
import AudioManager from '../game/AudioManager.js'

const SOLID_COLORS = {
  1: '#FDD835', 2: '#1565C0', 3: '#E53935',
  4: '#7B1FA2', 5: '#FB8C00', 6: '#2E7D32', 7: '#8D1B1B',
}
const STRIPE_COLORS = {
  9: '#FDD835', 10: '#1565C0', 11: '#E53935',
  12: '#7B1FA2', 13: '#FB8C00', 14: '#2E7D32', 15: '#8D1B1B',
}
const EIGHT_COLOR = '#212121'

const SOLID_NUMBERS = [1, 2, 3, 4, 5, 6, 7]
const STRIPE_NUMBERS = [9, 10, 11, 12, 13, 14, 15]

const route = useRoute()
const router = useRouter()
const gameEngine = ref(null)
const gameState = ref(null)

onMounted(() => {
  const mode = route.params.mode
  const engine = new GameEngine((state) => {
    gameState.value = { ...state }
  })
  const audio = new AudioManager()
  engine.setAudio(audio)
  audio.startMusic()
  gameEngine.value = engine
  const difficulty = route.params.difficulty || 'medium'
  engine.init(mode === 'ai' ? 'ai' : 'friend', difficulty)
})

onUnmounted(() => {
  const engine = gameEngine.value
  if (engine) {
    if (engine.audio) engine.audio.stopMusic()
    engine.destroy()
  }
})

function goHome() {
  if (gameEngine.value) {
    gameEngine.value.destroy()
  }
  router.push({ name: 'Home' })
}

function isBallPocketed(ballNumber) {
  if (!gameState.value) return false
  const ball = gameState.value.balls.find(b => b.number === ballNumber)
  return ball ? ball.pocketed : true
}

function getBallColor(num) {
  return SOLID_COLORS[num] || STRIPE_COLORS[num] || EIGHT_COLOR
}

function isStripe(num) {
  return num >= 9 && num <= 15
}
</script>

<template>
  <div class="game-page">
    <div class="game-header">
      <button class="back-btn" @click="goHome">&#8592; Menu</button>

      <div class="player-info" v-if="gameState">
        <div class="player-side" :class="{ active: gameState.currentPlayer === 0, winner: gameState.winner === 0 }">
          <div class="player-name">{{ gameState.players[0] }}</div>
          <div class="player-score">{{ gameState.scores ? gameState.scores[0] : 0 }}</div>
          <div class="player-label" v-if="gameState.groupAssignment[0]" :class="gameState.groupAssignment[0]">
            {{ gameState.groupAssignment[0] }}
          </div>
          <div class="player-label open" v-else>?</div>
          <div class="ball-row" v-if="gameState.groupAssignment[0]">
            <div
              v-for="n in SOLID_NUMBERS"
              :key="n"
              class="mini-ball"
              :class="{ pocketed: gameState.groupAssignment[0] === 'solid' ? isBallPocketed(n) : isBallPocketed(n + 8) }"
              :style="{ background: gameState.groupAssignment[0] === 'solid' ? SOLID_COLORS[n] : STRIPE_COLORS[n + 8] }"
            >
              <span class="mini-num">{{ gameState.groupAssignment[0] === 'solid' ? n : n + 8 }}</span>
              <span class="stripe-bar" v-if="gameState.groupAssignment[0] === 'solid' ? false : true"></span>
            </div>
          </div>
          <div class="ball-count" v-else-if="gameState.groupAssignment[0] === null && gameState.groupAssignment[1] !== null">
            -
          </div>
        </div>

        <div class="vs">VS</div>

        <div class="player-side" :class="{ active: gameState.currentPlayer === 1, winner: gameState.winner === 1 }">
          <div class="player-name">{{ gameState.players[1] }}</div>
          <div class="player-score">{{ gameState.scores ? gameState.scores[1] : 0 }}</div>
          <div class="player-label" v-if="gameState.groupAssignment[1]" :class="gameState.groupAssignment[1]">
            {{ gameState.groupAssignment[1] }}
          </div>
          <div class="player-label open" v-else>?</div>
          <div class="ball-row" v-if="gameState.groupAssignment[1]">
            <div
              v-for="n in STRIPE_NUMBERS"
              :key="n"
              class="mini-ball stripe-ball"
              :class="{ pocketed: gameState.groupAssignment[1] === 'stripe' ? isBallPocketed(n) : isBallPocketed(n - 8) }"
              :style="{ background: gameState.groupAssignment[1] === 'stripe' ? STRIPE_COLORS[n] : SOLID_COLORS[n - 8] }"
            >
              <span class="mini-num">{{ gameState.groupAssignment[1] === 'stripe' ? n : n - 8 }}</span>
              <span class="stripe-bar" v-if="gameState.groupAssignment[1] === 'stripe'"></span>
            </div>
          </div>
          <div class="ball-count" v-else-if="gameState.groupAssignment[1] === null && gameState.groupAssignment[0] !== null">
            -
          </div>
        </div>
      </div>

      <div class="spacer"></div>
    </div>

    <div class="game-message" v-if="gameState && gameState.message">
      {{ gameState.message }}
    </div>

    <div class="canvas-container">
      <GameCanvas
        v-if="gameEngine"
        :engine="gameEngine"
        :state="gameState"
      />
    </div>

    <div class="game-footer" v-if="gameState && gameState.gameOver">
      <button class="play-again-btn" @click="goHome">Play Again</button>
    </div>
  </div>
</template>

<style scoped>
.game-page {
  min-height: 100vh;
  background: radial-gradient(ellipse at center, #1b3a1b 0%, #0a1a0a 70%, #050d05 100%);
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 6px 10px;
  box-sizing: border-box;
}

.game-header {
  width: 100%;
  max-width: 940px;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  padding: 6px 0;
  gap: 8px;
}

.back-btn {
  padding: 8px 16px;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(212, 175, 55, 0.4);
  color: #d4af37;
  border-radius: 6px;
  cursor: pointer;
  font-size: 13px;
  font-family: 'Georgia', serif;
  transition: all 0.2s;
  white-space: nowrap;
}

.back-btn:hover {
  background: rgba(212, 175, 55, 0.15);
  border-color: #d4af37;
}

.player-info {
  display: flex;
  align-items: center;
  gap: 12px;
  flex: 1;
  justify-content: center;
}

.player-side {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 6px 14px;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.04);
  border: 2px solid transparent;
  transition: all 0.3s;
  min-width: 100px;
}

.player-side.active {
  border-color: #d4af37;
  background: rgba(212, 175, 55, 0.1);
  box-shadow: 0 0 12px rgba(212, 175, 55, 0.15);
}

.player-side.winner {
  border-color: #ffd700;
  background: rgba(255, 215, 0, 0.15);
  box-shadow: 0 0 20px rgba(255, 215, 0, 0.25);
}

.player-name {
  color: #fff;
  font-size: 14px;
  font-weight: 600;
  letter-spacing: 1px;
}

.player-score {
  color: #ffd700;
  font-size: 24px;
  font-weight: 700;
  text-shadow: 0 0 10px rgba(255, 215, 0, 0.4);
  line-height: 1;
}

.player-label {
  font-size: 10px;
  text-transform: uppercase;
  letter-spacing: 2px;
  padding: 1px 8px;
  border-radius: 3px;
  font-weight: 700;
}

.player-label.solid {
  color: #90caf9;
  background: rgba(21, 101, 192, 0.2);
}

.player-label.stripe {
  color: #f48fb1;
  background: rgba(141, 27, 27, 0.2);
}

.player-label.open {
  color: #666;
  background: rgba(255, 255, 255, 0.06);
}

.ball-row {
  display: flex;
  gap: 2px;
  flex-wrap: wrap;
  justify-content: center;
}

.mini-ball {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1px solid rgba(255, 255, 255, 0.3);
  transition: all 0.3s;
}

.mini-ball.pocketed {
  opacity: 0.2;
  border-color: rgba(255, 255, 255, 0.05);
}

.mini-num {
  font-size: 7px;
  font-weight: 700;
  color: #fff;
  text-shadow: 0 0 2px rgba(0,0,0,0.8);
  z-index: 1;
}

.stripe-bar {
  position: absolute;
  top: 3px;
  left: 0;
  width: 100%;
  height: 12px;
  background: rgba(255, 255, 255, 0.35);
  border-radius: 1px;
}

.vs {
  color: #558b2f;
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 2px;
}

.spacer {
  width: 76px;
}

.game-message {
  width: 100%;
  max-width: 940px;
  text-align: center;
  color: #d4af37;
  font-size: 14px;
  padding: 4px 0 6px;
  font-family: 'Georgia', serif;
  letter-spacing: 1px;
  text-shadow: 0 0 10px rgba(212, 175, 55, 0.3);
  min-height: 28px;
}

.canvas-container {
  display: flex;
  justify-content: center;
  align-items: center;
  flex: 1;
  width: 100%;
  max-width: 940px;
}

.game-footer {
  padding: 10px 0;
}

.play-again-btn {
  padding: 12px 36px;
  font-size: 16px;
  font-weight: 600;
  color: #fff;
  background: linear-gradient(135deg, #2e7d32, #1b5e20);
  border: 2px solid #d4af37;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s;
  font-family: 'Georgia', serif;
  letter-spacing: 2px;
  text-transform: uppercase;
}

.play-again-btn:hover {
  background: linear-gradient(135deg, #388e3c, #2e7d32);
  transform: translateY(-2px);
  box-shadow: 0 8px 30px rgba(212, 175, 55, 0.25);
}
</style>
