<script setup>
import { ArrowDownOutlined } from "@ant-design/icons-vue";
import { useModelFormConfig } from "../utils/inject-keys.js";
import { useWindowResize } from "../composables/useWindowResize.js";

const { useStore, Notice, Http, Model, Xlsx, utils: injectedUtils } = useModelFormConfig();
const { loading } = useStore();
const { isMobile } = useWindowResize();

const buttonSize = computed(() => (isMobile.value ? "large" : "middle"));

const emit = defineEmits(["findDuplicates", "uploadRows", "successUpload", "read"]);
const props = defineProps({
  model: { type: [Object, Function], required: true },
  downloadFileNamePrefix: { type: String, default: (props) => props.model.label || "" },
  total: { type: Number },
  rows: { type: Array },
  uploadUrl: { type: String },
  uploadButtonText: { type: String },
  uploadButtonHint: { type: String },
  downloadUrl: { type: String },
  downloadMethod: { type: String, default: "post" },
  downloadButtonText: { type: String },
  uniqueKey: { type: [String, Array] },
  hideUpload: { type: Boolean, default: false },
  hideDownload: { type: Boolean, default: false },
  hideDownloadAll: { type: Boolean, default: true },
  names: { type: Array },
});

const modelUniqueKey = computed(
  () =>
    props.uniqueKey ||
    props.model.unique_together?.[0] ||
    Object.values(props.model.fields).find((f) => f.unique)?.name,
);

const batchNames = computed(() => {
  const names =
    props.names || props.model.names.filter((name) => props.model.fields[name].type !== "table");
  if (Array.isArray(modelUniqueKey.value)) {
    const keys = [...names];
    for (const key of modelUniqueKey.value) {
      if (!names.includes(key)) {
        keys.unshift(key);
      }
    }
    return keys;
  } else if (modelUniqueKey.value) {
    return names.includes(modelUniqueKey.value) ? [...names] : [modelUniqueKey.value, ...names];
  } else {
    return [...names];
  }
});
const checkUnique = (rows) => {
  const key = modelUniqueKey.value;
  if (key) {
    const uniqueCallback =
      typeof key == "string" ? (row) => row[key] : (row) => key.map((k) => row[k]).join("|");
    const dups = injectedUtils.findDups(rows, uniqueCallback);
    if (dups.length) {
      emit("findDuplicates", dups);
      const label =
        typeof key == "string"
          ? props.model.name_to_label[key]
          : key.map((k) => props.model.name_to_label[k]).join("+");
      const dupItems = dups.map((row) =>
        typeof key == "string" ? row[key] : key.map((k) => row[k]).join("+"),
      );
      throw new Error(`上传名单存在重复${label}(${key}):\n${[...new Set(dupItems)].join("\n")}`);
    }
  }
  return rows;
};

const ensureArray = (rows) => {
  if (Array.isArray(rows)) {
    return rows;
  } else if (Number.isInteger(rows.affected_rows)) {
    return Array.from({ length: rows.affected_rows }, (_, i) => rows[i + 1]);
  } else {
    throw new Error(`上传名单的响应无法解析为数组`);
  }
};
const prepareDownload = (value, field, row) => {
  if (field.type == "array" && Array.isArray(value)) {
    return value.join(",");
  } else if ((field.type == "json" || field.type == "table") && typeof value == "object") {
    return JSON.stringify(value);
  } else if (Array.isArray(field.choices) && field.choices.length) {
    const find = field.choices.find((c) => c.value === value);
    if (!find) {
      return value;
    } else {
      return find.label;
    }
  } else if (field.type == "foreignkey") {
    return row[`${field.name}__${field.reference_label_column}`] ?? value;
  } else {
    return value;
  }
};

const prepareUpload = ({ value, field, index }) => {
  if (field.type == "array" && typeof value == "string") {
    return { [field.name]: value.split(",").map((e) => (typeof e == "string" ? e.trim() : e)) };
  } else if ((field.type == "json" || field.type == "table") && typeof value == "string") {
    return { [field.name]: JSON.parse(value) };
  } else if (Array.isArray(field.choices) && field.choices.length) {
    const find = field.choices.find((c) => c.label === value);
    if (!find) {
      throw new Model.ValidateBatchError({
        name: field.name,
        message: `无效名称:${value}`,
        label: field.label,
        batch_index: index,
        value,
      });
    } else {
      const res = { [field.name]: find.value };
      if (field.type == "foreignkey") {
        res[`${field.name}__${field.reference_label_column}`] = find.label;
      }
      return res;
    }
  } else {
    return { [field.name]: value };
  }
};
const labelToNamedRows = (row, index) => {
  const dbRow = {};
  for (const name of batchNames.value) {
    const label = props.model.name_to_label[name];
    const value = row[label];
    if (value === undefined) {
      continue;
    }
    dbRow[name] = value;
  }
  return dbRow;
};

const prepareForDb = (row, index) => {
  const dbRow = {};
  for (const name of batchNames.value) {
    const value = row[name];
    if (value === undefined) {
      continue;
    }
    Object.assign(dbRow, prepareUpload({ value, field: props.model.fields[name], index }));
  }
  return dbRow;
};

const fetchFunctionChoices = async (names) => {
  for (const name of names) {
    const field = props.model.fields[name];
    if (typeof field.choices == "function") {
      field.choices = await field.choices();
    }
  }
};

const onXlsxRead = async ({ ok, message, rows }) => {
  emit("read", { ok, rows });
  if (!ok) {
    Notice.error(message);
  } else if (rows.length === 0) {
    Notice.error(`至少填写一行数据`);
  } else {
    const actualNames = Object.keys(rows[0])
      .flatMap((label) => {
        const name = props.model.label_to_name[label];
        return name ? [name] : [];
      })
      .filter((name) => batchNames.value.includes(name));
    try {
      await fetchFunctionChoices(actualNames);
      const namedRows = rows.map(labelToNamedRows).map(prepareForDb);
      const cleanedRows = props.model._validate_update_data(
        checkUnique(namedRows),
        actualNames,
      );
      emit(
        "uploadRows",
        cleanedRows.map((row, i) => ({ ...namedRows[i], ...row })),
      );
      if (props.uploadUrl) {
        const response = await Http.post(props.uploadUrl, cleanedRows);
        const insertRows = ensureArray(response.data);
        emit("successUpload", { insertRows, uploadRows: cleanedRows });
        Notice.success(
          `操作成功, 增加${insertRows.length}条, 更新${cleanedRows.length - insertRows.length}条`,
        );
      }
    } catch (error) {
      console.log("上传错误", JSON.stringify(error));
      if (error.name == "AxiosError") {
        const {
          response: { data, status },
        } = error;
        Notice.error(typeof data == "object" ? JSON.stringify(data) : data);
      } else if (error instanceof Model.ValidateBatchError) {
        const rowHint = modelUniqueKey.value
          ? `(${rows[error.batch_index][props.model.name_to_label[modelUniqueKey.value]]})`
          : "";
        Notice.error(
          `第${error.batch_index + 1}行${rowHint}"${error.label}"错误${
            error.value ? `（${error.value}）` : ""
          }：${error.message}`,
        );
      } else {
        Notice.error(error.message);
      }
    }
  }
};

const downloadAllData = async () => {
  const data = (await Http[props.downloadMethod](props.downloadUrl)).data;
  const actualNames = batchNames.value;
  await fetchFunctionChoices(actualNames);
  Xlsx.arrayToFile({
    filename: `${props.downloadFileNamePrefix}-${new Date().getTime()}`,
    data: [
      ["#", ...actualNames.map((k) => props.model.name_to_label[k])],
      ...data.map((row, index) => [
        index + 1,
        ...actualNames.map((k) => prepareDownload(row[k], props.model.fields[k], row)),
      ]),
    ],
  });
  Notice.success("下载成功，请留意浏览器下载目录");
};

const getFieldFromColumns = (columns, model) => {
  let field = "";
  for (const column of columns) {
    field = model.fields[column];
    model = field.reference;
  }
  return field;
};

const downloadRows = async () => {
  const data = props.rows || [];
  Xlsx.arrayToFile({
    filename: `${props.downloadFileNamePrefix}-${new Date().getTime()}`,
    data: [
      [
        "#",
        ...batchNames.value.map((k) => {
          const columns = k.split("__");
          if (columns.length == 1) {
            return props.model.name_to_label[k];
          }
          let model = props.model;
          let label = "";
          for (const column of columns) {
            label = model.name_to_label[column];
            model = model.fields[column].reference;
          }
          return label;
        }),
      ],
      ...data.map((row, index) => [
        index + 1,
        ...batchNames.value.map((k) => {
          return prepareDownload(row[k], getFieldFromColumns(k.split("__"), props.model), row);
        }),
      ]),
    ],
  });
  Notice.success("下载成功，请留意浏览器下载目录");
};
defineExpose({ downloadRows, downloadAllData });
</script>
<template>
  <a-tooltip
    v-if="!props.hideDownloadAll"
    :title="`下载全部记录${total}条`"
    color="blue"
    placement="bottom"
  >
    <a-button @click="downloadAllData" :disabled="loading" :size="buttonSize">
      <ArrowDownOutlined></ArrowDownOutlined>
      下载
    </a-button>
  </a-tooltip>
  <a-tooltip
    v-if="!props.hideDownload"
    :title="`导出当前记录${props.rows.length}条`"
    color="blue"
    placement="bottom"
  >
    <a-button @click="downloadRows" :disabled="loading" :size="buttonSize">
      <ArrowDownOutlined></ArrowDownOutlined>
      {{ props.downloadButtonText || "导出" }}
    </a-button>
  </a-tooltip>
  <xlsx-read-button
    v-if="!props.hideUpload"
    @read="onXlsxRead"
    :button-text="uploadButtonText"
    :hint="uploadButtonHint"
  ></xlsx-read-button>
</template>
