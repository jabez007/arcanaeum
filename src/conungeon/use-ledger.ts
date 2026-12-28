import { onMounted, onUnmounted } from "vue";
import type { Cup } from "./cups";

/** What the page hands to visitors in their browser console. */
export type Ledger = { cards: Cup[] } | { letter: number[] };

declare global {
  interface Window {
    conungeon?: Ledger;
  }
}

// Production builds hide component state from the console, so hand it over on purpose.
export function useLedger(ledger: Ledger, note: string, rows?: object[]) {
  onMounted(() => {
    window.conungeon = ledger;
    console.log(
      "%cYou found the gaoler's ledger.",
      "font: 1.4em Georgia, serif; color: #b98a3c",
      `\n\n${note}\n\nType commands here yourself. Never paste code you don't understand into a console.`,
    );
    if (rows) console.table(rows);
  });
  onUnmounted(() => {
    if (window.conungeon === ledger) delete window.conungeon;
  });
}
