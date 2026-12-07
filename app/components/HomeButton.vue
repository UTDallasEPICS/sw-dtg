<script setup lang="ts">
  // Top-left button back to the homepage. Pass confirmMessage on pages where
  // leaving by accident is costly (lobbies, game).
  const props = defineProps<{ confirmMessage?: string }>()

  function goHome() {
    if (props.confirmMessage && !window.confirm(props.confirmMessage)) return
    return navigateTo('/homepage')
  }
</script>

<template>
  <UButton
    icon="i-heroicons-home-20-solid"
    color="neutral"
    variant="ghost"
    size="xl"
    aria-label="Home"
    class="absolute top-2 left-2 z-10 text-gray-900"
    @click="goHome"
  />
</template>
