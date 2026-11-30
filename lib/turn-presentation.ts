import type {GameEvent, Tile, View} from './game';

// Reduced motion removes movement, not the time to read a move.
export const PLAY_BEAT_MS = 2600;
export const PASS_BEAT_MS = 1800;
export const DEAL_BEAT_MS = 1600;
export const BOT_THINK_MS = 1000;
export type TurnFrame = {view: View; event: GameEvent; duration: number};

/** Replay public events and only this player's own tiles, never hidden hands. */
export function turnFrames(before: View, after: View): TurnFrame[] | null {
  const events = (after.events ?? [after.event]).filter(e => e.id > before.event.id);
  if (!events.length) return [];
  const current = events.filter(e => e.hand === after.hand || e.hand === undefined);
  const newDeal = current.find(e => e.kind === 'deal');
  // A complete new deal is a safe boundary even if old-hand history was missed.
  if (!newDeal && events[0].id !== before.event.id + 1) return null;
  const rematch = after.hand === 1 && !!newDeal;
  const sameHand = before.hand === after.hand && !newDeal;
  const startingAura = rematch ? before.aura.map(() => 0) : newDeal ? after.handStart?.aura ?? before.aura : before.aura;
  return current.filter(e => e.kind === 'deal' || e.kind === 'pass' || e.tileId).map(event => {
    const future = current.filter(e => e.id > event.id && e.tileId);
    const futureIds = new Set(future.map(e => e.tileId));
    const board = after.board.filter(t => !futureIds.has(t.id));
    const ownFuture: Tile[] = future.filter(e => e.seat === after.seat).flatMap(e => {
      const t = after.board.find(t => t.id === e.tileId);
      return t ? [{id: t.id, a: Math.min(t.a, t.b), b: Math.max(t.a, t.b)}] : [];
    });
    const available = new Map([...after.handTiles, ...ownFuture].map(t => [t.id, t]));
    const handTiles = sameHand
      ? [...before.handTiles.filter(t => available.has(t.id)), ...[...available.values()].filter(t => !before.handTiles.some(old => old.id === t.id))]
      : [...after.handTiles, ...ownFuture];
    const counts = after.counts.map((count, seat) => count + future.filter(e => e.seat === seat).length);
    const aura = startingAura.map((value, seat) => value + current.filter(e => e.id <= event.id && e.seat === seat && e.auraAwarded).length);
    return {event, duration: event.kind === 'deal' ? DEAL_BEAT_MS : event.kind === 'pass' ? PASS_BEAT_MS : PLAY_BEAT_MS,
      view: {...after, board, counts, aura, handTiles,
        phase: 'playing', turn: event.seat, event, events: (after.events ?? [after.event]).filter(e => e.id <= event.id),
        scores: rematch ? after.scores.map(() => 0) : sameHand ? before.scores : after.handStart?.scores ?? after.scores,
        winner: null, points: 0, result: '', revealed: null, moves: []}};
  });
}

/** Separate the latest server authority from what is being shown, in order. */
export class TurnPresentation {
  latest: View | null = null;
  private active: TurnFrame | null = null;
  private queue: TurnFrame[] = [];
  get busy() { return this.active !== null || this.queue.length > 0; }
  get current() { return this.active?.view ?? this.latest; }
  reset() { this.latest = null; this.active = null; this.queue = []; }
  accept(after: View): 'ignored' | 'reset' | 'queued' | 'updated' {
    // Practice's engine mutates its arrays in place; retain independent snapshots.
    after = structuredClone(after);
    const before = this.latest;
    if (before && (after.revision < before.revision ||
      (after.revision === before.revision && after.event.id <= before.event.id))) return 'ignored';
    this.latest = after;
    if (!before || after.phase === 'closed' || after.seat !== before.seat) {
      this.active = null; this.queue = []; return 'reset';
    }
    const frames = turnFrames(before, after);
    if (frames === null) { this.active = null; this.queue = []; return 'reset'; }
    if (frames.some(f => f.event.kind === 'deal')) {
      // A faster peer has dealt. Do not make this player watch an obsolete hand.
      this.active = null;this.queue = frames;return 'reset';
    }
    this.queue.push(...frames);
    return frames.length ? 'queued' : 'updated';
  }
  advance(): TurnFrame | null {
    this.active = this.queue.shift() ?? null;
    return this.active;
  }
}
