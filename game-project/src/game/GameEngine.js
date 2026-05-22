import Ball from './Ball.js'
import Physics from './Physics.js'
import AIPlayer from './AIPlayer.js'
import {
  BALL_RADIUS, BALL_DIAMETER, MAX_POWER,
  FOOT_SPOT_X, FOOT_SPOT_Y, HEAD_SPOT_X, HEAD_SPOT_Y,
  LEFT, RIGHT, TOP, BOTTOM,
  getRackPositions,
} from './constants.js'

export default class GameEngine {
  constructor(onStateChange) {
    this.balls = []
    this.physics = new Physics()
    this.currentPlayer = 0
    this.players = []
    this.gamePhase = 'idle'
    this.groupAssignment = [null, null]
    this.pocketedThisTurn = []
    this.message = ''
    this.onStateChange = onStateChange
    this.shootPower = 0
    this.aimAngle = 0
    this.cueBallStart = { x: 0, y: 0 }
    this.isAiming = false
    this.mouseX = 0
    this.mouseY = 0
    this.aiPlayer = null
    this.aiTimer = null
    this.gameOver = false
    this.winner = null
    this.audio = null
    this.scores = [0, 0]
    this.scorePopups = []
  }

  setAudio(audio) {
    this.audio = audio
    this.physics.onBallCollision = (a, b, speed) => {
      if (this.audio) this.audio.playBallHit(speed)
    }
    this.physics.onCushionCollision = (ball, speed) => {
      if (this.audio) this.audio.playCushionHit(speed)
    }
    this.physics.onPocket = () => {
      if (this.audio) this.audio.playPocket()
    }
  }

  init(mode, difficulty = 'medium') {
    this.reset()
    if (mode === 'ai') {
      this.players = ['Player', 'AI']
      this.aiPlayer = new AIPlayer(1, difficulty)
      this.aiDifficulty = difficulty
    } else {
      this.players = ['Player 1', 'Player 2']
      this.aiPlayer = null
    }
    this.rackBalls()
    this.gamePhase = 'aiming'
    this.currentPlayer = 0
    this.message = `${this.players[0]}'s turn - Break!`
    this.notify()
  }

  reset() {
    this.balls = []
    this.currentPlayer = 0
    this.groupAssignment = [null, null]
    this.pocketedThisTurn = []
    this.gamePhase = 'idle'
    this.message = ''
    this.gameOver = false
    this.winner = null
    this.scores = [0, 0]
    this.scorePopups = []
    if (this.aiTimer) {
      clearTimeout(this.aiTimer)
      this.aiTimer = null
    }
  }

  rackBalls() {
    this.balls = []
    const cue = new Ball(HEAD_SPOT_X, HEAD_SPOT_Y, 0)
    this.balls.push(cue)

    const rack = getRackPositions()
    for (const pos of rack) {
      const bx = FOOT_SPOT_X + pos.x
      const by = FOOT_SPOT_Y + pos.y
      this.balls.push(new Ball(bx, by, pos.number))
    }
  }

  get cueBall() {
    return this.balls.find(b => b.isCue)
  }

  get activeBalls() {
    return this.balls.filter(b => b.active)
  }

  get pocketedBalls() {
    return this.balls.filter(b => b.pocketed)
  }

  get ballsMoving() {
    return this.balls.some(b => b.active && b.moving)
  }

  setAim(angle, power) {
    this.aimAngle = angle
    this.shootPower = Math.max(0, Math.min(1, power))
  }

  shoot(power, angle) {
    if (this.gamePhase !== 'aiming' || this.gameOver) return
    if (!this.cueBall || !this.cueBall.active) return

    this.gamePhase = 'shooting'
    this.pocketedThisTurn = []
    this.physics.resetFirstContact()

    const finalAngle = angle !== undefined ? angle : this.aimAngle
    const finalPower = power !== undefined ? power : this.shootPower

    const force = finalPower * MAX_POWER
    this.cueBall.vx = Math.cos(finalAngle) * force
    this.cueBall.vy = Math.sin(finalAngle) * force

    this.isAiming = false
    if (this.audio) {
      this.audio.resume()
      this.audio.playCueShot(finalPower)
    }
    this.notify()
  }

  update() {
    if (this.gamePhase !== 'shooting') return

    const justPocketed = this.physics.update(this.balls)
    for (const ball of justPocketed) {
      this.pocketedThisTurn.push(ball)
    }

    if (this.physics.allStopped(this.balls)) {
      this.resolveTurn()
    }

    this.notify()
  }

  resolveTurn() {
    const pocketed = this.pocketedThisTurn
    const groupsAssigned = this.groupAssignment[0] !== null
    const playerGroup = this.groupAssignment[this.currentPlayer]

    const cuePocketed = pocketed.find(b => b.isCue)
    if (cuePocketed) {
      this.cueBall.active = false
      if (pocketed.find(b => b.isEight)) {
        this.endGame(1 - this.currentPlayer, `${this.players[this.currentPlayer]} scratched on 8-ball! ${this.players[1 - this.currentPlayer]} wins!`)
        return
      }
      this.message = `${this.players[this.currentPlayer]} scratched!`
      this.switchTurn()
      this.gamePhase = 'placing'
      this.notify()
      if (this.aiPlayer && this.currentPlayer === 1) this.scheduleAIShot()
      return
    }

    const eightPocketed = pocketed.find(b => b.isEight)
    if (eightPocketed) {
      this.endGame(1 - this.currentPlayer, `${this.players[this.currentPlayer]} pocketed the 8-ball and loses!`)
      return
    }

    let foul = false
    if (groupsAssigned) {
      const contact = this.physics.firstContact
      if (!contact || contact.isCue) {
        foul = true
        this.message = `${this.players[this.currentPlayer]} missed all balls!`
      } else if (contact.isEight) {
        const ownRemaining = this.balls.filter(b =>
          b.active && !b.isCue && !b.isEight &&
          ((playerGroup === 'solid' && b.isSolid) || (playerGroup === 'stripe' && b.isStripe))
        )
        if (ownRemaining.length > 0) {
          foul = true
          this.message = `${this.players[this.currentPlayer]} must hit own ball first!`
        }
      } else if (playerGroup === 'solid' && !contact.isSolid) {
        foul = true
        this.message = `${this.players[this.currentPlayer]} must hit ${playerGroup} first!`
      } else if (playerGroup === 'stripe' && !contact.isStripe) {
        foul = true
        this.message = `${this.players[this.currentPlayer]} must hit ${playerGroup} first!`
      }
    }

    if (foul) {
      this.switchTurn()
      this.gamePhase = 'placing'
      this.notify()
      if (this.aiPlayer && this.currentPlayer === 1) this.scheduleAIShot()
      return
    }

    const legalPocketed = pocketed.filter(b => !b.isCue)

    if (!groupsAssigned && legalPocketed.length > 0) {
      const firstBall = legalPocketed[0]
      if (firstBall.isSolid) this.groupAssignment = ['solid', 'stripe']
      else if (firstBall.isStripe) this.groupAssignment = ['stripe', 'solid']
      this.message = `${this.players[0]} gets ${this.groupAssignment[0]}, ${this.players[1]} gets ${this.groupAssignment[1]}`
    }

    let continueTurn = false
    if (legalPocketed.length > 0) {
      const curGroup = this.groupAssignment[this.currentPlayer]
      for (const ball of legalPocketed) {
        let scored = false
        if (curGroup === 'solid' && ball.isSolid) { continueTurn = true; scored = true }
        else if (curGroup === 'stripe' && ball.isStripe) { continueTurn = true; scored = true }
        else if (curGroup === null) { continueTurn = true; scored = true }
        if (scored) {
          this.scores[this.currentPlayer]++
          this.scorePopups.push({ text: '+1', x: ball.x, y: ball.y, time: Date.now() })
        }
      }
    }

    if (continueTurn && this.groupAssignment[this.currentPlayer]) {
      if (this.countRemaining(this.currentPlayer) === 0) {
        this.endGame(this.currentPlayer, `${this.players[this.currentPlayer]} cleared the table and wins!`)
        return
      }
    }

    if (continueTurn) {
      this.message = `${this.players[this.currentPlayer]} continues`
    } else {
      this.switchTurn()
    }

    this.gamePhase = 'aiming'
    this.notify()
    if (this.aiPlayer && this.currentPlayer === 1) this.scheduleAIShot()
  }

  endGame(winner, message) {
    this.gameOver = true
    this.winner = winner
    this.message = message
    this.gamePhase = 'gameover'
    this.notify()
  }

  switchTurn() {
    this.currentPlayer = 1 - this.currentPlayer
    this.message = `${this.players[this.currentPlayer]}'s turn`
  }

  placeCueBall(x, y) {
    if (this.gamePhase !== 'placing') return

    const clampedX = Math.max(LEFT + BALL_RADIUS, Math.min(RIGHT - BALL_RADIUS, x))
    const clampedY = Math.max(TOP + BALL_RADIUS, Math.min(BOTTOM - BALL_RADIUS, y))

    const collides = this.balls.some(b => b.active && !b.isCue && (
      Math.sqrt((b.x - clampedX) ** 2 + (b.y - clampedY) ** 2) < BALL_DIAMETER
    ))

    if (collides) {
      this.message = 'Cannot place here - ball in the way'
      this.notify()
      return false
    }

    this.cueBall.x = clampedX
    this.cueBall.y = clampedY
    this.cueBall.active = true
    this.cueBall.vx = 0
    this.cueBall.vy = 0
    this.gamePhase = 'aiming'
    this.message = `${this.players[this.currentPlayer]}'s turn`
    this.notify()
    return true
  }

  countRemaining(playerIndex) {
    const group = this.groupAssignment[playerIndex]
    if (!group) return 0
    return this.balls.filter(b =>
      b.active && !b.isCue && !b.isEight &&
      ((group === 'solid' && b.isSolid) || (group === 'stripe' && b.isStripe))
    ).length
  }

  scheduleAIShot() {
    if (this.aiTimer) clearTimeout(this.aiTimer)
    this.message = 'AI is thinking...'
    this.notify()

    this.aiTimer = setTimeout(() => {
      if (!this.aiPlayer) return
      if (this.gamePhase === 'placing') {
        const pos = this.aiPlayer.decidePlacement(this)
        this.placeCueBall(pos.x, pos.y)
      }
      if (this.gamePhase === 'aiming') {
        const result = this.aiPlayer.decide(this)
        this.aimAngle = result.angle
        this.shootPower = result.power
        this.shoot(result.power, result.angle)
      }
      this.aiTimer = null
    }, this.aiPlayer.getDelay())
  }

  notify() {
    if (this.onStateChange) this.onStateChange(this.getState())
  }

  getState() {
    const now = Date.now()
    this.scorePopups = this.scorePopups.filter(p => now - p.time < 2000)
    return {
      balls: this.balls,
      currentPlayer: this.currentPlayer,
      players: this.players,
      groupAssignment: this.groupAssignment,
      gamePhase: this.gamePhase,
      message: this.message,
      gameOver: this.gameOver,
      winner: this.winner,
      shootPower: this.shootPower,
      aimAngle: this.aimAngle,
      isAiming: this.isAiming,
      mouseX: this.mouseX,
      mouseY: this.mouseY,
      scores: this.scores,
      scorePopups: this.scorePopups,
    }
  }

  destroy() {
    if (this.aiTimer) {
      clearTimeout(this.aiTimer)
      this.aiTimer = null
    }
  }
}
