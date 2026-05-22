import { BALL_RADIUS, BALL_COLORS, isStripe } from './constants.js'

export default class Ball {
  constructor(x, y, number) {
    this.x = x
    this.y = y
    this.number = number
    this.vx = 0
    this.vy = 0
    this.radius = BALL_RADIUS
    this.pocketed = false
    this.active = true
    this.rotation = 0
  }

  get color() {
    return BALL_COLORS[this.number] || '#FFFFFF'
  }

  get isCue() {
    return this.number === 0
  }

  get isEight() {
    return this.number === 8
  }

  get isStripe() {
    return isStripe(this.number)
  }

  get isSolid() {
    return this.number >= 1 && this.number <= 7
  }

  get moving() {
    return Math.abs(this.vx) > 0.01 || Math.abs(this.vy) > 0.01
  }

  get speed() {
    return Math.sqrt(this.vx * this.vx + this.vy * this.vy)
  }

  clone() {
    const b = new Ball(this.x, this.y, this.number)
    b.vx = this.vx
    b.vy = this.vy
    b.pocketed = this.pocketed
    b.active = this.active
    b.rotation = this.rotation
    return b
  }
}
