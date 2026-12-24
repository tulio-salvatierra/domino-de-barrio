import type {Tile} from './game';
export type PlacedTile = {id: string; x: number; y: number; angle: number; double: boolean};

/** Two independent fixed-slot arms, anchored at the opening tile.
 * Neither a left-end nor a right-end placement can relocate older tiles.
 * Reserve stable paths for the full 28-tile envelope.
 * `reach` is how many tiles fit beside the opening one before the arm turns:
 * a narrow table uses a smaller reach, so its tiles stay larger.
 */
export function tableLayout(tiles: Tile[], hand: number, anchorId = tiles[0]?.id, reach = 4): PlacedTile[] {
  if (!tiles.length) return [];
  const anchor = Math.max(0, tiles.findIndex(t => t.id === anchorId));
  const placed = new Map<string, PlacedTile>();
  function put(t: Tile, x: number, y: number, direction: number) {
    let seed = Math.imul(hand + 1, 2654435761);
    for (const c of t.id) seed = Math.imul(seed ^ c.charCodeAt(0), 16777619);
    const jitter = ((seed >>> 0) % 1000 / 1000 - .5);
    placed.set(t.id, {id: t.id, x: x + jitter, y: y + jitter,
      angle: direction + (t.a === t.b ? Math.PI / 2 : 0) + jitter * .035, double: t.a === t.b});
  }
  put(tiles[anchor], 360, 240, 0);
  function arm(list: Tile[], left: boolean) {
    let row = 0, column = 0;
    for (const t of list) {
      const count = row === 0 ? reach : reach * 2 + 1, sign = row % 2 === 0 ? 1 : -1;
      const y = 240 + row * 64;
      let x: number, py: number, direction: number;
      if (column === count) {
        x = 360 + sign * 64 * (reach + .5); py = y + 32; direction = Math.PI / 2;
        row++; column = 0;
      } else {
        x = row === 0 ? 424 + column * 64 : 360 + sign * 64 * (column - reach);
        py = y; direction = sign === 1 ? 0 : Math.PI; column++;
      }
      // A 180-degree spatial rotation and reversed traversal cancel for a→b.
      put(t, left ? 720 - x : x, left ? 480 - py : py, direction);
    }
  }
  arm(tiles.slice(0, anchor).reverse(), true);
  arm(tiles.slice(anchor + 1), false);
  return tiles.map(t => placed.get(t.id)!);
}
