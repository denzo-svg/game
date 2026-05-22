export default class AudioManager {
  constructor() {
    this.ctx = null
    this.masterGain = null
    this.musicGain = null
    this.musicPlaying = false
    this.musicTimer = null
    this.sfxGain = null
    this.initialized = false
    this.chordIndex = 0
  }

  init() {
    if (this.initialized) return
    this.ctx = new (window.AudioContext || window.webkitAudioContext)()
    this.masterGain = this.ctx.createGain()
    this.masterGain.gain.value = 0.4
    this.masterGain.connect(this.ctx.destination)

    this.sfxGain = this.ctx.createGain()
    this.sfxGain.gain.value = 1
    this.sfxGain.connect(this.masterGain)

    this.musicGain = this.ctx.createGain()
    this.musicGain.gain.value = 0.05
    this.musicGain.connect(this.masterGain)

    this.initialized = true
  }

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume()
    }
  }

  playCueShot(speed = 1) {
    this.init()
    const vol = Math.min(0.35, 0.15 + speed * 0.2)
    const now = this.ctx.currentTime

    const osc = this.ctx.createOscillator()
    const gain = this.ctx.createGain()
    osc.type = 'square'
    osc.frequency.setValueAtTime(1800, now)
    osc.frequency.exponentialRampToValueAtTime(400, now + 0.03)
    gain.gain.setValueAtTime(vol, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08)
    osc.connect(gain)
    gain.connect(this.sfxGain)
    osc.start(now)
    osc.stop(now + 0.08)

    const noise = this.ctx.createOscillator()
    const ng = this.ctx.createGain()
    noise.type = 'sawtooth'
    noise.frequency.setValueAtTime(3000, now)
    noise.frequency.exponentialRampToValueAtTime(100, now + 0.02)
    ng.gain.setValueAtTime(vol * 0.5, now)
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.04)
    noise.connect(ng)
    ng.connect(this.sfxGain)
    noise.start(now)
    noise.stop(now + 0.04)
  }

  playBallHit(speed = 1) {
    this.init()
    const vol = Math.min(0.25, speed * 0.04)
    if (vol < 0.02) return
    const now = this.ctx.currentTime

    const osc = this.ctx.createOscillator()
    const gain = this.ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(700 + speed * 300, now)
    osc.frequency.exponentialRampToValueAtTime(120, now + 0.06)
    gain.gain.setValueAtTime(vol, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1)
    osc.connect(gain)
    gain.connect(this.sfxGain)
    osc.start(now)
    osc.stop(now + 0.1)
  }

  playCushionHit(speed = 1) {
    this.init()
    const vol = Math.min(0.15, speed * 0.03)
    if (vol < 0.015) return
    const now = this.ctx.currentTime

    const osc = this.ctx.createOscillator()
    const gain = this.ctx.createGain()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(350, now)
    osc.frequency.exponentialRampToValueAtTime(60, now + 0.05)
    gain.gain.setValueAtTime(vol, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08)
    osc.connect(gain)
    gain.connect(this.sfxGain)
    osc.start(now)
    osc.stop(now + 0.08)
  }

  playPocket() {
    this.init()
    const now = this.ctx.currentTime

    const osc = this.ctx.createOscillator()
    const gain = this.ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(220, now)
    osc.frequency.exponentialRampToValueAtTime(40, now + 0.25)
    gain.gain.setValueAtTime(0.2, now)
    gain.gain.linearRampToValueAtTime(0.15, now + 0.05)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3)
    osc.connect(gain)
    gain.connect(this.sfxGain)
    osc.start(now)
    osc.stop(now + 0.3)

    const osc2 = this.ctx.createOscillator()
    const gain2 = this.ctx.createGain()
    osc2.type = 'sine'
    osc2.frequency.setValueAtTime(1400, now + 0.04)
    osc2.frequency.exponentialRampToValueAtTime(500, now + 0.15)
    gain2.gain.setValueAtTime(0.06, now + 0.04)
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.18)
    osc2.connect(gain2)
    gain2.connect(this.sfxGain)
    osc2.start(now + 0.04)
    osc2.stop(now + 0.18)
  }

  startMusic() {
    this.init()
    if (this.musicPlaying) return
    this.musicPlaying = true
    this.chordIndex = 0
    this._playChord()
  }

  _playChord() {
    if (!this.musicPlaying) return
    const now = this.ctx.currentTime
    const beat = 4

    const chords = [
      { root: 110, thirds: [130.81, 164.81], fifth: 220 },
      { root: 98, thirds: [116.54, 146.83], fifth: 196 },
      { root: 110, thirds: [130.81, 164.81], fifth: 220 },
      { root: 103.83, thirds: [123.47, 155.56], fifth: 207.65 },
    ]

    const chord = chords[this.chordIndex % chords.length]
    this.chordIndex++

    const frequencies = [
      chord.root,
      chord.thirds[0],
      chord.thirds[1],
      chord.fifth,
      chord.root * 2,
      chord.thirds[0] * 2,
    ]

    frequencies.forEach((freq, i) => {
      const osc = this.ctx.createOscillator()
      const gain = this.ctx.createGain()
      osc.type = 'sine'
      osc.frequency.value = freq

      const delay = i * 0.15
      gain.gain.setValueAtTime(0, now + delay)
      gain.gain.linearRampToValueAtTime(0.3 - i * 0.03, now + delay + beat * 0.3)
      gain.gain.setValueAtTime(0.3 - i * 0.03, now + delay + beat * 0.7)
      gain.gain.linearRampToValueAtTime(0, now + delay + beat)

      const lfo = this.ctx.createOscillator()
      const lfoGain = this.ctx.createGain()
      lfo.frequency.value = 0.3 + i * 0.05
      lfoGain.gain.value = 0.15
      lfo.connect(lfoGain)
      lfoGain.connect(gain.gain)
      lfo.start(now)
      lfo.stop(now + beat + 1)

      osc.connect(gain)
      gain.connect(this.musicGain)
      osc.start(now + delay)
      osc.stop(now + delay + beat + 0.1)

      this._cleanupLater(osc, gain, lfo, lfoGain, now + beat + 2)
    })

    this.musicTimer = setTimeout(() => {
      this._playChord()
    }, beat * 1000)
  }

  _cleanupLater(...nodes) {
    const delay = 6000
    setTimeout(() => {
      nodes.forEach(n => {
        try { if (n.stop) n.stop() } catch (e) {}
        try { if (n.disconnect) n.disconnect() } catch (e) {}
      })
    }, delay)
  }

  stopMusic() {
    this.musicPlaying = false
    if (this.musicTimer) {
      clearTimeout(this.musicTimer)
      this.musicTimer = null
    }
    if (this.musicGain) {
      try {
        this.musicGain.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 0.5)
      } catch (e) {}
    }
  }
}
