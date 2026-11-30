import {CHARACTER_REVISIONS,pinCharacterRevisions,type CharacterRevision} from './revisions';
export class CharacterCompatibilityError extends Error{
 constructor(message?:string){super(message??'La mesa usa una revisión de personajes que esta versión no puede cargar. Recarga la página para actualizar; tu asiento sigue reservado.');this.name='CharacterCompatibilityError';}
}
/** Check before adopting a room response so stale clients never render unknown history. */
export function assertClientRevisions(snapshot:{players:({character?:number}|null)[];hand:number;characterRevisions?:CharacterRevision[]},registry=CHARACTER_REVISIONS){
 try{return pinCharacterRevisions(snapshot.players.map((p,i)=>p?.character??i),snapshot.hand,snapshot.characterRevisions,registry);}catch{throw new CharacterCompatibilityError();}
}
