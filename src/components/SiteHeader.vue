<script setup lang="ts">
import ArchiveSpellbook from "./ArchiveSpellbook.vue";
</script>
<template>
  <header class="masthead">
    <RouterLink class="brand" to="/"
      ><svg aria-hidden="true" viewBox="0 0 40 45" fill="none" stroke="#ecc684" stroke-width="1.3">
        <circle cx="20" cy="22" r="17" />
        <path d="M20 1L34 36H6Z M3 15L20 41L37 15Z" />
        <path fill="#ecc684" d="M20 12Q20 22 11 22Q20 22 20 31Q20 22 29 22Q20 22 20 12" /></svg
      >Archons' Arcanaeum</RouterLink
    >
    <nav aria-label="Main">
      <RouterLink to="/blog">Field notes</RouterLink>
      <RouterLink to="/#tools">Tools</RouterLink>
      <RouterLink to="/about">About</RouterLink>
      <a href="https://github.com/jabez007">GitHub ↗</a>
      <ArchiveSpellbook />
    </nav>
  </header>
</template>

<style scoped>
.masthead {
  position: relative;
  margin: 0 auto;
  width: min(88%, 1190px);
  padding: 1.5rem 0;
  border-bottom: 1px solid #bfbde336;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}
.brand svg {
  width: clamp(28px, 5vw, 40px);
}
.brand {
  display: flex;
  align-items: center;
  gap: 0.65rem;
  font: clamp(1.2rem, 3vw, 1.7rem) var(--arcanaeum-font-display);
  color: var(--arcanaeum-text);
}
nav {
  align-items: center;
  display: flex;
  flex-wrap: wrap;
  gap: clamp(0.65rem, 3vw, 2rem);
  font-size: 0.94rem;
}
nav a {
  color: var(--arcanaeum-mint);
}
a {
  padding: 0;
}
a:hover,
nav a[aria-current="page"]:not([href*="#tools"]) {
  background: none;
  text-decoration: underline;
  text-underline-offset: 5px;
}
@media (max-width: 760px) {
  nav {
    width: 100%;
  }
  .brand {
    max-width: calc(100% - 2.25rem);
  }
  .masthead {
    padding: 1rem 0;
  }
  nav {
    font-size: 0.875rem;
  }
}
</style>
