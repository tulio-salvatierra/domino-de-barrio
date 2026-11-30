// Compatibility facade: numeric API and ordered dialogue remain unchanged.
export {PERSONALITIES,personality,characterId} from './characters/legacy';
export function dramaLevel(count:number){return Math.min(3,Math.max(1,count));}
