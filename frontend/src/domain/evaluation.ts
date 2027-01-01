export type Outcome = 'gain' | 'loss' | 'even'

/** Das Backend liefert den Betrag schon so gerundet, wie er angezeigt wird. */
export function outcomeOf(expectedNetWinnings: number): Outcome {
  if (expectedNetWinnings === 0) return 'even'
  return expectedNetWinnings > 0 ? 'gain' : 'loss'
}

/** Luft über dem höchsten Balken, damit seine Beschriftung Platz hat. */
const HEADROOM = 1.1

export interface ProbabilityScale {
  ticks: number[]
  /** Wert am oberen Rand, kann über dem letzten Strich liegen. */
  top: number
}

export function probabilityScale(probabilities: readonly number[]): ProbabilityScale {
  const needed = Math.max(...probabilities) * HEADROOM
  const step = needed > 0.55 ? 0.25 : needed > 0.22 ? 0.1 : 0.05
  const steps = Math.min(Math.ceil(needed / step), Math.round(1 / step))
  const ticks = Array.from({ length: steps + 1 }, (_, n) => Math.round(n * step * 100) / 100)
  return { ticks, top: Math.max(needed, ...ticks) }
}

const LABEL_WIDTH = 50

export interface ChartLabel {
  index: number
  /** Abstand der Mitte vom linken Rand des Graphen in Pixeln. */
  center: number
}

/**
 * Welche Balken ihren Wert zeigen: alle, solange der Platz reicht, sonst der erste höchste, der
 * letzte und der gerade berührte. Was sich überlappen würde, entfällt.
 */
export function chartLabels(
  probabilities: readonly number[],
  slotWidth: number,
  active?: number,
): ChartLabel[] {
  const margin = LABEL_WIDTH / 2
  const labels = probabilities.map((_, index) => ({
    index,
    center: Math.min(
      Math.max((index + 0.5) * slotWidth, margin),
      probabilities.length * slotWidth - margin,
    ),
  }))
  if (slotWidth >= LABEL_WIDTH) return labels

  const highest = probabilities.indexOf(Math.max(...probabilities))
  const shown: ChartLabel[] = []
  for (const index of [active, highest, probabilities.length - 1]) {
    const label = index === undefined ? undefined : labels[index]
    if (label && shown.every(({ center }) => Math.abs(center - label.center) >= LABEL_WIDTH)) {
      shown.push(label)
    }
  }
  return shown.toSorted((a, b) => a.index - b.index)
}

const AXIS_LABEL_WIDTH = 22

/**
 * 1 beschriftet jede Siegzahl an der Achse, 2 jede zweite usw. Bei Breite 0 (noch nicht gemessen)
 * ist es `Infinity`, dann bleibt nur die letzte.
 */
export const axisLabelStep = (slotWidth: number): number => Math.ceil(AXIS_LABEL_WIDTH / slotWidth)
