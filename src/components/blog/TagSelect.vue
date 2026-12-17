<script setup lang="ts">
import { computed, ref } from "vue";
const props = defineProps<{
  allTags: string[];
  selectedTags: string[];
  getTagCount: (tag: string) => number;
}>();
const emit = defineEmits<{ toggle: [tag: string] }>();
const search = ref("");
const visible = computed(() =>
  props.allTags.filter((tag) => tag.toLowerCase().includes(search.value.trim().toLowerCase())),
);
</script>
<template>
  <fieldset>
    <legend>Match all selected tags</legend>
    <input v-model="search" type="search" aria-label="Find a tag" placeholder="Find a tag" />
    <div class="choices">
      <label v-for="tag in visible" :key="tag">
        <input
          type="checkbox"
          :checked="selectedTags.includes(tag)"
          @change="emit('toggle', tag)"
        />
        {{ tag }} ({{ getTagCount(tag) }})
      </label>
      <p v-if="!visible.length" role="status">No matching tags.</p>
    </div>
  </fieldset>
</template>
<style scoped>
fieldset {
  min-width: 0;
  border: 0;
}
legend {
  color: var(--arcanaeum-text);
}
input[type="search"] {
  width: 100%;
  background: var(--arcanaeum-ink);
  border: 1px solid #6d7192;
  border-radius: 0.5rem;
  font: inherit;
  color: inherit;
  padding: 0.65rem;
  margin: 0.6rem 0;
}
input::placeholder {
  color: var(--arcanaeum-muted);
}
.choices {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 225px), 1fr));
  max-height: 13rem;
  overflow-y: auto;
  padding: 0.4rem;
  gap: 0.25rem;
}
label {
  display: flex;
  align-items: center;
  gap: 0.65rem;
  cursor: pointer;
  min-height: 2.5rem;
  overflow-wrap: anywhere;
  font-size: 0.92rem;
}
label:has(:checked) {
  color: var(--arcanaeum-mint);
}
input[type="checkbox"] {
  width: 1rem;
  height: 1rem;
  flex-shrink: 0;
  accent-color: var(--arcanaeum-mint);
}
</style>
