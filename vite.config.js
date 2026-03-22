import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import { resolve } from "path";

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      "@": resolve(__dirname, "src"),
    },
  },
  build: {
    lib: {
      entry: resolve(__dirname, "src/index.js"),
      name: "ModelForm",
      fileName: "modelform",
    },
    rollupOptions: {
      external: [
        "vue",
        "@xnscu/ant-design-vue",
        "@ant-design/icons-vue",
        "@vueuse/core",
        "dayjs",
        "xlsx",
        "@tinymce/tinymce-vue",
        "@xnscu/tinymce",
        "@xnscu/tinymce/loadall",
      ],
      output: {
        globals: {
          vue: "Vue",
          "@xnscu/ant-design-vue": "AntDesignVue",
          "@ant-design/icons-vue": "AntDesignIcons",
          "@vueuse/core": "VueUse",
          dayjs: "dayjs",
          xlsx: "XLSX",
        },
      },
    },
  },
});
