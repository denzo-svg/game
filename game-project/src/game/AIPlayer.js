import { LEFT, RIGHT, TOP, BOTTOM, BALL_RADIUS, BALL_DIAMETER, MAX_POWER, POCKETS, isStripe, isSolid } from './constants.js'

export default class AIPlayer {
  constructor(playerIndex, difficulty = 'medium') {
    this.playerIndex = playerIndex
    this.difficulty = difficulty
  }

  decidePlacement(engine) {
    const cx = LEFT + (RIGHT - LEFT) * 0.35
    const cy = TOP + (BOTTOM - TOP) / 2
    const attempts = 20
    for (let i = 0; i < attempts; i++) {
      const x = cx + (Math.random() - 0.5) * (RIGHT - LEFT) * 0.5
      const y = cy + (Math.random() - 0.5) * (BOTTOM - TOP) * 0.5
      const clampedX = Math.max(LEFT + BALL_RADIUS, Math.min(RIGHT - BALL_RADIUS, x))
      const clampedY = Math.max(TOP + BALL_RADIUS, Math.min(BOTTOM - BALL_RADIUS, y))
      const collides = engine.balls.some(b => b.active && !b.isCue && (
        Math.sqrt((b.x - clampedX) ** 2 + (b.y - clampedY) ** 2) < BALL_DIAMETER
      ))
      if (!collides) {
        return { x: clampedX, y: clampedY }
      }
    }
    return { x: LEFT + (RIGHT - LEFT) * 0.3, y: TOP + (BOTTOM - TOP) / 2 }
  }

  decide(engine) {
    const cueBall = engine.cueBall
    if (!cueBall || !cueBall.active) return { angle: 0, power: 0.5 }

    if (this.difficulty === 'easy') {
      return this.decideEasy(engine, cueBall)
    } else if (this.difficulty === 'hard') {
      return this.decideHard(engine, cueBall)
    }
    return this.decideMedium(engine, cueBall)
  }

  getTargets(engine) {
    const group = engine.groupAssignment[this.playerIndex]
    let targets = engine.balls.filter(b => {
      if (!b.active || b.isCue || b.isEight) return false
      if (group === 'solid') return b.isSolid
      if (group === 'stripe') return b.isStripe
      return true
    })
    if (targets.length === 0) {
      const eightBall = engine.balls.find(b => b.isEight && b.active)
      if (eightBall) targets.push(eightBall)
    }
    return targets
  }

  decideEasy(engine, cueBall) {
    if (Math.random() < 0.15) {
      return { angle: Math.random() * Math.PI * 2, power: 0.2 + Math.random() * 0.3 }
    }

    const targets = this.getTargets(engine)
    if (targets.length === 0) {
      return { angle: Math.random() * Math.PI * 2, power: 0.3 }
    }

    targets.sort((a, b) => {
      const da = Math.sqrt((a.x - cueBall.x) ** 2 + (a.y - cueBall.y) ** 2)
      const db = Math.sqrt((b.x - cueBall.x) ** 2 + (b.y - cueBall.y) ** 2)
      return da - db
    })

    const target = targets[0]
    const angle = Math.atan2(target.y - cueBall.y, target.x - cueBall.x)
    const jitter = (Math.random() - 0.5) * 0.2
    const power = 0.25 + Math.random() * 0.4
    return { angle: angle + jitter, power }
  }

  decideMedium(engine, cueBall) {
    const targets = this.getTargets(engine)
    if (targets.length === 0) {
      return { angle: Math.random() * Math.PI * 2, power: 0.3 }
    }

    targets.sort((a, b) => {
      const da = Math.sqrt((a.x - cueBall.x) ** 2 + (a.y - cueBall.y) ** 2)
      const db = Math.sqrt((b.x - cueBall.x) ** 2 + (b.y - cueBall.y) ** 2)
      return da - db
    })

    const target = targets[0]
    const angle = Math.atan2(target.y - cueBall.y, target.x - cueBall.x)
    const dist = Math.sqrt((target.x - cueBall.x) ** 2 + (target.y - cueBall.y) ** 2)
    const power = Math.min(0.8, Math.max(0.3, dist / 800))
    const jitter = (Math.random() - 0.5) * 0.05
    return { angle: angle + jitter, power }
  }

  decideHard(engine, cueBall) {
    const targets = this.getTargets(engine)
    if (targets.length === 0) {
      return { angle: Math.random() * Math.PI * 2, power: 0.3 }
    }

    let bestTarget = null
    let bestScore = -Infinity

    for (const target of targets) {
      let score = 0
      for (const pocket of POCKETS) {
        const dx = target.x - pocket.x
        const dy = target.y - pocket.y
        const distToPocket = Math.sqrt(dx * dx + dy * dy)
        if (distToPocket < 80) {
          score += (80 - distToPocket) * 2
        }
      }
      const distToCue = Math.sqrt((target.x - cueBall.x) ** 2 + (target.y - cueBall.y) ** 2)
      score -= distToCue * 0.1
      if (!bestTarget || score > bestScore) {
        bestScore = score
        bestTarget = target
      }
    }

    const target = bestTarget || targets[0]
    const angle = Math.atan2(target.y - cueBall.y, target.x - cueBall.x)
    const dist = Math.sqrt((target.x - cueBall.x) ** 2 + (target.y - cueBall.y) ** 2)
    const power = Math.min(0.85, Math.max(0.35, dist / 700))
    const jitter = (Math.random() - 0.5) * 0.01
    return { angle: angle + jitter, power }
  }

  getDelay() {
    const delays = { easy: 1200, medium: 800, hard: 500 }
    return delays[this.difficulty] || 800
  }
}
