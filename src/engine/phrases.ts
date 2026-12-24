// Match aliases and quest commands the same way when validating and playing.
export function clean(s: string) {
  return s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim().replace(/^(?:please |a |an |the )+/, '')
}

export function phrase(s: string) {
  return clean(s).replace(/\b(?:a|an|the|my) /g, '')
}
