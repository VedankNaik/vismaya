// Initial radial growth is shared. The surface determines the peak
// and what the liquid does once it reaches the edge.
export function initialSpread(age: number, timeToMax: number, maxWidth: number) {
  const progress = Math.min(1, age / timeToMax)
  return { progress, diameter: maxWidth * Math.sqrt(progress * (2 - progress)) }
}

export function smooth(x: number) {
  const t = Math.min(1, Math.max(0, x))
  return t * t * (3 - 2 * t)
}

// Remaining fraction of excess width, starting at rest at maximum spread.
export function dampedReturn(elapsed: number, decay: number) {
  const phase = Math.PI * elapsed
  return Math.exp(-decay * elapsed) * (Math.cos(phase) + decay / Math.PI * Math.sin(phase))
}
