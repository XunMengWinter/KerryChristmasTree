// A quiet music-box arrangement. Schedule a short lookahead in audio time so
// frame time and camera motion don't change the rhythm.
const phrases = [
  [
    [67, 2],
    [69, 1],
    [67, 3],
    [64, 6],
  ],
  [
    [67, 2],
    [69, 1],
    [67, 3],
    [64, 6],
  ],
  [
    [74, 3],
    [74, 3],
    [71, 6],
  ],
  [
    [72, 3],
    [72, 3],
    [67, 6],
  ],
  [
    [69, 3],
    [69, 3],
    [72, 2],
    [71, 1],
    [69, 3],
  ],
  [
    [67, 2],
    [69, 1],
    [67, 3],
    [64, 6],
  ],
  [
    [69, 3],
    [69, 3],
    [72, 2],
    [71, 1],
    [69, 3],
  ],
  [
    [67, 2],
    [69, 1],
    [67, 3],
    [64, 6],
  ],
  [
    [74, 3],
    [74, 3],
    [77, 2],
    [74, 1],
    [71, 3],
  ],
  [
    [72, 6],
    [76, 6],
  ],
  [
    [72, 2],
    [67, 1],
    [64, 3],
    [67, 2],
    [65, 1],
    [62, 3],
  ],
  [[60, 12]],
]
const chords = [
  [48, 55, 60],
  [48, 55, 64],
  [43, 50, 59],
  [48, 55, 64],
  [41, 48, 57],
  [48, 55, 60],
  [41, 48, 57],
  [48, 55, 60],
  [43, 50, 59],
  [48, 55, 64],
  [48, 55, 62],
  [48, 55, 60],
]
export function musicBox() {
  let context,
    master,
    timer,
    bar = 0,
    next,
    active = false
  function bell(note, time, gain) {
    for (const [multiplier, volume, decay] of [
      [1, 1, 2.7],
      [2, 0.28, 1.6],
      [3.01, 0.09, 0.73],
      [5.04, 0.038, 0.28],
    ]) {
      const osc = context.createOscillator(),
        level = context.createGain()
      osc.frequency.value = 440 * 2 ** ((note - 69) / 12) * multiplier
      level.gain.setValueAtTime(0.0001, time)
      level.gain.exponentialRampToValueAtTime(gain * volume, time + 0.014)
      level.gain.exponentialRampToValueAtTime(0.0001, time + decay)
      osc.connect(level).connect(master)
      osc.start(time)
      osc.stop(time + decay + 0.1)
    }
  }
  function schedule() {
    if (!active) return
    if (next < context.currentTime) next = context.currentTime + 0.05
    while (next < context.currentTime + 0.6) {
      let offset = 0
      for (const [note, beats] of phrases[bar]) {
        bell(note + 12, next + offset * 0.31, 0.12)
        offset += beats
      }
      const chord = chords[bar]
      for (let i = 0; i < 6; i++) bell(chord[[0, 1, 2, 1, 2, 1][i]], next + i * 0.62, 0.065)
      bar = (bar + 1) % phrases.length
      next += 3.72
    }
  }
  return {
    async toggle() {
      if (!context) {
        context = new AudioContext()
        master = context.createGain()
        master.connect(context.destination)
      }
      if (active) {
        active = false
        clearInterval(timer)
        await context.suspend()
      } else {
        await context.resume()
        active = true
        next ??= context.currentTime + 0.05
        schedule()
        timer = setInterval(schedule, 280)
      }
      return active
    },
    chime() {
      if (active) [79, 83, 86, 91].forEach((n, i) => bell(n, context.currentTime + i * 0.085, 0.068))
    },
  }
}
