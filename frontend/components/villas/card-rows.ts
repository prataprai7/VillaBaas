export type CardSize = "third" | "wide" | "half" | "full";

/**
 * Rows take turns: two cards with one of them wide, then three. The last row
 * is always full, so no card is left alone beside an empty space.
 */
export function cardSizes(count: number): CardSize[] {
  const sizes: CardSize[] = [];
  let wideFirst = true;
  let pair = true;
  while (sizes.length < count) {
    const left = count - sizes.length;
    const usePair: boolean = left === 2 || left === 4 || (pair && left !== 3 && left !== 1);
    if (left === 1) sizes.push("full");
    else if (usePair) {
      sizes.push(...(wideFirst ? (["wide", "third"] as const) : (["third", "wide"] as const)));
      wideFirst = !wideFirst;
    } else sizes.push("third", "third", "third");
    pair = !usePair;
  }
  return sizes;
}
