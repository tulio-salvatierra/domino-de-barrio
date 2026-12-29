// Solo story, first chapter: win the match to bring Carmen's lights back.
// It only reads the public score; the domino rules live in game.ts and stay the same.

import {assertGameRevisions, type Game} from './game';

export const CHAPTER = 'carmen';
export const CHAPTERS = 5;
export const WINDOWS = 4;
export const GOAL = 100;
/** The boss always sits across from you, so nobody can pick him here. */
export const BOSS = 3;
export const COCHINA = '6-6';

export type Speaker = 'Doña Ceferina' | 'Carmen' | 'El Mandamás';
export type Beat = {who: Speaker; text: string; art: 'terrace' | 'tv' | 'chains'; pick?: boolean};

export const INTRO: Beat[] = [
  {who: 'Doña Ceferina', art: 'terrace', text: 'La Tranca Larga lleva tres días a oscuras. ¿Ves la casa rosada? Es la de Carmen.'},
  {who: 'Carmen', art: 'terrace', text: 'Mi amor, se me están dañando las hallacas en la nevera. ¡Cuarenta hallacas! ¿Tú me ayudas?'},
  {who: 'El Mandamás', art: 'tv', text: '¿Luz? ¡La única luz que hace falta aquí es la mía! ¡Siéntate y pierde!'},
  {who: 'Doña Ceferina', art: 'terrace', pick: true, text: 'Cada 25 puntos se prende una ventana. Llega a 100 y le vuelve la luz a Carmen. ¿Con quién te sientas?'},
];
export const WON: Beat[] = [
  {who: 'Carmen', art: 'terrace', text: '¡Llegó la luz! ¡Y se salvaron las hallacas! Esta noche tú comes en mi casa.'},
  {who: 'Doña Ceferina', art: 'chains', text: '¿Oíste? Se le partió una cadena a la cochina. Le quedan cuatro, y en el barrio hay más casas a oscuras.'},
];
export const LOST: Beat[] = [
  {who: 'El Mandamás', art: 'tv', text: '¡Ja! ¡Conmigo siempre se vive mejor! A oscuras, pero mejor.'},
  {who: 'Carmen', art: 'terrace', text: 'Les puse hielo a las hallacas. Aguantan una partida más. ¿Le echamos pichón?'},
];

/** How lit each window is, 0 to 1. Every point counts toward the next one. */
export function windowLight(score: number): number[] {
  const step = GOAL / WINDOWS;
  return Array.from({length: WINDOWS}, (_, i) => Math.min(1, Math.max(0, (score - i * step) / step)));
}
export function litWindows(score: number) { return windowLight(score).filter(light => light === 1).length; }
/** Points left until the next window; 0 once the house is lit. */
export function pointsToWindow(score: number) { const step = GOAL / WINDOWS; return score >= GOAL ? 0 : step - score % step; }

/** What Carmen says between hands. */
export function carmenLine(us: number, them: number) {
  const lit = litWindows(us);
  if (them >= 75 && them > us) return '¡El Mandamás ya se está riendo en la tele! ¡Apúrate, que se me descongela todo!';
  return ['Aquí seguimos con la vela. Yo confío en ti, mi amor.', '¡Se prendió la sala! Ahora la nevera, mi amor.', '¡Volvió la cocina! La nevera ya hizo un ruidito.', '¡Falta una sola ventana! ¡No me sueltes ahora!'][Math.min(lit, 3)];
}

/** Seats: you, El Mandamás, your partner, his partner. */
export function storySeats(character: number): number[] {
  const you = character === BOSS ? 0 : character, others = [0, 1, 2, 3].filter(i => i !== you && i !== BOSS);
  return [you, BOSS, others[0], others[1]];
}

const KEY = 'ddb-historia', MATCH = 'ddb-historia-partida';
type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
/** Private browsing can refuse storage: the match must still work, only without memory. */
export function readWon(store: () => Store): string[] {
  try {
    const saved: unknown = JSON.parse(store().getItem(KEY) ?? 'null');
    const won = saved && typeof saved === 'object' && 'won' in saved ? saved.won : null;
    return Array.isArray(won) ? won.filter((x): x is string => typeof x === 'string') : [];
  } catch { return []; }
}
export function saveWon(store: () => Store, chapter: string): string[] {
  const won = [...new Set([...readWon(store), chapter])];
  try { store().setItem(KEY, JSON.stringify({won})); } catch {}
  return won;
}

/** The match is kept between hands, because phones close background tabs. */
export function saveMatch(store: () => Store, g: Game) {
  try { if (g.phase === 'hand-end') store().setItem(MATCH, JSON.stringify(g)); else if (g.phase === 'match-end') store().removeItem(MATCH); } catch {}
}
export function dropMatch(store: () => Store) { try { store().removeItem(MATCH); } catch {} }
export function readMatch(store: () => Store): Game | null {
  try {
    const g = JSON.parse(store().getItem(MATCH) ?? 'null') as Game | null;
    const fits = g?.phase === 'hand-end' && g.scores?.length === 2 && g.scores.every(Number.isFinite) && g.players?.length === 4 && g.hands?.length === 4;
    if (!fits) return null;
    assertGameRevisions(g);
    return g;
  } catch { return null; }
}
