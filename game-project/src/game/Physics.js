import {
  LEFT, RIGHT, TOP, BOTTOM,
  POCKETS, POCKET_RADIUS,
  FRICTION, MIN_VELOCITY, RESTITUTION, CUSHION_RESTITUTION,
} from './constants.js'

export default class Physics {
  constructor() {
    this.firstContact = null
    this.onBallCollision = null
    this.onCushionCollision = null
    this.onPocket = null
  }

  update(balls) {
    this.applyFriction(balls)
    this.moveBalls(balls)
    this.resolveCushionCollisions(balls)
    this.resolveBallCollisions(balls)
    return this.checkPockets(balls)
  }

  resetFirstContact() {
    this.firstContact = null
  }

  applyFriction(balls) {
    for (const ball of balls) {
      if (!ball.active) continue
      ball.vx *= FRICTION
      ball.vy *= FRICTION
      if (Math.abs(ball.vx) < MIN_VELOCITY) ball.vx = 0
      if (Math.abs(ball.vy) < MIN_VELOCITY) ball.vy = 0
    }
  }

  moveBalls(balls) {
    for (const ball of balls) {
      if (!ball.active) continue
      ball.x += ball.vx
      ball.y += ball.vy
    }
  }

  resolveCushionCollisions(balls) {
    for (const ball of balls) {
      if (!ball.active) continue
      const r = ball.radius
      let hit = false

      if (ball.x - r < LEFT) {
        ball.x = LEFT + r; ball.vx = -ball.vx * CUSHION_RESTITUTION; hit = true
      }
      if (ball.x + r > RIGHT) {
        ball.x = RIGHT - r; ball.vx = -ball.vx * CUSHION_RESTITUTION; hit = true
      }
      if (ball.y - r < TOP) {
        ball.y = TOP + r; ball.vy = -ball.vy * CUSHION_RESTITUTION; hit = true
      }
      if (ball.y + r > BOTTOM) {
        ball.y = BOTTOM - r; ball.vy = -ball.vy * CUSHION_RESTITUTION; hit = true
      }

      if (hit && this.onCushionCollision) {
        const speed = Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy)
        this.onCushionCollision(ball, speed)
      }
    }
  }

  resolveBallCollisions(balls) {
    for (let i = 0; i < balls.length; i++) {
      for (let j = i + 1; j < balls.length; j++) {
        const a = balls[i]
        const b = balls[j]
        if (!a.active || !b.active) continue

        const dx = b.x - a.x
        const dy = b.y - a.y
        const dist = Math.sqrt(dx * dx + dy * dy)
        const minDist = a.radius + b.radius

        if (dist < minDist && dist > 0.001) {
          const nx = dx / dist
          const ny = dy / dist

          const overlap = (minDist - dist) / 2
          a.x -= overlap * nx
          a.y -= overlap * ny
          b.x += overlap * nx
          b.y += overlap * ny

          const dvx = a.vx - b.vx
          const dvy = a.vy - b.vy
          const dvn = dvx * nx + dvy * ny

          if (dvn > 0) {
            a.vx -= dvn * nx * RESTITUTION
            a.vy -= dvn * ny * RESTITUTION
            b.vx += dvn * nx * RESTITUTION
            b.vy += dvn * ny * RESTITUTION

            if (this.onBallCollision) {
              this.onBallCollision(a, b, dvn)
            }
          }

          if (!this.firstContact && (a.isCue || b.isCue)) {
            this.firstContact = a.isCue ? b : a
          }
        }
      }
    }
  }

  checkPockets(balls) {
    const pocketed = []
    for (const ball of balls) {
      if (!ball.active) continue
      for (const pocket of POCKETS) {
        const dx = ball.x - pocket.x
        const dy = ball.y - pocket.y
        const dist = Math.sqrt(dx * dx + dy * dy)
        if (dist < POCKET_RADIUS) {
          ball.active = false
          ball.pocketed = true
          ball.vx = 0
          ball.vy = 0
          pocketed.push(ball)
          if (this.onPocket) this.onPocket(ball)
          break
        }
      }
    }
    return pocketed
  }

  allStopped(balls) {
    return balls.every(b => !b.active || (!b.moving))
  }

  cueBallInHand(balls) {
    const cue = balls.find(b => b.isCue)
    return cue && !cue.active
  }

  getCueBallPosition(balls) {
    const cue = balls.find(b => b.isCue)
    return cue ? { x: cue.x, y: cue.y } : null
  }
}
