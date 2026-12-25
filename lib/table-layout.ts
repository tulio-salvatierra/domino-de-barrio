import type {Tile} from './game';
export type PlacedTile = {id: string; x: number; y: number; angle: number; double: boolean};

/** A tile covers 2 x 1 units, including the hairline between neighbors. */
export const UNIT = 31;
const LONG = UNIT * 2, HALF = UNIT / 2;

/** Two independent arms, anchored at the opening tile, laid edge to edge.
 * A placement depends only on the tiles between it and the opening one, so
 * neither a left-end nor a right-end play can relocate older tiles.
 * Doubles always sit crosswise, touching both neighbors at their middle.
 * A turn hangs from the end square of the row, and the next row leaves from its
 * far square: rows are two units apart, so crosswise doubles never collide.
 * A double that reaches the turn lies across the way down, one more unit.
 * `reach` is how many tiles fit beside the opening one before the arm turns:
 * a narrow table uses a smaller reach, so its tiles stay larger.
 */
export function tableLayout(tiles: Tile[], anchorId = tiles[0]?.id, reach = 4): PlacedTile[] {
  if (!tiles.length) return [];
  const anchor = Math.max(0, tiles.findIndex(t => t.id === anchorId));
  const placed = new Map<string, PlacedTile>();
  const isDouble = (t: Tile) => t.a === t.b;
  const limit = UNIT + LONG * reach;
  placed.set(tiles[anchor].id, {id: tiles[anchor].id, x: 360, y: 240,
    angle: isDouble(tiles[anchor]) ? Math.PI / 2 : 0, double: isDouble(tiles[anchor])});
  function arm(list: Tile[], left: boolean) {
    // `edge` is how far the row has advanced from the center in its own direction.
    let sign = 1, y = 0, drop = 0, edge = isDouble(tiles[anchor]) ? HALF : UNIT;
    for (const t of list) {
      const room = limit - edge;
      let x: number, ty = y, angle = sign === 1 ? 0 : Math.PI;
      if (isDouble(t) && room < UNIT + LONG) {
        // Too close to the end for a double and the tile after it: start down here.
        x = sign * (edge - HALF); ty = y + UNIT; angle = 0; drop = UNIT;
      } else if (drop || room < LONG) {
        x = sign * (edge - HALF); ty = y + drop + HALF + UNIT; angle = Math.PI / 2;
        y += drop + LONG; drop = 0; edge = UNIT - edge; sign = -sign;
      } else {
        const length = isDouble(t) ? UNIT : LONG;
        x = sign * (edge + length / 2); edge += length;
        if (isDouble(t)) angle += Math.PI / 2;
      }
      // The left arm is the right one turned half a circle; its reversed
      // traversal cancels that turn for a→b, so the angle stays.
      placed.set(t.id, {id: t.id, x: 360 + (left ? -x : x), y: 240 + (left ? -ty : ty), angle, double: isDouble(t)});
    }
  }
  arm(tiles.slice(0, anchor).reverse(), true);
  arm(tiles.slice(anchor + 1), false);
  return tiles.map(t => placed.get(t.id)!);
}
