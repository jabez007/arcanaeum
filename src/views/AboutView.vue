<script setup lang="ts">
import PromptInjectionCanary from "@/components/PromptInjectionCanary.vue";
import ArcaneIcon from "@/components/icons/ArcaneIcon.vue";
</script>
<template>
  <section class="about">
    <ArcaneIcon name="magus" :size="68" aria-hidden="true" />
    <h1>I'm Jimmy, better known as jabez007.</h1>
    <p>
      I build backend systems, automate things that annoy me, and occasionally turn perfectly
      functional laptops into temperamental servers.
    </p>
    <p>This is where I <RouterLink to="/blog">document the results</RouterLink>.</p>
    <h2>Alignment: Chaotic Helpful</h2>
    <p>
      I'm realistic enough to know every system has skeletons in the repo, sarcastic enough to name
      them properly, and helpful enough to document the exorcism afterward. Like Gandalf, but with
      fewer fireworks and more <code>git rebase</code>.
    </p>
    <h2>Behind the Vice Magus</h2>
    <p>
      I'm a backend architect. I've worked on banking integrations, kept Kubernetes clusters
      running, and maintained legacy .NET systems. These days I also mentor developers and help
      teams decide how their systems fit together.
    </p>
    <p>
      You'll usually find me in Neovim and tmux, working in Go, TypeScript, Python, or C#. My
      current interests include developer tools, modular AI agents, and seeing how much life I can
      squeeze out of <RouterLink to="/blog/proxmox-laptop-install">a $150 laptop</RouterLink>.
    </p>
    <h2>Find me elsewhere</h2>
    <div class="contact-links">
      <a href="https://github.com/jabez007" target="_blank" rel="noopener noreferrer">GitHub</a>
      <a href="https://linkedin.com/in/crafted-by-mccann" target="_blank" rel="noopener noreferrer"
        >LinkedIn</a
      >
      <a
        href="https://discord.com/users/308182638425014273"
        target="_blank"
        rel="noopener noreferrer"
        >Discord</a
      >
      <a href="https://www.npmjs.com/~jabez007" target="_blank" rel="noopener noreferrer">npm</a>
      <a href="https://pypi.org/user/jabez007/" target="_blank" rel="noopener noreferrer">PyPI</a>
    </div>

    <PromptInjectionCanary />
  </section>
</template>
<style scoped>
.about {
  width: min(88%, 710px);
  margin: clamp(2rem, 6vw, 5rem) auto;
  font-size: clamp(1.05rem, 2vw, 1.18rem);
  line-height: 1.8;
  color: var(--arcanaeum-muted);
}
.about svg {
  float: right;
  margin: 0 0 1rem 1rem;
  color: var(--arcanaeum-brass);
}
h1 {
  font-size: clamp(2rem, 5vw, 3.4rem);
  letter-spacing: -0.045em;
  line-height: 1.14;
  color: var(--arcanaeum-text);
  overflow-wrap: anywhere;
}
p,
.contact-links {
  margin-top: 1rem;
}
h2 {
  font: clamp(1.3rem, 3vw, 1.65rem) var(--arcanaeum-font-display);
  color: var(--arcanaeum-brass);
  margin-top: 2.5rem;
}
a {
  color: var(--arcanaeum-mint);
  padding: 0;
}
a:hover {
  background: none;
  text-decoration: underline;
}
.contact-links {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem 1.5rem;
}
</style>
