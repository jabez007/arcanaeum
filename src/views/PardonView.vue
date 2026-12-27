<script setup lang="ts">
import CipheredLetter from "@/components/CipheredLetter.vue";
import WaxSeal from "@/components/WaxSeal.vue";
import { pardon } from "@/conungeon/letter";
import { cells, familiar, usePardon } from "@/conungeon/use-pardon";

const { stars, broken, unsealed, pardoned, temporary, decipher } = usePardon();
</script>
<template>
  <article v-if="pardoned" class="pardon">
    <h1>You are pardoned</h1>
    <p class="letter">{{ pardon }}</p>
    <h2>How you turned the cups</h2>
    <p>
      Turning two cards never changes whether the number of reversed cards is odd or even. You
      started with one, so fair moves could never reach zero.
    </p>
    <p>
      The two-card rule ran in your browser, and you control your browser. Any visitor can change
      what a page holds, on any site. That's why a server has to check every rule again for itself.
    </p>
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
    <h2>How you read the letter</h2>
    <p>
      The scribe added the watchwords to the letter, so taking them away brought it back. Giovan
      Battista Bellaso described this kind of cipher in 1553, though it is usually named after
      Blaise de Vigenère.
    </p>
    <p>
      The watchwords were in this site's code all along. A site sends your browser everything its
      pages need, and you can read all of it. That's why a secret should never go in there.
    </p>
    <footer>
      <p>jabez007 <span>Vice Magus of the Spire</span></p>
      <WaxSeal />
    </footer>
    <p class="next">
      <RouterLink :to="{ path: '/blog', query: { view: 'stars' } }"
        >Find your stars in the Constellation</RouterLink
      >
      <small v-if="temporary"
        >This browser wouldn't save your pardon. It will last until you reload.</small
      >
      <small v-else
        >Your pardon is saved in this browser. To claim it in another one, say the watchwords in the
        Spellbook there and decipher the letter again.</small
      >
    </p>
    <p v-if="!stars.includes(familiar.lock)" class="next">
      One cell is left, and your pardon doesn't depend on it. It is about AI assistants.
      <RouterLink :to="familiar.path">Meet the familiar</RouterLink>
    </p>
  </article>
  <article v-else-if="unsealed" class="pardon">
    <CipheredLetter @deciphered="decipher" />
  </article>
  <article v-else class="pardon">
    <h1>This pardon is sealed</h1>
    <p>
      The Archons closed it with three seals, one for each cell. Say a cell's watchword in the
      Spellbook to break its seal.
    </p>
    <ul>
      <li v-for="cell in cells" :key="cell.lock">
        <WaxSeal :broken="broken.includes(cell.lock)" />
        <RouterLink :to="cell.path">{{ cell.name }}</RouterLink>
        {{ broken.includes(cell.lock) ? "Broken" : "Sealed" }}
      </li>
    </ul>
    <p v-if="temporary">
      <small>This browser won't save your progress. It will last until you reload.</small>
    </p>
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
/* These also style the letter, and :where() lets its own rules win. */
:where(.pardon) :deep(h1) {
  font: clamp(1.8rem, 5vw, 2.9rem) / 1.2 var(--arcanaeum-font-display);
  color: var(--arcanaeum-text);
  text-wrap: balance;
}
h2 {
  font: 1.35rem var(--arcanaeum-font-display);
  color: var(--arcanaeum-brass);
  margin-top: 1.8rem;
}
:where(.pardon) :deep(p) {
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
  flex-shrink: 0;
}
.letter {
  font-size: 1.25rem;
  line-height: 1.6;
  color: var(--arcanaeum-text);
}
ul {
  list-style: none;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 1rem;
  margin-top: 2rem;
  text-align: center;
  line-height: 1.5;
}
ul svg {
  max-width: 100%;
  margin: 0 auto 0.8rem;
}
ul a {
  display: block;
}
ul a,
.next a {
  color: var(--arcanaeum-mint);
  padding: 0;
}
ul a:hover,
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
