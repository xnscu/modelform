<template>
  <a-button v-bind="mergedAttrs" :size="buttonSize">
    <slot />
    <template v-for="name in namedSlotNames" #[name]="scope">
      <slot :name="name" v-bind="scope || {}" />
    </template>
  </a-button>
</template>

<script setup>
import { computed, useSlots, useAttrs } from "vue";
import { useBreakpoints } from "@vueuse/core";
import { Button as AButton } from "@xnscu/ant-design-vue";

const slots = useSlots();
const attrs = useAttrs();

const breakpoints = useBreakpoints({
  mobile: 640,
});

const namedSlotNames = computed(() => Object.keys(slots).filter((name) => name !== "default"));

const isMobile = breakpoints.smaller("mobile");

const buttonSize = computed(() => (isMobile.value ? "large" : "middle"));

const mergedAttrs = computed(() => {
  const { size, ...rest } = attrs;
  return rest;
});
</script>
