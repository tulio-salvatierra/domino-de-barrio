import {CHARACTERS} from './catalog';
export function characterId(value:unknown,fallback=0){return typeof value==='number'&&Number.isInteger(value)&&value>=0&&value<4?value:fallback;}
export function legacyCharacter(id:unknown){return CHARACTERS[characterId(id)];}
/** Preserve the renderer's cyclic indexing, including negative integer seats. */
export function portraitCharacter(seat:number){return CHARACTERS[((seat%4)+4)%4];}
/** Preserve historical speech indexing; invalid indexes yielded undefined rate/pitch. */
export function legacySpeech(seat=0){const voice=CHARACTERS[seat%4]?.voice;return {rate:voice?.rate,pitch:voice?.pitch,volume:.85,language:'es-VE'};}
export const PERSONALITIES=Object.freeze(CHARACTERS.map(c=>Object.freeze({name:c.name,description:c.description,...c.dialogue})));
export function personality(id:number){return PERSONALITIES[characterId(id)];}
