import type {GameEvent, Tile, View} from './game';
import {resolveLegacyRevision} from './characters/revisions';

// Everything here is derived from public table information (events, board, score).
// It never reads a hand, so nothing it shows can give away hidden tiles.

type PublicTable = Pick<View, 'event' | 'events' | 'hand' | 'board'>;

/** One color per seat, relative to the viewer: you, right rival, partner, left rival. */
export const SEAT_COLORS = ['#2f9e5b', '#e5822b', '#3f7fd6', '#a855d6'];
export function seatColor(seat: number, viewer: number) { return SEAT_COLORS[(seat - viewer + 4) % 4]; }

function handEvents(g: PublicTable): GameEvent[] {
  return (g.events ?? [g.event]).filter(e => e.hand === g.hand);
}

/** Tiles beside the opening one before the chain turns, from the shape of the table. */
export function chainReach(width: number, height: number) {
  if (!width || !height) return 4;
  const ratio = width / height;
  return ratio < 1.5 ? 2 : ratio < 2.2 ? 3 : 4;
}

/** Which seat played each tile of the current hand. */
export function tileOwners(g: PublicTable): Record<string, number> {
  return Object.fromEntries(handEvents(g).flatMap(e => e.tileId ? [[e.tileId, e.seat]] : []));
}

export function lastPlay(g: PublicTable): GameEvent | null {
  return handEvents(g).findLast(e => e.tileId) ?? null;
}

/** Numbers each seat has shown it lacks: the open ends at the moment it passed. */
export function missingNumbers(g: PublicTable): number[][] {
  const missing = [0, 1, 2, 3].map(() => new Set<number>());
  const events = handEvents(g);
  events.forEach((e, i) => {
    if (e.kind !== 'pass') return;
    const later = new Set(events.slice(i + 1).flatMap(x => x.tileId ? [x.tileId] : []));
    const board: Tile[] = g.board.filter(t => !later.has(t.id));
    if (!board.length) return;
    missing[e.seat].add(board[0].a).add(board[board.length - 1].b);
  });
  return missing.map(s => [...s].sort((a, b) => a - b));
}

/** Presentation weight of a play: 0 normal, 1 double, 2 one tile left, 3 closes the hand. */
export function playWeight(g: PublicTable, event: GameEvent): 0 | 1 | 2 | 3 {
  if (!event.tileId || !event.slam) return 0;
  const played = (g.events ?? [event]).filter(e => e.hand === event.hand && e.seat === event.seat && e.tileId && e.id <= event.id).length;
  if (played >= 7) return 3;
  if (played === 6) return 2;
  const [a, b] = event.tileId.split('-');
  return a === b ? 1 : 0;
}

/** Line shown for an event: normal plays state the tile, big plays keep the taunt. */
export function eventText(g: PublicTable, event: GameEvent) {
  return event.tileId && event.slam && !playWeight(g, event) ? `Jugó ${event.tileId}.` : event.text;
}

/**
 * Who celebrates a finished hand and what they say. The engine already names the
 * next opener: the player who closed, or the lowest winning hand after a tranca.
 */
export function victoryLine(g: Pick<View, 'winner' | 'opener' | 'hand' | 'players' | 'characterRevisions'>) {
  if (g.winner === null) return null;
  const seat = g.opener, character = g.players[seat]?.character ?? seat;
  const lines = resolveLegacyRevision(character, g.characterRevisions?.[seat]).dialogue.win;
  return {seat, character, text: lines[g.hand % lines.length]};
}
