export const SIZE = 15;
export const CENTER = 112;
export const POINTS = Object.freeze({A:1,B:3,C:3,D:2,E:1,F:4,G:2,H:4,I:1,J:8,K:5,L:1,M:3,N:1,O:1,P:3,Q:10,R:1,S:1,T:1,U:1,V:4,W:4,X:8,Y:4,Z:10,'?':0});

// One quadrant of the mirror-symmetric board. Lowercase: letter; uppercase: word.
const quadrant = ['T..d...T','.D...t..','..D...d.','d..D...d','....D...','.t...t..','..d...d.','T..d...D'];
export function bonus(cell) {
  const r = Math.floor(cell / SIZE), c = cell % SIZE;
  return quadrant[Math.min(r, 14-r)][Math.min(c, 14-c)];
}
export function coordinate(cell) { return String.fromCharCode(65 + cell % SIZE) + (1 + Math.floor(cell / SIZE)); }
// A blank remains lowercase on the board and never gains a face value.
export function value(tile) { return POINTS[tile] ?? 0; }
