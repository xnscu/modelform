import { inject } from "vue";

export const MODELFORM_CONFIG_KEY = Symbol("modelform-config");

export function useModelFormConfig() {
  const config = inject(MODELFORM_CONFIG_KEY);
  if (!config) {
    throw new Error(
      "[@xnscu/modelform] 未检测到配置，请先调用 app.use(createModelForm({...}))"
    );
  }
  return config;
}
