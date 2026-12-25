/** Counts model questions per visitor for one minute, in memory only. Each server instance counts for itself, so this slows a flood down; the free plans' own limits are the hard stop. */
export function createLimit(perMinute: number, now: () => number = Date.now, most = 5000) {
  const seen = new Map<string, number[]>();
  return (who: string): boolean => {
    const t = now(), recent = (seen.get(who) ?? []).filter((x) => t - x < 60_000); if (recent.length >= perMinute) { seen.set(who, recent); return false; }
    recent.push(t); seen.delete(who); seen.set(who, recent); if (seen.size > most) seen.delete(seen.keys().next().value!); return true;
  };
}
