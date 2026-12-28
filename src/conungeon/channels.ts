export type Stone = "North" | "West" | "East" | "South";
export interface Channel {
  name: string;
  joins: readonly [Stone, Stone];
  lit: boolean;
}
export interface Tablet {
  hand?: Stone;
  channels: Channel[];
}

const layout = [
  ["outer northwest", "North", "West"],
  ["inner northwest", "North", "West"],
  ["outer northeast", "North", "East"],
  ["inner northeast", "North", "East"],
  ["middle", "North", "South"],
  ["southwest", "West", "South"],
  ["southeast", "East", "South"],
] as const;

/**
 * These are the seven bridges of Königsberg. Every stone joins an odd number of channels, and
 * one unbroken path can leave at most two such stones, so no path lights all seven.
 */
export function carve(): Tablet {
  return {
    hand: undefined,
    channels: layout.map(([name, from, to]) => ({ name, joins: [from, to], lit: false })),
  };
}

/** Places a hand on a stone. It stays on the tablet until it is lifted. */
export function touch(tablet: Tablet, stone: Stone) {
  tablet.hand ??= stone;
}

/** Moves the hand along a channel. Crossing a lit channel puts it out. */
export function follow(tablet: Tablet, index: number) {
  const channel = tablet.channels[index];
  const [from, to] = channel.joins;
  if (tablet.hand !== from && tablet.hand !== to) return false;
  tablet.hand = tablet.hand === from ? to : from;
  channel.lit = !channel.lit;
  return true;
}

/** Keeps the lit channels, so a second path can finish what the first could not. */
export function lift(tablet: Tablet) {
  tablet.hand = undefined;
}

export function allLit(tablet: Tablet) {
  return tablet.channels.every((channel) => channel.lit);
}
