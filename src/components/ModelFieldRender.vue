<script setup>
import { EyeOutlined } from "@ant-design/icons-vue";
import { useWindowResize } from "../composables/useWindowResize.js";

const { isMobile } = useWindowResize();
const buttonSize = computed(() => (isMobile.value ? "large" : "middle"));
const props = defineProps({
  field: { type: Object, required: true },
  record: { type: Object, required: true },
  value: {},
  attribute: { type: String, default: (props) => props.field.name },
});
const tagColorArray = ["geekblue", "orange", "green", "cyan", "red", "blue", "purple"];
const textTypes = {
  string: true,
  id_card: true,
  email: true,
  password: true,
  text: true,
  integer: true,
  float: true,
  datetime: true,
  date: true,
  year_month: true,
  year: true,
  month: true,
  time: true,
  foreignkey: true,
  boolean: true,
};
const fieldValue = computed(() => props.value ?? props.record[props.attribute]);
const arrayLabelValue = computed(() => {
  if (props.field.choices) {
    return fieldValue.value.map((v) => props.field.choices.find((c) => c.value === v)?.label);
  } else {
    return fieldValue.value;
  }
});
const fkValue = computed(() => {
  const rc = props.field.reference_column;
  const rlc = props.field.reference_label_column;
  if (typeof fieldValue.value == "object") {
    if (rlc && fieldValue.value[rlc] !== undefined) {
      return fieldValue.value[rlc];
    } else {
      return fieldValue.value[rc];
    }
  } else {
    const fv = props.record[`${props.field.name}__${rlc}`];
    if (rlc && fv !== undefined) {
      return fv;
    } else {
      return fieldValue.value;
    }
  }
});
const showDetail = ref(false);
const currentDetailRecord = ref(null);
const infoColumns = computed(() =>
  (
    (isMobile.value && props.field.attrs?.mobileColumns) ||
    props.field.detail_columns ||
    props.field.columns ||
    props.field.model.names
  ).map((name) => ({
    title: props.field.model.name_to_label[name],
    key: name,
  })),
);
const baseTableColumns = computed(() => [
  ...(props.field.attrs.disableDetailRowNumber ?? props.field.attrs.hideRowNumber
    ? []
    : [{ title: "#", key: "#" }]),
  ...infoColumns.value,
]);

const needDetailButton = computed(() => {
  if (props.field.detail_columns) {
    return infoColumns.value.length < props.field.detail_columns.length;
  }
  if (!fieldValue.value || !Array.isArray(fieldValue.value) || !fieldValue.value.length) {
    return false;
  }
  const firstRecord = fieldValue.value[0];

  const detailColumns = new Set();
  for (const name of Object.keys(firstRecord)) {
    const key = name.split("__")[0];
    if (props.field.model.fields[key]) {
      detailColumns.add(key);
    }
  }
  return infoColumns.value.length < Array.from(detailColumns).length;
});

const tableFieldColumns = computed(() => [
  ...baseTableColumns.value,
  ...(needDetailButton.value
    ? [
        {
          title: "查看",
          key: "action",
          fixed: "right",
          width: 80,
        },
      ]
    : []),
]);

const avatarUrl = computed(() =>
  Array.isArray(fieldValue.value) ? fieldValue.value[0].ossUrl : fieldValue.value,
);
const previewVisible = ref(false);
const previewImage = () => {
  previewVisible.value = true;
};
const previewVisibles = ref([]);
const previewImages = (i) => {
  previewVisibles.value[i] = true;
};
const showRecordDetail = (record) => {
  currentDetailRecord.value = record;
  showDetail.value = true;
};
</script>
<template>
  <template v-if="field.type === 'foreignkey'">
    {{ fkValue }}
  </template>
  <template v-else-if="field.type === 'json' && field.attrs.wx_lbs">
    {{ fieldValue ? `${fieldValue.name}（${fieldValue.address}）` : "" }}
  </template>
  <template v-else-if="field.type === 'boolean'">
    {{ fieldValue ? "是" : "否" }}
  </template>
  <template v-else-if="field.type === 'datetime'">
    {{ fieldValue?.slice(0, -6) }}
  </template>
  <template v-else-if="field.type === 'alioss_image' || field.media_type === 'image'">
    <img @click="previewImage" :src="avatarUrl" class="admin-list-avatar" style="cursor: pointer" />
    <x-modal v-model:visible="previewVisible" :footer="null" @cancel="previewVisible = false">
      <img style="width: 100%" :src="avatarUrl" />
    </x-modal>
  </template>
  <template v-else-if="field.type === 'alioss_image_list'">
    <div v-for="(url, i) in fieldValue" :key="i" style="margin-bottom: 1em">
      <img @click="previewImages(i)" :src="url" class="admin-list-avatar" style="cursor: pointer" />
      <x-modal
        v-model:visible="previewVisibles[i]"
        :footer="null"
        @cancel="previewVisibles[i] = false"
      >
        <img style="width: 100%" :src="url" />
      </x-modal>
    </div>
  </template>
  <template v-else-if="field.media_type === 'video'">
    <video v-if="fieldValue" controls width="250">
      <source :src="fieldValue" />
    </video>
  </template>
  <template v-else-if="field.type === 'text'">
    <template v-if="field.image_base64">
      <a-image
        :src="fieldValue"
        :preview-visible="previewVisible"
        :preview="{
          visible: previewVisible,
          onVisibleChange: (visible) => (previewVisible = visible),
        }"
        style="width: 400px"
      />
    </template>
    <template v-else>
      <a-button v-if="field.attrs?.rich" type="link" :size="buttonSize" @click="showDetail = true">
        <template #icon><eye-outlined /></template>
        <template v-if="!isMobile">查看</template>
      </a-button>
      <div v-else-if="field.attrs?.html" v-html="fieldValue"></div>
      <pre v-else style="white-space: pre-wrap; word-wrap: break-word">{{ fieldValue }}</pre>
    </template>
  </template>
  <template v-else-if="field.type === 'array'">
    <template v-if="field.field">
      <div v-for="(e, i) in fieldValue" :key="i" style="margin-bottom: 2px">
        <a-tag v-if="textTypes[field.field.type]" :color="tagColorArray[i % tagColorArray.length]">
          {{ `${i + 1}. ${e}` }}
        </a-tag>
        <template v-else>
          <a-row>
            <a-col flex="none">{{ `${i + 1}.` }}</a-col>
            <a-col flex="auto">
              <model-field-render :field="field.field" :record="{}" :value="e"></model-field-render>
            </a-col>
          </a-row>
        </template>
      </div>
    </template>
    <template v-else>
      <p v-for="(v, i) in arrayLabelValue" :key="i">{{ v }}</p>
    </template>
  </template>
  <template v-else-if="field.type === 'table'">
    <a-table :dataSource="fieldValue" :columns="tableFieldColumns" :pagination="false">
      <template #bodyCell="{ record, index, column }">
        <template v-if="!field.attrs.disableDetailRowNumber && column.key === '#'">{{
          index + 1
        }}</template>
        <template v-else-if="column.key === 'action'">
          <a-button type="link" :size="buttonSize" @click="showRecordDetail(record)">
            <template #icon><eye-outlined /></template>
            <template v-if="!isMobile">详情</template>
          </a-button>
        </template>
        <template v-else>
          <model-field-render
            :field="field.model.fields[column.key]"
            :value="record[column.key]"
            :record="record"
          ></model-field-render>
        </template>
      </template>
    </a-table>
  </template>
  <template v-else-if="Array.isArray(field.choices) && field.choices.length">
    {{ field.choices.find((c) => c.value === fieldValue)?.label || fieldValue }}
  </template>
  <template v-else-if="field.attrs?.mobile_mask">
    <span :title="fieldValue">{{ fieldValue.replace(/(\d{3})\d{4}(\d{4})/, "$1****$2") }}</span>
  </template>
  <template v-else>
    {{ fieldValue }}
  </template>
  <x-modal
    v-model:visible="showDetail"
    title="详情"
    @cancel="showDetail = false"
    :maskClosable="true"
    closable
  >
    <template v-if="field.type === 'table' && currentDetailRecord">
      <model-detail :model="field.model" :record="currentDetailRecord" />
    </template>
    <div v-else-if="field.attrs?.rich" v-html="fieldValue" style="width: 100%"></div>
    <template #footer></template>
  </x-modal>
</template>

<style scoped>
:deep(img) {
  width: 100%;
}

.admin-list-avatar {
  max-width: 100px;
  max-height: 100px;
}
</style>
