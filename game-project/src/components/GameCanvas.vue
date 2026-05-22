<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import {
  CANVAS_W, CANVAS_H, TABLE_W, TABLE_H,
  LEFT, RIGHT, TOP, BOTTOM,
  CUSHION_WIDTH, POCKET_RADIUS, BALL_RADIUS,
  POCKETS, isStripe,
} from '../game/constants.js'

const props = defineProps({
  engine: Object,
  state: Object,
})

const canvasRef = ref(null)
let ctx = null
let animFrameId = null
let isDragging = false
let wasDragging = false
let powerCharge = 0
let powerDirection = 1
let mouseX = 0
let mouseY = 0
let stickRaise = 0

function resize() {
  const canvas = canvasRef.value
  if (!canvas) return
  const container = canvas.parentElement
  const maxW = Math.min(container.clientWidth, 900)
  const scale = maxW / CANVAS_W
  canvas.style.width = `${CANVAS_W * scale}px`
  canvas.style.height = `${CANVAS_H * scale}px`
}

onMounted(() => {
  const canvas = canvasRef.value
  ctx = canvas.getContext('2d')
  resize()
  window.addEventListener('resize', resize)
  gameLoop()
})

onUnmounted(() => {
  window.removeEventListener('resize', resize)
  if (animFrameId) cancelAnimationFrame(animFrameId)
})

function gameLoop() {
  if (props.engine && props.state && props.state.gamePhase === 'shooting') {
    props.engine.update()
  }

  const targetRaise = isDragging ? 1 : 0
  stickRaise += (targetRaise - stickRaise) * 0.12

  render()
  animFrameId = requestAnimationFrame(gameLoop)
}

function getTableCoords(clientX, clientY) {
  const canvas = canvasRef.value
  const rect = canvas.getBoundingClientRect()
  return {
    x: (clientX - rect.left) * (CANVAS_W / rect.width),
    y: (clientY - rect.top) * (CANVAS_H / rect.height),
  }
}

function handleMouseMove(e) {
  const pos = getTableCoords(e.clientX, e.clientY)
  mouseX = pos.x
  mouseY = pos.y
}

function handleMouseDown(e) {
  if (e.button !== 0) return
  if (!props.engine || !props.state) return
  const state = props.state

  if (state.gamePhase === 'placing') {
    const pos = getTableCoords(e.clientX, e.clientY)
    props.engine.placeCueBall(pos.x, pos.y)
    return
  }

  if (state.gamePhase === 'aiming' && !state.gameOver) {
    isDragging = true
    powerCharge = 0
    powerDirection = 1
  }
}

function handleMouseUp(e) {
  if (e.button !== 0) return
  if (!isDragging) return
  isDragging = false
  if (props.engine && props.state && props.state.gamePhase === 'aiming') {
    const aimAngle = getAimAngle()
    if (aimAngle !== null) {
      props.engine.aimAngle = aimAngle
      props.engine.shootPower = powerCharge
      props.engine.shoot(powerCharge, aimAngle)
    }
  }
  powerCharge = 0
}

function handleMouseLeave() {
  isDragging = false
  powerCharge = 0
}

function getAimAngle() {
  const state = props.state
  if (!state) return null
  const cue = state.balls.find(b => b.isCue)
  if (!cue || !cue.active) return null

  const dx = mouseX - cue.x
  const dy = mouseY - cue.y
  if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return null
  return Math.atan2(dy, dx)
}

function render() {
  if (!ctx || !canvasRef.value) return
  const state = props.state
  if (!state) return

  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H)

  drawTable()
  drawCushions()
  drawPockets()

  if (state.gamePhase === 'placing') {
    drawPlacementGuide()
  }

  let cueBall = null
  for (const ball of state.balls) {
    if (ball.isCue) cueBall = ball
    if (ball.active) {
      if (ball.moving) {
        ball.rotation += ball.speed * 0.04
      }
      drawBall(ball)
    }
  }

  if (state.gamePhase === 'aiming' && cueBall && cueBall.active && !state.gameOver) {
    const isAiTurn = props.engine && props.engine.aiPlayer && state.currentPlayer === 1
    let angle
    if (isAiTurn && props.engine) {
      angle = props.engine.aimAngle
    } else {
      angle = getAimAngle()
    }
    if (angle !== null) {
      drawAimLine(cueBall, angle)
      drawCueStick(cueBall, angle)
      if (isDragging) {
        powerCharge = Math.min(1, Math.max(0, powerCharge))
        drawPowerMeter(cueBall, angle)
      }
    }
  }

  if (state.scorePopups && state.scorePopups.length > 0) {
    drawScorePopups(state)
  }

  if (state.gameOver) {
    drawGameOver(state)
  }
}

function drawTable() {
  ctx.fillStyle = '#0a5e0a'
  ctx.fillRect(LEFT, TOP, TABLE_W, TABLE_H)

  ctx.fillStyle = '#0d7a0d'
  for (let i = 0; i < TABLE_W; i += 8) {
    for (let j = 0; j < TABLE_H; j += 8) {
      if ((i + j) % 16 === 0) {
        ctx.fillRect(LEFT + i, TOP + j, 4, 4)
      }
    }
  }
}

function drawCushions() {
  ctx.fillStyle = '#1a5c1a'

  ctx.fillRect(0, 0, CANVAS_W, TOP)
  ctx.fillRect(0, BOTTOM, CANVAS_W, CUSHION_WIDTH)
  ctx.fillRect(0, TOP, LEFT, TABLE_H)
  ctx.fillRect(RIGHT, TOP, CUSHION_WIDTH, TABLE_H)

  ctx.strokeStyle = '#0a3d0a'
  ctx.lineWidth = 2
  ctx.strokeRect(LEFT, TOP, TABLE_W, TABLE_H)

  const innerPad = 4
  ctx.strokeStyle = '#2a7a2a'
  ctx.lineWidth = 1
  ctx.strokeRect(LEFT + innerPad, TOP + innerPad, TABLE_W - innerPad * 2, TABLE_H - innerPad * 2)

  const midW = 42

  ctx.fillStyle = '#1a5c1a'
  ctx.fillRect(LEFT + TABLE_W / 2 - midW / 2, TOP - 4, midW, 8)
  ctx.fillRect(LEFT + TABLE_W / 2 - midW / 2, BOTTOM - 4, midW, 8)

  ctx.fillStyle = '#145214'
  ctx.fillRect(LEFT + TABLE_W / 2 - midW / 2 + 4, TOP - 2, midW - 8, 4)
  ctx.fillRect(LEFT + TABLE_W / 2 - midW / 2 + 4, BOTTOM - 2, midW - 8, 4)

  const cornerCut = 18
  ctx.fillStyle = '#0a5e0a'
  const corners = [[LEFT, TOP], [RIGHT, TOP], [LEFT, BOTTOM], [RIGHT, BOTTOM]]
  for (const [cx, cy] of corners) {
    ctx.beginPath()
    ctx.arc(cx, cy, cornerCut, 0, Math.PI * 2)
    ctx.fill()
  }
}

function drawPockets() {
  for (const pocket of POCKETS) {
    const grad = ctx.createRadialGradient(
      pocket.x, pocket.y, 2,
      pocket.x, pocket.y, POCKET_RADIUS
    )
    grad.addColorStop(0, '#1a1a1a')
    grad.addColorStop(0.7, '#0a0a0a')
    grad.addColorStop(1, '#2a2a2a')
    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.arc(pocket.x, pocket.y, POCKET_RADIUS, 0, Math.PI * 2)
    ctx.fill()

    ctx.strokeStyle = '#3a3a3a'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.arc(pocket.x, pocket.y, POCKET_RADIUS - 1, 0, Math.PI * 2)
    ctx.stroke()
  }
}

function drawBall(ball) {
  if (!ball.active) return
  const { x, y, radius, number, rotation } = ball
  const color = ball.color

  ctx.save()

  const grad = ctx.createRadialGradient(x - radius * 0.3, y - radius * 0.3, 1, x, y, radius)
  grad.addColorStop(0, lightenColor(color, 40))
  grad.addColorStop(0.7, color)
  grad.addColorStop(1, darkenColor(color, 30))
  ctx.fillStyle = grad
  ctx.beginPath()
  ctx.arc(x, y, radius, 0, Math.PI * 2)
  ctx.fill()

  ctx.strokeStyle = 'rgba(255,255,255,0.3)'
  ctx.lineWidth = 0.5
  ctx.stroke()
  ctx.restore()

  if (number === 0) return

  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(rotation)

  if (isStripe(number)) {
    ctx.save()
    ctx.beginPath()
    ctx.arc(0, 0, radius, 0, Math.PI * 2)
    ctx.clip()
    ctx.fillStyle = 'rgba(255,255,255,0.85)'
    ctx.fillRect(-radius, -radius * 0.45, radius * 2, radius * 0.9)
    ctx.restore()
  }

  ctx.fillStyle = '#fff'
  ctx.strokeStyle = 'rgba(0,0,0,0.4)'
  ctx.lineWidth = 1
  const textR = radius * 0.5
  ctx.beginPath()
  ctx.arc(0, 0, textR, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()

  ctx.fillStyle = '#000'
  ctx.font = `bold ${radius * 0.75}px Arial`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(number, 0, 0.5)

  ctx.restore()
}

function drawAimLine(cueBall, angle) {
  ctx.save()
  ctx.setLineDash([4, 6])
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)'
  ctx.lineWidth = 1

  const len = 400
  const endX = cueBall.x + Math.cos(angle) * len
  const endY = cueBall.y + Math.sin(angle) * len

  ctx.beginPath()
  ctx.moveTo(cueBall.x, cueBall.y)
  ctx.lineTo(endX, endY)
  ctx.stroke()
  ctx.restore()
}

function drawCueStick(cueBall, angle) {
  ctx.save()
  const stickLen = 220
  const tipWidth = 2.5
  const buttWidth = 7
  const offset = BALL_RADIUS + 3

  const raiseShift = (1 - stickRaise) * 22
  const perpX = -Math.sin(angle)
  const perpY = Math.cos(angle)

  const tipX = cueBall.x - Math.cos(angle) * offset + perpX * raiseShift
  const tipY = cueBall.y - Math.sin(angle) * offset + perpY * raiseShift
  const buttX = tipX - Math.cos(angle) * stickLen + perpX * raiseShift * 1.5
  const buttY = tipY - Math.sin(angle) * stickLen + perpY * raiseShift * 1.5

  ctx.beginPath()
  ctx.moveTo(tipX + perpX * tipWidth, tipY + perpY * tipWidth)
  ctx.lineTo(tipX - perpX * tipWidth, tipY - perpY * tipWidth)
  ctx.lineTo(buttX - perpX * buttWidth, buttY - perpY * buttWidth)
  ctx.lineTo(buttX + perpX * buttWidth, buttY + perpY * buttWidth)
  ctx.closePath()

  const grad = ctx.createLinearGradient(
    buttX - perpX * buttWidth, buttY - perpY * buttWidth,
    buttX + perpX * buttWidth, buttY + perpY * buttWidth
  )
  grad.addColorStop(0, '#5C3D0E')
  grad.addColorStop(0.15, '#8B6914')
  grad.addColorStop(0.3, '#C49A3C')
  grad.addColorStop(0.5, '#D4A843')
  grad.addColorStop(0.7, '#C49A3C')
  grad.addColorStop(0.85, '#8B6914')
  grad.addColorStop(1, '#5C3D0E')
  ctx.fillStyle = grad
  ctx.fill()
  ctx.strokeStyle = '#3D2808'
  ctx.lineWidth = 0.5
  ctx.stroke()

  ctx.restore()
}

function drawPowerMeter(cueBall, angle) {
  if (!isDragging) return
  powerCharge += 0.015 * powerDirection
  if (powerCharge >= 1) powerDirection = -1
  if (powerCharge <= 0) powerDirection = 1

  ctx.save()
  const barX = cueBall.x - 40
  const barY = cueBall.y + BALL_RADIUS + 20
  const barW = 80
  const barH = 10
  const r = 4

  ctx.fillStyle = 'rgba(0,0,0,0.6)'
  roundRect(ctx, barX - 2, barY - 2, barW + 4, barH + 4, r)
  ctx.fill()

  const fillW = barW * powerCharge
  const grad = ctx.createLinearGradient(barX, barY, barX + barW, barY)
  grad.addColorStop(0, '#4CAF50')
  grad.addColorStop(0.5, '#FFEB3B')
  grad.addColorStop(1, '#F44336')
  ctx.fillStyle = grad
  if (fillW > 0) {
    roundRect(ctx, barX, barY, fillW, barH, r)
    ctx.fill()
  }

  ctx.fillStyle = 'rgba(255,255,255,0.8)'
  ctx.font = '10px Arial'
  ctx.textAlign = 'center'
  ctx.fillText('POWER', barX + barW / 2, barY + barH + 14)
  ctx.restore()
}

function roundRect(context, x, y, w, h, radius) {
  const r = Math.min(radius, w / 2, h / 2)
  context.beginPath()
  context.moveTo(x + r, y)
  context.lineTo(x + w - r, y)
  context.arcTo(x + w, y, x + w, y + r, r)
  context.lineTo(x + w, y + h - r)
  context.arcTo(x + w, y + h, x + w - r, y + h, r)
  context.lineTo(x + r, y + h)
  context.arcTo(x, y + h, x, y + h - r, r)
  context.lineTo(x, y + r)
  context.arcTo(x, y, x + r, y, r)
  context.closePath()
}

function drawPlacementGuide() {
  ctx.save()
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)'
  ctx.lineWidth = 1
  ctx.setLineDash([4, 4])
  ctx.beginPath()
  ctx.arc(mouseX, mouseY, BALL_RADIUS, 0, Math.PI * 2)
  ctx.stroke()
  ctx.fillStyle = 'rgba(255, 255, 255, 0.05)'
  ctx.fill()
  ctx.restore()
}

function drawScorePopups(state) {
  const now = Date.now()
  const duration = 1500
  ctx.save()
  for (const popup of state.scorePopups) {
    const elapsed = now - popup.time
    if (elapsed >= duration) continue
    const progress = elapsed / duration
    const alpha = 1 - progress
    const yOffset = -progress * 40

    ctx.globalAlpha = alpha
    ctx.fillStyle = '#ffd700'
    ctx.font = 'bold 22px Arial'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.shadowColor = 'rgba(0,0,0,0.8)'
    ctx.shadowBlur = 8
    ctx.fillText(popup.text, popup.x, popup.y + yOffset)
  }
  ctx.restore()
}

function drawGameOver(state) {
  ctx.save()
  ctx.fillStyle = 'rgba(0, 0, 0, 0.5)'
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H)

  ctx.fillStyle = '#ffd700'
  ctx.font = 'bold 42px Georgia, serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.shadowColor = 'rgba(0,0,0,0.5)'
  ctx.shadowBlur = 20
  const name = state.winner !== null ? state.players[state.winner] : ''
  ctx.fillText(`${name} Wins!`, CANVAS_W / 2, CANVAS_H / 2 - 10)
  ctx.restore()
}

function lightenColor(hex, amount) {
  const num = parseInt(hex.replace('#', ''), 16)
  const r = Math.min(255, (num >> 16) + amount)
  const g = Math.min(255, ((num >> 8) & 0x00FF) + amount)
  const b = Math.min(255, (num & 0x0000FF) + amount)
  return `rgb(${r},${g},${b})`
}

function darkenColor(hex, amount) {
  const num = parseInt(hex.replace('#', ''), 16)
  const r = Math.max(0, (num >> 16) - amount)
  const g = Math.max(0, ((num >> 8) & 0x00FF) - amount)
  const b = Math.max(0, (num & 0x0000FF) - amount)
  return `rgb(${r},${g},${b})`
}
</script>

<template>
  <div class="canvas-wrapper">
    <canvas
      ref="canvasRef"
      :width="CANVAS_W"
      :height="CANVAS_H"
      @mousemove="handleMouseMove"
      @mousedown="handleMouseDown"
      @mouseup="handleMouseUp"
      @mouseleave="handleMouseLeave"
    ></canvas>
  </div>
</template>

<style scoped>
.canvas-wrapper {
  display: flex;
  justify-content: center;
  align-items: center;
  width: 100%;
}

canvas {
  border-radius: 6px;
  cursor: crosshair;
  box-shadow:
    0 0 0 4px #3a2010,
    0 0 0 8px #2a1a0a,
    0 10px 40px rgba(0, 0, 0, 0.6);
  display: block;
}
</style>
