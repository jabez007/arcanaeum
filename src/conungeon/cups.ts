export interface Cup {
  name: "Page" | "Knight" | "Ace";
  upright: boolean;
}

export function deal(reversed = Math.floor(Math.random() * 3)): Cup[] {
  return (["Page", "Knight", "Ace"] as const).map((name, index) => ({
    name,
    upright: index !== reversed,
  }));
}

/**
 * The only move the table allows. Turning two cards never changes whether the number of
 * reversed cards is odd or even. The deal starts with one, so this move cannot reach zero.
 */
export function turnPair(cups: Cup[], first: number, second: number) {
  if (first === second) return;
  cups[first].upright = !cups[first].upright;
  cups[second].upright = !cups[second].upright;
}

export function allUpright(cups: Cup[]) {
  return cups.every((cup) => cup.upright);
}
