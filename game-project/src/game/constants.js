export const BALL_RADIUS = 11
export const BALL_DIAMETER = BALL_RADIUS * 2
export const CUSHION_WIDTH = 26
export const POCKET_RADIUS = 18
export const FRICTION = 0.985
export const MIN_VELOCITY = 0.1
export const MAX_POWER = 25
export const RESTITUTION = 0.8
export const CUSHION_RESTITUTION = 0.7

export const TABLE_W = 800
export const TABLE_H = 400
export const CANVAS_W = TABLE_W + CUSHION_WIDTH * 2
export const CANVAS_H = TABLE_H + CUSHION_WIDTH * 2

export const LEFT = CUSHION_WIDTH
export const RIGHT = CUSHION_WIDTH + TABLE_W
export const TOP = CUSHION_WIDTH
export const BOTTOM = CUSHION_WIDTH + TABLE_H

export const FOOT_SPOT_X = LEFT + TABLE_W * 0.75
export const FOOT_SPOT_Y = TOP + TABLE_H / 2
export const HEAD_SPOT_X = LEFT + TABLE_W * 0.25
export const HEAD_SPOT_Y = TOP + TABLE_H / 2

export const POCKETS = [
  { x: LEFT, y: TOP },
  { x: LEFT + TABLE_W / 2, y: TOP - 4 },
  { x: RIGHT, y: TOP },
  { x: LEFT, y: BOTTOM },
  { x: LEFT + TABLE_W / 2, y: BOTTOM + 4 },
  { x: RIGHT, y: BOTTOM },
]

export const BALL_COLORS = {
  0: '#FFFFFF',
  1: '#FDD835',
  2: '#1565C0',
  3: '#E53935',
  4: '#7B1FA2',
  5: '#FB8C00',
  6: '#2E7D32',
  7: '#8D1B1B',
  8: '#212121',
  9: '#FDD835',
  10: '#1565C0',
  11: '#E53935',
  12: '#7B1FA2',
  13: '#FB8C00',
  14: '#2E7D32',
  15: '#8D1B1B',
}

export function isStripe(number) {
  return number >= 9 && number <= 15
}

export function isSolid(number) {
  return number >= 1 && number <= 7
}

export function getRackPositions() {
  const R = BALL_RADIUS
  const SPACING = Math.sqrt(3) * R
  const D = 2 * R

  const positions = []

  const rows = [
    { count: 1, balls: [1] },
    { count: 2, balls: [9, 2] },
    { count: 3, balls: [3, 8, 10] },
    { count: 4, balls: [4, 11, 5, 12] },
    { count: 5, balls: [13, 6, 14, 7, 15] },
  ]

  for (let row = 0; row < rows.length; row++) {
    const { count, balls } = rows[row]
    for (let j = 0; j < count; j++) {
      const x = row * SPACING
      const y = D * (j - (count - 1) / 2)
      positions.push({ x, y, number: balls[j] })
    }
  }

  return positions
}
