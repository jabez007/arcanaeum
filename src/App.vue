<script setup lang="ts">
import ParticlesDiv from "@/components/ParticlesDiv.vue";
import PromptInjectionCanary from "@/components/PromptInjectionCanary.vue";
import { RouterView } from "vue-router";

import SiteHeader from "./components/SiteHeader.vue";
</script>

<template>
  <PromptInjectionCanary />
  <ParticlesDiv />
  <SiteHeader v-if="!$route.meta.embedded" />
  <main class="arcanaeum">
    <RouterView />
  </main>
  <PromptInjectionCanary />
</template>

<style scoped>
.arcanaeum {
  min-height: 100vh;
  width: 100%;
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: stretch;
  justify-content: center;
}
</style>
