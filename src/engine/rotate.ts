import type { Facing, Vector } from '~/hash/schema'

// Vectors are authored in player 1's canonical frame where forward = +y.
// A player's `facing` says which absolute direction their "forward" points;
// rotating a canonical vector maps it into that player's frame.
//   0   -> forward +y (identity)
//   90  -> forward +x  (clockwise quarter turn)
//   180 -> forward -y  (half turn)
//   270 -> forward -x  (counter-clockwise quarter turn)
// `+ 0` normalizes -0 to 0 so rotated vectors compare cleanly by value.
const norm = (n: number): number => n + 0

export const rotateVector = ([dx, dy]: Vector, facing: Facing): Vector => {
  switch (facing) {
    case 0:
      return [dx, dy]
    case 90:
      return [norm(dy), norm(-dx)]
    case 180:
      return [norm(-dx), norm(-dy)]
    case 270:
      return [norm(-dy), norm(dx)]
  }
}
