<script setup>
import { computed, ref } from "vue";
import {
  PlusOutlined,
  MenuOutlined,
  EditOutlined,
  DeleteOutlined,
} from "@ant-design/icons-vue";
import { useModelFormConfig } from "../utils/inject-keys.js";
import { useWindowResize } from "../composables/useWindowResize.js";

const { isMPWebview } = useModelFormConfig();

const props = defineProps({
  model: { type: [Object, Function], required: true },
  prefix: { type: String, default: (props) => props.model.label || "" },
  modelValue: { type: Array, default: () => [] },
  names: { type: Array },
  form_names: { type: Array },
  columns: { type: Array },
  mobileColumns: { type: Array },
  uniqueKey: { type: String, default: "" },
  downloadUrl: { type: String, default: "" },
  formWidth: { type: String },
  disableDetailRowNumber: { type: Boolean, default: false },
  hideRowNumber: { type: Boolean, default: false },
  hideDownload: { type: Boolean, default: true },
  hideUpload: { type: Boolean, default: true },
  hideCreate: { type: Boolean, default: false },
  hideDelete: { type: Boolean, default: false },
  deleteTitleKey: { type: String, default: "" },
  editButtonText: { type: String },
  downloadButtonText: { type: String },
  uploadButtonText: { type: String },
  createButtonText: { type: String },
});

const { isMobile } = useWindowResize();

const buttonSize = computed(() => (isMobile.value ? "large" : "middle"));

const emit = defineEmits(["update:modelValue", "deleteRow", "read"]);

const showConfirmDeleteModal = ref(false);
const confirmDeleteIndex = ref(null);

const adminModel = shallowRef(props.model);
const dataSource = computed(() => props.modelValue);
const toAntdColumns = (names) => {
  return names.map((k) => ({
    title: adminModel.value.name_to_label[k],
    dataIndex: k,
    field: adminModel.value.fields[k],
  }));
};

const tableColumns = computed(() => [
  ...(props.hideRowNumber ? [] : [{ title: "#", dataIndex: "#" }]),
  ...toAntdColumns(
    (isMobile.value && props.mobileColumns) ||
      props.columns ||
      props.form_names ||
      props.model.names,
  ),
  { title: "操作", dataIndex: "__action__" },
]);

const editRecord = ref(null);
const showUpdateForm = computed(() => !!editRecord.value);
const showCreateForm = ref(false);

const uniqueKey = computed(
  () => props.uniqueKey || Object.values(adminModel.value.fields).find((f) => f.unique)?.name,
);
const deleteRecord = (index) => {
  confirmDeleteIndex.value = index;
  showConfirmDeleteModal.value = true;
};

const handleConfirmDelete = () => {
  emit("deleteRow", confirmDeleteIndex.value);
  showConfirmDeleteModal.value = false;
};
const onSuccessCreate = (data) => {
  dataSource.value.push(data);
  showCreateForm.value = false;
};
const onSuccessUpdate = (data) => {
  Object.assign(editRecord.value, data);
  editRecord.value = null;
};
const onClickEdit = (record) => {
  editRecord.value = record;
};
const tagColorArray = ["geekblue", "orange", "green", "cyan", "red", "blue", "purple"];
</script>
<template>
  <a-row type="flex" justify="space-between">
    <a-col>
      <x-modal
        v-model:visible="showCreateForm"
        title="创建"
        @cancel="showCreateForm = false"
        :maskClosable="false"
        closable
        :zIndex="1020"
      >
        <template #footer> </template>
        <model-form
          v-if="showCreateForm"
          :labelCol="6"
          @submit="onSuccessCreate"
          :model="adminModel"
          :names="form_names || names"
          :values="adminModel.get_defaults()"
        ></model-form>
      </x-modal>
      <x-modal
        v-model:visible="showUpdateForm"
        title="编辑"
        @cancel="editRecord = null"
        :maskClosable="false"
        closable
        :zIndex="1020"
      >
        <template #footer> </template>
        <model-form
          v-if="showUpdateForm"
          :labelCol="6"
          @submit="onSuccessUpdate"
          :model="adminModel"
          :names="form_names || names"
          :values="editRecord"
        ></model-form>
      </x-modal>

      <model-batch-button
        v-if="adminModel"
        @read="emit('read', $event)"
        @uploadRows="emit('update:modelValue', $event)"
        :hideDownloadAll="true"
        :hideDownload="isMPWebview ? true : props.hideDownload"
        :hideUpload="isMPWebview ? true : props.hideUpload"
        :uniqueKey="uniqueKey"
        :model="adminModel"
        :rows="props.modelValue"
        :downloadUrl="props.downloadUrl"
        :downloadButtonText="props.downloadButtonText"
        :uploadButtonText="props.uploadButtonText"
        :downloadFileNamePrefix="props.prefix"
      ></model-batch-button>
      <a-button v-if="!props.hideCreate" @click.prevent="showCreateForm = true" :size="buttonSize">
        <plus-outlined></plus-outlined>
        {{ props.createButtonText || "单个添加" }}
      </a-button></a-col
    >
  </a-row>
  <a-table
    :dataSource="dataSource"
    :columns="tableColumns"
    :pagination="{ hideOnSinglePage: true, pageSize: 10000 }"
  >
    <template #emptyText>暂无数据</template>
    <template #bodyCell="{ column, index, record, text, value }">
      <template v-if="!props.hideRowNumber && column?.dataIndex === '#'">{{ index + 1 }}</template>
      <template v-else-if="column?.field">
        <model-field-render :field="column.field" :record="record"></model-field-render>
      </template>
      <template v-else-if="column?.dataIndex === '__action__'">
        <template v-if="isMobile">
          <template v-if="props.hideDelete">
            <a-button type="link" :size="buttonSize" @click.prevent="onClickEdit(record)">
              <template #icon><edit-outlined /></template>
            </a-button>
          </template>
          <a-dropdown v-else>
            <a-button type="link" :size="buttonSize">
              <template #icon><menu-outlined /></template>
            </a-button>
            <template #overlay>
              <a-menu>
                <a-menu-item>
                  <a-button type="link" :size="buttonSize" @click.prevent="onClickEdit(record)">
                    <template #icon><edit-outlined /></template>
                  </a-button>
                </a-menu-item>
                <a-menu-item>
                  <a-button
                    type="link"
                    :size="buttonSize"
                    style="color: red"
                    @click.prevent="deleteRecord(index)"
                  >
                    <template #icon><delete-outlined /></template>
                  </a-button>
                </a-menu-item>
              </a-menu>
            </template>
          </a-dropdown>
        </template>
        <template v-else>
          <span>
            <a-button type="link" :size="buttonSize" @click.prevent="onClickEdit(record)">
              <template #icon><edit-outlined /></template>
              {{ props.editButtonText || "编辑" }}
            </a-button>
            <a-button
              v-if="!props.hideDelete"
              type="link"
              :size="buttonSize"
              style="color: red"
              @click.prevent="deleteRecord(index)"
            >
              <template #icon><delete-outlined /></template>
              删除
            </a-button>
          </span>
        </template>
      </template>
      <template v-else>
        {{ value }}
      </template>
    </template>
  </a-table>

  <x-modal
    v-model:visible="showConfirmDeleteModal"
    title="确认删除这条记录吗"
    @ok="handleConfirmDelete"
    @cancel="showConfirmDeleteModal = false"
    ok-text="删除"
    cancel-text="取消"
    ok-type="danger"
  >
    <h3 class="center">
      {{
        dataSource.find((r, index) => index === confirmDeleteIndex)?.[
          deleteTitleKey || uniqueKey
        ] || ""
      }}
    </h3>
  </x-modal>
</template>

<style scoped>
.admin-list-avatar {
  max-width: 100px;
  max-height: 100px;
}
</style>
