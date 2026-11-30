import type {ComponentProps} from 'react';
import type Character from './character';
/** Reserved portrait slot; character definitions and saved selections stay intact. */
export default function PlayerPortrait({seat}:ComponentProps<typeof Character>){
 return <span className="player-portrait" role="img" aria-label={`Espacio de retrato ${seat+1}`}><span aria-hidden="true">{seat+1}</span></span>;
}
