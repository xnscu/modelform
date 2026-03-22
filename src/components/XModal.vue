<template>
  <a-modal v-bind="mergedAttrs" :style="mergedStyle">
    <template #title v-if="draggable && !isMobile">
      <div ref="modalTitleRef" style="width: 100%; cursor: move">
        {{ attrs.title }}
      </div>
    </template>

    <template #modalRender="{ originVNode }" v-if="draggable && !isMobile">
      <div :style="transformStyle">
        <component :is="originVNode" />
      </div>
    </template>

    <template #closeIcon>
      <div class="custom-close-icon">
        <CloseOutlined />
      </div>
    </template>
    <slot />
    <template v-for="name in namedSlotNames" #[name]="scope">
      <slot :name="name" v-bind="scope || {}" />
    </template>
  </a-modal>
</template>

<script setup>
import { computed, useSlots, useAttrs, ref, watch, watchEffect } from "vue";
import { useBreakpoints, useDraggable } from "@vueuse/core";
import { Modal as AModal } from "@xnscu/ant-design-vue";
import { CloseOutlined } from "@ant-design/icons-vue";

defineOptions({
  inheritAttrs: false,
});

const props = defineProps({
  draggable: {
    type: Boolean,
    default: true,
  },
});

const slots = useSlots();
const attrs = useAttrs();

const breakpoints = useBreakpoints({
  mobile: 640,
});

const isMobile = breakpoints.smaller("mobile");

const modalTitleRef = ref(null);
const { x, y, isDragging } = useDraggable(modalTitleRef);

const startX = ref(0);
const startY = ref(0);
const startedDrag = ref(false);
const transformX = ref(0);
const transformY = ref(0);
const preTransformX = ref(0);
const preTransformY = ref(0);
const dragRect = ref({ left: 0, right: 0, top: 0, bottom: 0 });

watch([x, y], () => {
  if (!startedDrag.value && modalTitleRef.value) {
    startX.value = x.value;
    startY.value = y.value;
    const bodyRect = document.body.getBoundingClientRect();
    const titleRect = modalTitleRef.value.getBoundingClientRect();
    dragRect.value.right = bodyRect.width - titleRect.width;
    dragRect.value.bottom = bodyRect.height - titleRect.height;
    preTransformX.value = transformX.value;
    preTransformY.value = transformY.value;
  }
  startedDrag.value = true;
});

watch(isDragging, (val) => {
  if (!val) {
    startedDrag.value = false;
  }
});

watchEffect(() => {
  if (startedDrag.value && props.draggable && !isMobile.value) {
    transformX.value =
      preTransformX.value +
      Math.min(Math.max(dragRect.value.left, x.value), dragRect.value.right) -
      startX.value;
    transformY.value =
      preTransformY.value +
      Math.min(Math.max(dragRect.value.top, y.value), dragRect.value.bottom) -
      startY.value;
  }
});

const transformStyle = computed(() => {
  return {
    transform: `translate(${transformX.value}px, ${transformY.value}px)`,
  };
});

watch(
  () => attrs.visible || attrs.open,
  (val) => {
    if (val) {
      transformX.value = 0;
      transformY.value = 0;
      preTransformX.value = 0;
      preTransformY.value = 0;
    }
  },
);

const namedSlotNames = computed(() =>
  Object.keys(slots).filter((name) => {
    if (name === "default") return false;
    if (props.draggable && !isMobile.value && name === "title") return false;
    return true;
  }),
);

const mergedStyle = computed(() => ({
  maxWidth: "100vw",
  ...(attrs.width ? {} : { width: isMobile.value ? "100%" : "40%" }),
  ...attrs.style,
}));

const mergedAttrs = computed(() => {
  const { style, title, ...rest } = attrs;
  return rest;
});
</script>

<style scoped>
.custom-close-icon {
  color: #ff4d4f;
  font-size: 16px;
  cursor: pointer;
  z-index: 9999;
  transition: all 0.2s ease;
}

.custom-close-icon:hover {
  color: #ff7875;
  background-color: rgba(255, 77, 79, 0.1);
}

@media (max-width: 640px) {
  .custom-close-icon {
    position: absolute;
    top: -10px;
    right: -10px;
    padding: 4px;
    border-radius: 4px;
  }
}
</style>
