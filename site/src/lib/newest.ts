import { dayOf } from "./challenge.ts";

/** The place that came to the map last, if that was today where the visitor is. `joined` is the moment it went live, which only recent places have. For the others, the day they were added counts. */
export function newToday<P extends { added?: string; joined?: string }>(places: P[], now: Date): P | null {
  const today = dayOf(now), came = (p: P) => p.joined ?? p.added ?? "";
  return places.filter((p) => (p.joined ? dayOf(new Date(p.joined)) : p.added ?? "") >= today).sort((a, b) => (came(a) < came(b) ? 1 : came(a) > came(b) ? -1 : 0))[0] ?? null;
}
