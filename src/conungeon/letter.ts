import { cells } from "./use-pardon";

export const key = cells.map((cell) => cell.watchword).join("");

/**
 * The pardon, one number per character. Each is the character's code plus the code of the next
 * letter in the key, which repeats. To change the wording, keep to plain ASCII and run:
 *
 * node -p '[...process.argv[1]].map((c, i) => c.charCodeAt() + process.argv[2].charCodeAt(i % process.argv[2].length)).join()' "New words" oddlingleonhardwoolsey
 */
// prettier-ignore
export const sealed: readonly number[] = [
  195, 204, 201, 140, 217, 224, 208, 223, 212, 221, 211, 218, 129, 213, 204, 220, 208, 227, 209, 215,
  133, 218, 227, 132, 216, 212, 219, 211, 204, 140, 213, 228, 232, 226, 205, 215, 215, 151, 227, 215,
  205, 231, 133, 220, 222, 217, 208, 208, 137, 220, 214, 224, 133, 209, 211, 136, 216, 225, 210, 151,
  213, 208, 213, 229, 209, 242, 157, 132, 184, 212, 206, 142, 168, 222, 200, 215, 221, 214, 212, 146,
  204, 216, 229, 212, 140, 214, 205, 222, 210, 207, 201, 208, 137, 226, 207, 209, 206, 225, 142, 218,
  214, 222, 201, 234, 143, 208, 218, 215, 133, 223, 216, 210, 200, 140, 221, 214, 200, 224, 133, 221,
  221, 202, 208, 214, 221, 151, 213, 222, 222, 213, 198, 221, 212, 132, 205, 224, 151, 142, 187, 212,
  202, 143, 222, 218, 202, 229, 211, 229, 212, 225, 140, 220, 216, 153, 213, 214, 201, 209, 137, 226,
  214, 140, 204, 222, 156,
];

/** What the Archons wrote. The page needs it to recognize a visitor's own answer. */
export const pardon = sealed
  .map((number, index) => String.fromCharCode(number - key.charCodeAt(index % key.length)))
  .join("");

/**
 * Show a visitor's working copy, one entry per character. They may leave character codes,
 * characters or one joined string in it. Codes that are not printable stay as numbers.
 */
export function read(copy: unknown): string[] {
  if (typeof copy !== "string" && !Array.isArray(copy)) return [];
  return Array.from(copy, (entry: unknown) =>
    typeof entry === "number" && entry >= 32 && entry <= 126
      ? String.fromCharCode(entry)
      : String(entry),
  );
}
