<script setup lang="ts">
import { ref, computed, watch } from "vue";
import { useRoute } from "vue-router";
import InstrumentPlate from "@/components/InstrumentPlate.vue";
import SubjectGlyph from "@/components/SubjectGlyph.vue";
import AppCard from "@/components/AppCard.vue";
import LaptopPlate from "@/components/LaptopPlate.vue";
import PlateLights from "@/components/PlateLights.vue";
import PromptInjectionCanary from "@/components/PromptInjectionCanary.vue";
import ArchiveShelf from "@/components/ArchiveShelf.vue";
import { investigations, featuredInvestigation } from "@/blog/investigations";
const route = useRoute();
const item = computed(
  () => investigations.find((entry) => entry.id === route.query.plate) ?? featuredInvestigation,
);
const active = ref("");
const activated = ref(false);
watch(item, () => {
  active.value = "";
  activated.value = false;
});
</script>
<template>
  <PromptInjectionCanary />
  <div class="home" :class="{ aurora: route.query.sky === 'midnight' }">
    <section class="feature">
      <div class="overview">
        <p class="byline">
          {{
            route.query.sky === "midnight"
              ? "Midnight at the Spire"
              : "From the homelab of jabez007"
          }}
        </p>
        <h1 aria-live="polite">
          <span :key="item.id">{{ item.title }}</span>
        </h1>
        <template v-for="entry in investigations" :key="entry.id">
          <p class="intro" :inert="entry !== item">{{ entry.introduction }}</p>
          <ol :inert="entry !== item">
            <li v-for="chapter in entry.chapters" :key="chapter.slug">
              <RouterLink
                :to="'/blog/' + chapter.slug"
                @focus="active = chapter.number"
                @blur="active = ''"
                @mouseenter="active = chapter.number"
                @mouseleave="active = ''"
              >
                <span aria-hidden="true">{{ chapter.number }}</span>
                {{ chapter.label }}
              </RouterLink>
            </li>
          </ol>
        </template>
        <nav class="plates" aria-label="Illustrated investigations">
          <RouterLink
            v-for="entry in investigations"
            :key="entry.id"
            :to="{
              path: '/',
              query: { ...route.query, plate: entry.id },
              state: { switchPlate: true },
              force: true,
            }"
            replace
            :aria-current="entry === item ? 'page' : 'false'"
            :class="{ chosen: entry === item }"
          >
            <SubjectGlyph :item="entry" />{{ entry.subject }}
          </RouterLink>
        </nav>
      </div>
      <div class="instrument">
        <LaptopPlate v-if="item.id === 'proxmox'" :active="active" interactive />
        <button
          v-else-if="item.experiment"
          :key="item.id"
          type="button"
          :aria-pressed="activated"
          @click="activated = !activated"
        >
          <InstrumentPlate :item="item" :active="activated" />
          <span>{{ activated ? item.experiment.reset : item.experiment.action }}</span>
        </button>
        <PlateLights />
        <p role="status">{{ activated ? item.experiment?.result : "" }}</p>
      </div>
    </section>
    <nav id="tools" aria-label="Tools and projects" tabindex="-1">
      <AppCard
        title="CryptoTron"
        icon="cipher"
        description="Experiment with ciphers"
        :to="{ name: 'cryptotron-home' }"
      />
      <AppCard
        title="Heur Aegis DEX"
        icon="aegis"
        description="Plan a Pokémon team"
        :to="{ name: 'heur-aegis-dex' }"
      />
      <AppCard
        title="The Conungeon"
        icon="gaol"
        description="Escape an unfair puzzle"
        :to="{ name: 'conungeon' }"
      />
      <AppCard
        title="The Forgotten Pepper"
        icon="pepper"
        description="My wife’s kitchen adventures"
        to="https://theforgottenpepper.com"
      />
    </nav>
    <ArchiveShelf />
  </div>
  <PromptInjectionCanary />
</template>
<style scoped>
.home {
  width: min(88%, 1190px);
  margin: auto;
}
.aurora .feature {
  --plate-brightness: 1.35;
  position: relative;
  isolation: isolate;
}
.aurora .feature::before {
  content: "";
  position: absolute;
  inset: 0;
  z-index: -1;
  pointer-events: none;
  background:
    radial-gradient(ellipse at 65% 40%, #31e2bb30, transparent 50%),
    radial-gradient(ellipse at 45% 73%, #8c46de44, transparent 60%);
  filter: blur(20px);
  animation: aurora 3s ease-out;
}
@keyframes aurora {
  from {
    opacity: 0;
    transform: translateY(5%);
  }
}
.feature {
  display: grid;
  grid-template-columns: 46% 54%;
  align-items: center;
  padding: clamp(2rem, 5vh, 4rem) 0;
}
/* The longest introduction and chapter list set the rows at the current width. */
.overview {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
}
.overview [inert] {
  visibility: hidden;
}
.overview > :is(.intro, ol):not([inert]),
h1 span,
.instrument > :is(svg, button) {
  animation: reveal 180ms ease-out;
}
@keyframes reveal {
  from {
    opacity: 0.25;
  }
}
.instrument svg {
  width: 100%;
  display: block;
}
.plates {
  display: flex;
  gap: 0.25rem;
  margin-top: 1.7rem;
  max-width: 430px;
  justify-content: space-between;
}
.plates a {
  display: grid;
  justify-items: center;
  white-space: nowrap;
  gap: 0.45rem;
  padding: 0.5rem 0.15rem;
  color: var(--arcanaeum-muted);
  font-size: clamp(0.72rem, 1.2vw, 0.87rem);
  border-bottom: 2px solid transparent;
  transition-property: color, border-color;
}
.plates a:hover,
.plates a:focus-visible,
.plates a.chosen {
  color: var(--arcanaeum-brass);
  background: none;
  border-color: currentColor;
}
.instrument {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  isolation: isolate;
  text-align: center;
}
/* Keep the lights behind the drawing and clear of the experiment result. */
.instrument > :not(p) {
  grid-area: 1 / 1;
}
.instrument button {
  display: block;
  position: relative;
  width: 100%;
  font: inherit;
  border: none;
  color: var(--arcanaeum-mint);
  cursor: pointer;
  background: none;
}
.instrument button span {
  position: absolute;
  top: 100%;
  left: 50%;
  transform: translateX(-50%);
  width: max-content;
  max-width: 100%;
  border-bottom: 1px dotted;
  padding: 0.3rem 0;
}
.instrument button:focus-visible {
  outline: none;
  box-shadow: none;
}
.instrument button:focus-visible span {
  outline: 2px solid var(--arcanaeum-mint);
  outline-offset: 5px;
}
.instrument button:hover span {
  color: var(--arcanaeum-brass);
}
.instrument svg {
  max-height: clamp(320px, 49vh, 520px);
}
.instrument p {
  color: var(--arcanaeum-muted);
  min-height: 3lh;
  width: 100%;
  max-width: 460px;
  margin: 3rem auto 0;
  font-size: 0.94rem;
}
h1 {
  min-height: 2lh;
  max-width: 7em;
  font: 600 clamp(46px, 4.65vw, 70px) / 1.06 var(--arcanaeum-font-body);
  letter-spacing: -0.053em;
  margin: 21px 0 23px;
  text-wrap: balance;
}
h1 span {
  font-weight: inherit;
}
.intro {
  grid-area: 3 / 1;
  max-width: 460px;
  color: var(--arcanaeum-muted);
  font-size: 18px;
  margin: 0 0 26px;
}
.byline {
  color: var(--arcanaeum-brass);
  font: 16px var(--arcanaeum-font-display);
}
ol {
  grid-area: 4 / 1;
  list-style: none;
  max-width: 430px;
}
li a {
  display: flex;
  align-items: center;
  transition-property: color;
  gap: 16px;
  color: var(--arcanaeum-mint);
  padding: 12px 0;
  border-bottom: 1px solid var(--archive-rule);
  font-weight: 500;
}
li a:after {
  content: "→";
  margin-left: auto;
}
li a:hover,
li a:focus-visible {
  background: none;
  color: var(--arcanaeum-text);
}
li span {
  font: 16px Georgia;
  border: 1px solid #bfaf8270;
  color: var(--arcanaeum-brass);
  border-radius: 50%;
  flex: 0 0 29px;
  height: 29px;
  display: grid;
  place-items: center;
}
#tools {
  display: grid;
  grid-template-columns: repeat(4, max-content);
  justify-content: space-between;
  justify-items: start;
  padding: 30px 0 40px;
  border-top: 1px solid var(--archive-rule);
  gap: 22px 12px;
}
/* Each breakpoint keeps the longest tool name on one line. */
@media (max-width: 1149px) {
  #tools {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@media (max-width: 639px) {
  #tools {
    grid-template-columns: minmax(0, 1fr);
  }
}
@media (max-width: 850px) {
  .feature {
    display: flex;
    flex-direction: column;
    padding: 25px 0 28px;
    align-items: stretch;
  }
  h1 {
    font-size: clamp(36px, 10vw, 50px);
    margin: 13px 0 12px;
  }
  .intro {
    font-size: 16px;
    margin-bottom: 12px;
  }
  .instrument {
    margin: 12px auto 0;
    width: min(390px, 90%);
  }
  .overview ol,
  .plates {
    max-width: none;
  }
  .plates {
    margin-top: 0.8rem;
  }
  .instrument svg {
    max-height: 265px;
  }
  .instrument p {
    min-height: 4lh;
  }
  li a {
    font-size: 15px;
    gap: 10px;
    padding: 9px 0;
  }
}
@media (min-width: 680px) and (max-width: 850px) {
  .feature {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    column-gap: 1.5rem;
    align-items: start;
  }
  /* Lift the text into the outer grid so the picker can span below the drawing. */
  .overview {
    display: contents;
  }
  .byline {
    grid-area: 1 / 1;
  }
  h1 {
    grid-area: 2 / 1;
    font-size: 2.5rem;
  }
  .plates {
    grid-area: 5 / 1 / 6 / 3;
  }
  .instrument {
    grid-area: 1 / 2 / 5 / 3;
    align-self: center;
    width: 100%;
    margin: 0;
  }
}
@media (max-width: 26rem) and (prefers-reduced-motion: no-preference) {
  /* Leave room for the pause control beside the caption, even when it wraps. */
  .instrument button span {
    left: 0;
    right: 3rem;
    transform: none;
    max-width: calc(100% - 3rem);
    margin-inline: auto;
    text-wrap: balance;
  }
  .instrument p {
    margin-top: 4.5rem;
  }
}
@media (max-width: 380px) {
  .plates {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
  }
  .plates a {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0.75rem 0;
    gap: 0.3rem;
  }
  .plates svg {
    width: 20px;
    height: 20px;
  }
}
</style>
