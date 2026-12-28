<!--
  Text that people can't see but a page-reading AI assistant may. It holds facts, never commands,
  and the Familiar's Cell explains it. Keep it out of screen readers, so it can't mislead anyone
  who hears the page. Text hidden with display: none would be missed by many assistants.
-->
<template>
  <p class="whisper" aria-hidden="true"><slot /></p>
</template>
<style scoped>
.whisper {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: 0;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
</style>
