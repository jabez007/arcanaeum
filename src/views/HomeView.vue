<script setup lang="ts">
import { ref } from "vue";
import AppCard from "@/components/AppCard.vue";
import LaptopPlate from "@/components/LaptopPlate.vue";
import PromptInjectionCanary from "@/components/PromptInjectionCanary.vue";
import { laptop } from "@/blog/investigations";
const active = ref("");
</script>
<template>
  <PromptInjectionCanary />
  <div class="home">
    <section class="feature">
      <div>
        <p class="byline">From the homelab of jabez007</p>
        <h1>{{ laptop.title }}</h1>
        <p class="intro">{{ laptop.introduction }}</p>
        <ol>
          <li v-for="chapter in laptop.chapters" :key="chapter.slug">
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
      </div>
      <LaptopPlate :active="active" interactive />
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
        title="The Forgotten Pepper"
        icon="pepper"
        description="Read my kitchen experiments"
        to="https://theforgottenpepper.com"
      />
    </nav>
  </div>
  <PromptInjectionCanary />
</template>
<style scoped>
.home {
  width: min(88%, 1190px);
  margin: auto;
}
.feature {
  display: grid;
  grid-template-columns: 46% 54%;
  align-items: center;
  padding: clamp(2rem, 5vh, 4rem) 0;
}
.feature svg {
  width: 100%;
  display: block;
}
h1 {
  font: 600 clamp(46px, 4.65vw, 70px) / 1.06 var(--arcanaeum-font-body);
  letter-spacing: -0.053em;
  margin: 21px 0 23px;
  text-wrap: balance;
}
.intro {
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
  list-style: none;
  max-width: 430px;
}
li a {
  display: flex;
  align-items: center;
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
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 30px 0 40px;
  border-top: 1px solid var(--archive-rule);
  gap: 22px;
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
  .feature svg {
    margin: 12px auto 0;
    width: min(390px, 90%);
  }
  #tools {
    flex-direction: column;
    align-items: start;
  }
  li a {
    font-size: 15px;
    gap: 10px;
    padding: 9px 0;
  }
}
</style>
