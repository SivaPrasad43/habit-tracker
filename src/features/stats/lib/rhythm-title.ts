/** A few kind words for a rhythm. A low one is a start, never a failure. */
export function rhythmTitle(percent: number | null): string {
  if (percent === null) return "Ready When You Are";
  if (percent >= 90) return "In Full Flow";
  if (percent >= 65) return "Steady & Sustainable";
  if (percent >= 35) return "Finding Your Rhythm";
  return "One Small Step at a Time";
}
