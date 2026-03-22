<script setup>
import { computed } from "vue";
import { useWindowResize } from "../composables/useWindowResize.js";

const props = defineProps({
  model: { type: [Object, Function], required: true },
  record: { type: Object, required: true },
  excludeNames: {
    type: [String, Array],
    default: () => [],
  },
  detailNames: {
    type: Array,
    default(props) {
      return props.model.admin?.detail_names || props.model.detail_names;
    },
  },
  detailLabelCol: {
    type: Number,
    default(props) {
      const maxLabelLength = Math.max(
        ...props.detailNames.map((name) => props.model.fields[name]?.label?.length || 0),
      );
      const noTableField = props.detailNames.every(
        (name) => props.model.fields[name]?.type !== "table",
      );
      return Math.min(maxLabelLength + 1, noTableField ? 10 : 7);
    },
  },
});

const excludeNamesList = computed(() => {
  if (!props.excludeNames) return [];
  return typeof props.excludeNames === "string"
    ? props.excludeNames.split(",").map((e) => e.trim())
    : props.excludeNames;
});

const { isMobile } = useWindowResize();

const detailFields = computed(() => {
  const fields = [];
  for (const name of props.detailNames) {
    if (excludeNamesList.value.includes(name)) continue;
    const columns = name.split("__");
    let field;
    let model = props.model;
    for (const column of columns) {
      field = model.fields[column];
      if (field.reference) {
        model = field.reference;
      } else {
        break;
      }
    }
    fields.push({ field, key: name });
  }
  return fields;
});

const isTableField = (field) => field?.type === "table";

const getColSpan = (type, field) => {
  if (!isMobile.value || !isTableField(field)) {
    return type === "label" ? props.detailLabelCol : 24 - props.detailLabelCol;
  }
  return 24;
};
</script>
<template>
  <template v-for="({ field, key }, i) in detailFields" :key="key">
    <a-row :class="`detail-bg-${i % 2}`">
      <a-col
        :span="getColSpan('label', field)"
        class="detail-col"
        :class="{
          'table-full-width': isMobile && isTableField(field),
          'table-label': isMobile && isTableField(field),
        }"
      >
        {{ field.label }}
      </a-col>
      <a-col
        class="detail-col"
        :class="{
          'table-full-width': isMobile && isTableField(field),
          'table-value': !isMobile && isTableField(field),
        }"
        style="text-align: left"
        :span="getColSpan('value', field)"
      >
        <model-field-render :record="record" :field="field" :attribute="key"></model-field-render>
        <slot name="afterValue" v-bind="{ record, field, model }"> </slot>
      </a-col>
    </a-row>
  </template>
</template>

<style scoped>
.detail-bg-0 {
  background-color: #eee;
}

.detail-col {
  text-align: right;
  padding: 0.5em;
}

.table-full-width {
  width: 100% !important;
  max-width: 100% !important;
  flex: 0 0 100% !important;
  text-align: left !important;
}

.table-label {
  text-align: center !important;
  font-weight: bold;
}

.table-value {
  padding-left: 1em !important;
}
</style>
