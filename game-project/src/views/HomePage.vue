<script setup>
import { useRouter } from 'vue-router'

const router = useRouter()

function startGame(mode, difficulty) {
  const params = { mode }
  if (difficulty) params.difficulty = difficulty
  router.push({ name: 'Game', params })
}
</script>

<template>
  <div class="home">
    <div class="home-content">
      <div class="title-section">
        <h1 class="title">JONATHAN'S BILLIARDS😂</h1>
        <p class="subtitle">Classic 8-Ball Pool</p>
      </div>
      <div class="menu">
        <div class="menu-group">
          <div class="group-label">Play vs AI</div>
          <div class="group-btns">
            <button class="menu-btn difficulty-btn" @click="startGame('ai', 'easy')">Easy</button>
            <button class="menu-btn difficulty-btn" @click="startGame('ai', 'medium')">Medium</button>
            <button class="menu-btn difficulty-btn" @click="startGame('ai', 'hard')">Hard</button>
          </div>
        </div>
        <button class="menu-btn" @click="startGame('friend')">
          <span class="btn-icon">&#9786;</span>
          Play vs Friend
        </button>
      </div>
      <div class="footer-text">
        <p>Click and drag to aim &middot; Release to shoot</p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.home {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: radial-gradient(ellipse at center, #1b3a1b 0%, #0a1a0a 70%, #050d05 100%);
  position: relative;
  overflow: hidden;
}

.home::before {
  content: '';
  position: absolute;
  top: -50%;
  left: -50%;
  width: 200%;
  height: 200%;
  background: radial-gradient(circle at 30% 40%, rgba(34, 139, 34, 0.08) 0%, transparent 60%),
              radial-gradient(circle at 70% 60%, rgba(0, 100, 0, 0.06) 0%, transparent 50%);
  animation: shimmer 12s ease-in-out infinite alternate;
}

@keyframes shimmer {
  0% { transform: translate(0, 0); }
  100% { transform: translate(-2%, -1%); }
}

.home-content {
  text-align: center;
  z-index: 1;
  padding: 40px;
}

.title-section {
  margin-bottom: 60px;
}

.title {
  font-size: 72px;
  font-weight: 700;
  color: #d4af37;
  letter-spacing: 12px;
  text-shadow: 0 0 40px rgba(212, 175, 55, 0.3), 0 4px 8px rgba(0, 0, 0, 0.5);
  margin: 0;
  font-family: 'Georgia', serif;
}

.subtitle {
  font-size: 18px;
  color: #8bc34a;
  letter-spacing: 4px;
  margin-top: 12px;
  text-transform: uppercase;
  opacity: 0.8;
}

.menu {
  display: flex;
  flex-direction: column;
  gap: 20px;
  align-items: center;
}

.menu-group {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
}

.group-label {
  color: #8bc34a;
  font-size: 13px;
  text-transform: uppercase;
  letter-spacing: 3px;
  opacity: 0.7;
}

.group-btns {
  display: flex;
  gap: 10px;
}

.menu-btn {
  width: 320px;
  padding: 18px 40px;
  font-size: 20px;
  font-weight: 600;
  color: #fff;
  background: linear-gradient(135deg, #2e7d32, #1b5e20);
  border: 2px solid #d4af37;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s ease;
  letter-spacing: 2px;
  text-transform: uppercase;
  font-family: 'Georgia', serif;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
}

.menu-btn:hover {
  background: linear-gradient(135deg, #388e3c, #2e7d32);
  transform: translateY(-2px);
  box-shadow: 0 8px 30px rgba(212, 175, 55, 0.25);
  border-color: #ffd700;
}

.menu-btn:active {
  transform: translateY(0);
}

.difficulty-btn {
  width: 100px;
  padding: 12px 16px;
  font-size: 15px;
}

.btn-icon {
  font-size: 24px;
}

.footer-text {
  margin-top: 60px;
  color: #558b2f;
  font-size: 14px;
  letter-spacing: 1px;
  opacity: 0.6;
}
</style>
