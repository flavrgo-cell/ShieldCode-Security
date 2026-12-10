// Demo-only feedback; neither these landmarks nor this decision authorize a live checkout.
export type Point = { x: number; y: number }
const norm = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
export function cues(p: Point[]): { yaw: number; ear: number } | null {
  if (p.length !== 68 || p.some(i => !Number.isFinite(i.x) || !Number.isFinite(i.y))) return null
  const span = p[16].x - p[0].x
  const eye = (i: number) => {
    const w = norm(p[i], p[i + 3]); if (w < 1) return NaN
    return (norm(p[i + 1], p[i + 5]) + norm(p[i + 2], p[i + 4])) / (2 * w)
  }
  if (span < 10) return null
  const ear = (eye(36) + eye(42)) / 2
  const yaw = (p[30].x - p[0].x) / span
  return Number.isFinite(ear) && Number.isFinite(yaw) ? { ear, yaw } : null
}

export class MotionCheck {
  private alignedSince: number | null = null
  private closedSince: number | null = null
  private turnedSince: number | null = null
  private wasTurning = false
  private wasOpen = false
  private baseEar = 0.28
  private earSamples = 0
  calibrated = false
  step = 0
  get returningToCenter(): boolean { return this.wasTurning }
  get eyeClosedActive(): boolean { return this.closedSince !== null }
  constructor(private readonly actions: readonly ('left'|'right'|'blink')[]) {}
  read(now: number, yaw: number, ear: number) {
    const front = yaw >= .39 && yaw <= .61
    if (!this.calibrated) {
      if (!front || ear <= .17) { this.alignedSince = null; return }
      this.earSamples++
      this.baseEar = this.earSamples === 1 ? ear : this.baseEar * 0.75 + ear * 0.25
      this.alignedSince ??= now
      if (now - this.alignedSince >= 250) {
        this.calibrated = true
        this.wasOpen = true
      }
      return
    }
    const action = this.actions[this.step]
    if (!action) return
    if (action === 'blink') {
      if (!front) { this.wasOpen = false; this.closedSince = null; return }
      // Adaptive thresholds anchored to the user's personal open-eye baseline
      const closeThreshold = Math.max(0.18, Math.min(0.245, this.baseEar * 0.80))
      const openThreshold = Math.max(0.20, Math.min(0.265, this.baseEar * 0.88))
      if (ear < closeThreshold && this.wasOpen) {
        this.closedSince ??= now
      } else if (ear >= openThreshold) {
        if (this.closedSince !== null) {
          const elapsed = now - this.closedSince
          if (elapsed >= 90 && elapsed <= 1500) this.step++
        }
        this.closedSince = null
        this.wasOpen = true
        // Gently track natural open-eye baseline
        this.baseEar = this.baseEar * 0.92 + ear * 0.08
      }
      if (this.closedSince !== null && now - this.closedSince > 1500) {
        this.wasOpen = false
        this.closedSince = null
      }
    } else {
      // The unmirrored sensor sees the subject's left on the image's right.
      const turned = action === 'left' ? yaw > .61 : yaw < .39
      if (turned) {
        this.turnedSince ??= now
        if (now - this.turnedSince >= 120) this.wasTurning = true
      } else {
        this.turnedSince = null
        if (front && this.wasTurning) { this.step++; this.wasTurning = false }
      }
    }
  }
}
