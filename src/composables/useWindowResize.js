import { watch } from "vue";
import { useBreakpoints, useWindowSize } from "@vueuse/core";

export function useWindowResize(options = {}) {
  const { mobileBreakpoint = 768, onResize: customOnResize } = options;

  const breakpoints = useBreakpoints({
    mobile: mobileBreakpoint,
  });
  const { width: windowWidth, height: windowHeight } = useWindowSize();
  const isMobile = breakpoints.smaller("mobile");

  if (customOnResize) {
    watch(
      [windowWidth, windowHeight, isMobile],
      () => {
        customOnResize({
          width: windowWidth.value,
          height: windowHeight.value,
          isMobile: isMobile.value,
        });
      },
      { immediate: true }
    );
  }

  return {
    windowWidth,
    windowHeight,
    isMobile,
  };
}
