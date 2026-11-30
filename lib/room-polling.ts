/** Delay after each response; hidden and closed tables make no recurring requests. */
export function roomPollDelay(game:{phase:string;turn:number;seat:number}|null):number|null{
 if(game?.phase==='closed')return null;
 if(!game)return 2000;
 if(game.phase==='playing')return game.turn===game.seat?4000:1000;
 // Another player can deal or start a rematch while this result is visible.
 return game.phase==='lobby'?3000:1000;
}
