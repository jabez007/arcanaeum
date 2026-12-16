<template>
  <header class="masthead">
    <RouterLink class="brand" to="/">Archons' Arcanaeum</RouterLink>
    <nav aria-label="Main">
      <RouterLink to="/blog">Field notes</RouterLink>
      <RouterLink to="/#tools">Tools</RouterLink>
      <RouterLink to="/about">About</RouterLink>
      <a href="https://github.com/jabez007">GitHub ↗</a>
    </nav>
  </header>
</template>

<style scoped>
.masthead {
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
.brand {
  font: clamp(1.2rem, 3vw, 1.7rem) var(--arcanaeum-font-display);
  color: var(--arcanaeum-text);
}
nav {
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
  .masthead {
    padding: 1rem 0;
  }
  nav {
    font-size: 0.875rem;
  }
}
</style>
