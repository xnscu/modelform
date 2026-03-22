import { MODELFORM_CONFIG_KEY } from "./utils/inject-keys.js";

import ModelForm from "./components/ModelForm.vue";
import ModelFormWidget from "./components/ModelFormWidget.vue";
import ModelFormTableField from "./components/ModelFormTableField.vue";
import ModelFieldRender from "./components/ModelFieldRender.vue";
import ModelDetail from "./components/ModelDetail.vue";
import ModelEditForm from "./components/ModelEditForm.vue";
import ModelBatchButton from "./components/ModelBatchButton.vue";
import XModal from "./components/XModal.vue";
import XButton from "./components/XButton.vue";
import XlsxReadButton from "./components/XlsxReadButton.vue";

export {
  ModelForm,
  ModelFormWidget,
  ModelFormTableField,
  ModelFieldRender,
  ModelDetail,
  ModelEditForm,
  ModelBatchButton,
  XModal,
  XButton,
  XlsxReadButton,
};

export { useModelFormConfig } from "./utils/inject-keys.js";
export { useWindowResize } from "./composables/useWindowResize.js";
export { normalize_choice, chunk } from "./utils/helpers.js";

const components = {
  ModelForm,
  ModelFormWidget,
  ModelFormTableField,
  ModelFieldRender,
  ModelDetail,
  ModelEditForm,
  ModelBatchButton,
  XModal,
  XButton,
  XlsxReadButton,
};

/**
 * 创建 ModelForm 插件
 *
 * @param {Object} config 配置项
 * @param {Function} config.usePost - HTTP POST 函数，签名: (url, data) => Promise<responseData>
 * @param {Function} config.useStore - 返回 { loading: Ref<boolean> } 的函数
 * @param {Object} config.Notice - 通知对象，需提供 success(msg) 和 error(msg) 方法
 * @param {Object} [config.Alioss] - 阿里 OSS 上传工具（可选），需提供 makeAntdDataCallback, compressImage 等
 * @param {Object} [config.Http] - HTTP 客户端（可选），用于批量上传/下载，需提供 post/get 方法
 * @param {Object} [config.Model] - Model 类（可选），用于 ValidateBatchError
 * @param {Object} [config.Xlsx] - Xlsx 工具（可选），需提供 arrayToFile 方法
 * @param {Object} [config.utils] - 工具函数（可选），需提供 findDups 方法
 * @param {Component} [config.TinymceEditor] - 富文本编辑器组件（可选）
 * @param {Object} [config.env] - 环境变量（可选），如 { ALIOSS_URL, MAX_DISPLAY_COUNT }
 * @param {boolean} [config.isMPWebview] - 是否在小程序 webview 中（可选）
 * @returns {Object} Vue 插件
 */
export function createModelForm(config = {}) {
  return {
    install(app) {
      // 提供配置
      app.provide(MODELFORM_CONFIG_KEY, {
        usePost: config.usePost || (async () => {}),
        useStore: config.useStore || (() => ({ loading: { value: false } })),
        Notice: config.Notice || {
          success: (msg) => console.log("[success]", msg),
          error: (msg) => console.error("[error]", msg),
        },
        Alioss: config.Alioss || null,
        Http: config.Http || null,
        Model: config.Model || { ValidateBatchError: class extends Error {} },
        Xlsx: config.Xlsx || null,
        utils: config.utils || { findDups: () => [] },
        TinymceEditor: config.TinymceEditor || null,
        env: config.env || {},
        isMPWebview: config.isMPWebview || false,
      });

      // 注册全局组件
      for (const [name, component] of Object.entries(components)) {
        app.component(name, component);
      }
    },
  };
}

