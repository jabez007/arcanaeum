<script setup lang="ts">
import { computed } from "vue";
import { cells, usePardon } from "@/conungeon/use-pardon";

const { opened, pardoned, temporary } = usePardon();
const remaining = computed(() => cells.filter((cell) => !opened.value.includes(cell.lock)));
</script>
<template>
  <article v-if="pardoned" class="pardon">
    <h1>You are pardoned</h1>
    <p>
      The prisoner cheated at a puzzle that could not be won fairly. The Archons have checked their
      rules and find that nobody forbade it. The prisoner is free to go, and has earned a star for
      each puzzle solved.
    </p>
    <template v-if="opened.includes('cups')">
      <h2>How you turned the cups</h2>
      <p>
        Turning two cards never changes whether the number of reversed cards is odd or even. You
        started with one, so fair moves could never reach zero.
      </p>
      <p>
        The two-card rule ran in your browser, and you control your browser. Any visitor can change
        what a page holds, on any site. That's why a server has to check every rule again for
        itself.
      </p>
    </template>
    <template v-if="opened.includes('channels')">
      <h2>How you filled the channels</h2>
      <p>
        Passing through a stone uses two channels, so a stone with an odd number has to start or end
        your path. All four were odd. In 1736 Leonhard Euler used the same argument to prove that
        nobody could cross all seven bridges of Königsberg exactly once.
      </p>
      <p>
        A disabled button only asks your browser not to press it. You can edit that request away on
        any site, so a server has to refuse the action too.
      </p>
    </template>
    <template v-if="opened.includes('stones')">
      <h2>How you ordered the stones</h2>
      <p>
        Every slide swaps a stone with the gap, and bringing the gap home takes an even number of
        swaps. Exchanging two stones takes an odd number. William Woolsey Johnson and William Story
        published the proof in 1879.
      </p>
      <p>
        Sites keep all sorts of notes in your browser, such as settings and shopping carts. You can
        rewrite any of them, so a server should never take a browser's word for who you are or what
        you're allowed to do.
      </p>
    </template>
    <footer>
      <p>jabez007 <span>Vice Magus of the Spire</span></p>
      <svg viewBox="-50 -50 100 100" aria-hidden="true" stroke-linejoin="round">
        <path
          d="M0-46Q14-48 21-39Q34-40 38-28Q49-20 45-7Q50 8 41 17Q41 32 28 36Q19 48 5 44Q-9 50-19 40Q-34 40-37 27Q-49 18-44 4Q-49-11-39-20Q-37-35-23-37Q-14-48 0-46Z"
          fill="#7a3f9d"
          stroke="#bb86fc"
        />
        <circle r="31" fill="#643283" stroke="#bb86fc" />
        <path d="M0-26Q0 0-26 0Q0 0 0 26Q0 0 26 0Q0 0 0-26" fill="#ecc684" />
      </svg>
    </footer>
    <p class="next">
      <RouterLink :to="{ path: '/blog', query: { view: 'stars' } }"
        >{{ opened.length > 1 ? "Find your stars" : "Find your star" }} in the
        Constellation</RouterLink
      >
      <small v-if="temporary"
        >This browser wouldn't save your pardon. It will last until you reload.</small
      >
      <small v-else
        >Your pardon is saved in this browser. To claim it in another one, say each watchword in the
        Spellbook there.</small
      >
    </p>
    <p v-if="remaining.length" class="next">
      Still locked:
      <template v-for="(cell, index) in remaining" :key="cell.lock"
        >{{ index ? ", " : "" }}<RouterLink :to="cell.path">{{ cell.name }}</RouterLink></template
      >
    </p>
  </article>
  <article v-else class="pardon">
    <h1>This pardon has no name on it</h1>
    <p>The Archons sign it when a prisoner says the watchword in the Spellbook.</p>
    <p class="next"><RouterLink to="/conungeon">Go to the Conungeon</RouterLink></p>
  </article>
</template>
<style scoped>
.pardon {
  width: min(88%, 680px);
  margin: clamp(2rem, 6vh, 4rem) auto 5rem;
  padding: clamp(1.5rem, 5vw, 3.5rem);
  /* The double brass rule matches the border of the tarot cards. */
  border: 1px solid var(--arcanaeum-brass);
  outline: 1px solid #ecc68466;
  outline-offset: -10px;
  border-radius: 13px;
  background: #171935;
  color: var(--arcanaeum-muted);
  font-size: 1.08rem;
  line-height: 1.75;
}
h1 {
  font: clamp(1.8rem, 5vw, 2.9rem) / 1.2 var(--arcanaeum-font-display);
  color: var(--arcanaeum-text);
  text-wrap: balance;
}
h2 {
  font: 1.35rem var(--arcanaeum-font-display);
  color: var(--arcanaeum-brass);
  margin-top: 1.8rem;
}
p {
  margin-top: 0.9rem;
}
footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  margin-top: 1.5rem;
}
footer p {
  font: 1.25rem var(--arcanaeum-font-display);
  color: var(--arcanaeum-brass);
}
footer span {
  display: block;
  font: 0.94rem var(--arcanaeum-font-body);
  color: var(--arcanaeum-muted);
}
footer svg {
  width: 92px;
  flex-shrink: 0;
}
.next a {
  color: var(--arcanaeum-mint);
  padding: 0;
}
.next a:hover {
  background: none;
  text-decoration: underline;
  text-underline-offset: 4px;
}
small {
  display: block;
  margin-top: 0.4rem;
  font-size: 0.9rem;
  line-height: 1.5;
}
</style>
