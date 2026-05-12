// @ts-nocheck
import type { Component, CSSProperties, PropType, VNode } from 'vue';

import { computed, defineComponent, h } from 'vue';

import { Loading } from '@vben/common-ui';

import {
  ElAlert,
  ElAutocomplete,
  ElButton,
  ElCard,
  ElCheckbox,
  ElCol,
  ElEmpty,
  ElForm,
  ElFormItem,
  ElImage,
  ElInput,
  ElInputNumber,
  ElMessage,
  ElMessageBox,
  ElNotification,
  ElOption,
  ElRadio,
  ElRadioButton,
  ElRadioGroup,
  ElRate,
  ElRow,
  ElSelect,
  ElSlider,
  ElSpace,
  ElStep,
  ElSteps,
  ElSwitch,
  ElTag,
  ElTooltip,
  ElUpload,
} from 'element-plus';

type MessageOptions =
  | string
  | { content?: string; duration?: number; key?: string; message?: string };

function getMessageContent(options: MessageOptions) {
  return typeof options === 'string' ? options : options.content || '';
}

function getMessageDuration(options: MessageOptions, fallback = 3000) {
  if (typeof options === 'string') return fallback;
  if (options.duration === 0) return 0;
  return options.duration ? options.duration * 1000 : fallback;
}

function emitValue(
  emit: (event: string, ...args: any[]) => void,
  value: any,
  changeValue: any = value,
) {
  emit('update:modelValue', value);
  emit('update:value', value);
  emit('update:checked', value);
  emit('change', changeValue);
}

function normalizeUploadFile(file: any) {
  if (!file) return file;
  return {
    ...file,
    originFileObj: file.raw ?? file.originFileObj,
  };
}

const Button = defineComponent({
  name: 'AntdvCompatButton',
  inheritAttrs: false,
  props: {
    danger: Boolean,
    shape: String,
    type: String,
  },
  setup(props, { attrs, slots }) {
    return () =>
      h(
        ElButton,
        {
          ...attrs,
          circle: props.shape === 'circle' || attrs.circle,
          link: props.type === 'link' || attrs.link,
          type:
            props.type === 'link'
              ? undefined
              : props.danger && !props.type
                ? 'danger'
                : props.type,
        },
        slots,
      );
  },
});

const Card = defineComponent({
  name: 'AntdvCompatCard',
  inheritAttrs: false,
  props: {
    bodyStyle: {
      type: Object as PropType<CSSProperties>,
      default: undefined,
    },
    title: {
      type: String,
      default: '',
    },
  },
  setup(props, { attrs, slots }) {
    return () => {
      const headerChildren: VNode[] = [];
      if (props.title) {
        headerChildren.push(h('span', props.title));
      }
      if (slots.extra) {
        headerChildren.push(h('div', { class: 'ml-auto' }, slots.extra()));
      }

      return h('div', { class: attrs.class }, [
        h(
          ElCard,
          {
            ...attrs,
            class: undefined,
            bodyStyle: props.bodyStyle,
          },
          {
            header:
              props.title || slots.extra
                ? () =>
                    h('div', { class: 'flex items-center gap-2' }, headerChildren)
                : undefined,
            default: slots.default,
          },
        ),
        slots.actions
          ? h(
              'div',
              {
                class:
                  'flex flex-wrap items-center gap-2 rounded-b-(--radius) border border-t-0 border-border bg-card px-4 py-3',
              },
              slots.actions(),
            )
          : null,
      ]);
    };
  },
});

const Input = defineComponent({
  name: 'AntdvCompatInput',
  inheritAttrs: false,
  props: {
    value: {
      type: [String, Number],
      default: undefined,
    },
    modelValue: {
      type: [String, Number],
      default: undefined,
    },
    allowClear: Boolean,
  },
  emits: ['change', 'update:modelValue', 'update:value'],
  setup(props, { attrs, emit, slots }) {
    const currentValue = computed(() => props.value ?? props.modelValue ?? '');
    return () =>
      h(
        ElInput,
        {
          ...attrs,
          clearable: props.allowClear || attrs.clearable,
          modelValue: currentValue.value,
          'onUpdate:modelValue': (value: any) => emitValue(emit, value),
        },
        {
          ...slots,
          append: slots.addonAfter || slots.append,
        },
      );
  },
});

const InputNumber = defineComponent({
  name: 'AntdvCompatInputNumber',
  inheritAttrs: false,
  props: {
    value: {
      type: Number,
      default: undefined,
    },
    modelValue: {
      type: Number,
      default: undefined,
    },
  },
  emits: ['change', 'update:modelValue', 'update:value'],
  setup(props, { attrs, emit, slots }) {
    const currentValue = computed(() => props.value ?? props.modelValue);
    return () =>
      h('div', { class: 'inline-flex items-center gap-2' }, [
        h(
          ElInputNumber,
          {
            ...attrs,
            modelValue: currentValue.value,
            'onUpdate:modelValue': (value: any) => emitValue(emit, value),
          },
          slots,
        ),
        slots.addonAfter ? h('div', { class: 'shrink-0' }, slots.addonAfter()) : null,
      ]);
  },
});

const Switch = defineComponent({
  name: 'AntdvCompatSwitch',
  inheritAttrs: false,
  props: {
    checked: {
      type: [Boolean, Number, String],
      default: undefined,
    },
    modelValue: {
      type: [Boolean, Number, String],
      default: undefined,
    },
    value: {
      type: [Boolean, Number, String],
      default: undefined,
    },
    checkedChildren: {
      type: String,
      default: undefined,
    },
    unCheckedChildren: {
      type: String,
      default: undefined,
    },
  },
  emits: ['change', 'update:checked', 'update:modelValue', 'update:value'],
  setup(props, { attrs, emit }) {
    const currentValue = computed(
      () => props.checked ?? props.value ?? props.modelValue ?? false,
    );
    return () =>
      h(ElSwitch, {
        ...attrs,
        activeText: props.checkedChildren,
        inactiveText: props.unCheckedChildren,
        inlinePrompt: !!(props.checkedChildren || props.unCheckedChildren),
        modelValue: currentValue.value,
        'onUpdate:modelValue': (value: any) => emitValue(emit, value),
      });
  },
});

const Slider = defineComponent({
  name: 'AntdvCompatSlider',
  inheritAttrs: false,
  props: {
    value: {
      type: Number,
      default: undefined,
    },
    modelValue: {
      type: Number,
      default: undefined,
    },
  },
  emits: ['afterChange', 'change', 'update:modelValue', 'update:value'],
  setup(props, { attrs, emit }) {
    const currentValue = computed(() => props.value ?? props.modelValue ?? 0);
    return () =>
      h(ElSlider, {
        ...attrs,
        modelValue: currentValue.value,
        'onUpdate:modelValue': (value: any) => emitValue(emit, value),
        onChange: (value: any) => emit('afterChange', value),
      });
  },
});

const Checkbox = defineComponent({
  name: 'AntdvCompatCheckbox',
  inheritAttrs: false,
  props: {
    checked: {
      type: Boolean,
      default: undefined,
    },
    modelValue: {
      type: Boolean,
      default: undefined,
    },
    value: {
      type: [Boolean, String, Number],
      default: undefined,
    },
  },
  emits: ['change', 'update:checked', 'update:modelValue', 'update:value'],
  setup(props, { attrs, emit, slots }) {
    const currentValue = computed(
      () => props.checked ?? props.modelValue ?? props.value ?? false,
    );
    return () =>
      h(
        ElCheckbox,
        {
          ...attrs,
          modelValue: currentValue.value,
          'onUpdate:modelValue': (value: any) => emitValue(emit, value),
        },
        slots,
      );
  },
});

const Radio = ElRadio;

const RadioGroup = defineComponent({
  name: 'AntdvCompatRadioGroup',
  inheritAttrs: false,
  props: {
    modelValue: {
      type: [Boolean, Number, String],
      default: undefined,
    },
    options: {
      type: Array as PropType<Array<Record<string, any>>>,
      default: () => [],
    },
    optionType: {
      type: String,
      default: undefined,
    },
    value: {
      type: [Boolean, Number, String],
      default: undefined,
    },
  },
  emits: ['change', 'update:modelValue', 'update:value'],
  setup(props, { attrs, emit, slots }) {
    const currentValue = computed(() => props.value ?? props.modelValue);
    return () =>
      h(
        ElRadioGroup,
        {
          ...attrs,
          modelValue: currentValue.value,
          'onUpdate:modelValue': (value: any) => emitValue(emit, value),
        },
        {
          default: () => {
            if (slots.default) return slots.default();
            const Comp = props.optionType === 'button' ? ElRadioButton : ElRadio;
            return props.options.map((option) =>
              h(
                Comp,
                { ...option, label: option.value ?? option.label, value: option.value },
                () => option.label,
              ),
            );
          },
        },
      );
  },
});

const SelectBase = defineComponent({
  name: 'AntdvCompatSelect',
  inheritAttrs: false,
  props: {
    allowClear: Boolean,
    mode: {
      type: String,
      default: undefined,
    },
    modelValue: {
      type: [Array, Boolean, Number, Object, String] as PropType<any>,
      default: undefined,
    },
    options: {
      type: Array as PropType<Array<Record<string, any>>>,
      default: () => [],
    },
    showSearch: Boolean,
    value: {
      type: [Array, Boolean, Number, Object, String] as PropType<any>,
      default: undefined,
    },
  },
  emits: ['change', 'update:modelValue', 'update:value'],
  setup(props, { attrs, emit, slots }) {
    const currentValue = computed(() => props.value ?? props.modelValue);
    return () =>
      h(
        ElSelect,
        {
          ...attrs,
          clearable: props.allowClear || attrs.clearable,
          filterable: props.showSearch || attrs.filterable,
          modelValue: currentValue.value,
          multiple: props.mode === 'multiple' || attrs.multiple,
          'onUpdate:modelValue': (value: any) => emitValue(emit, value),
        },
        {
          default: () => {
            if (slots.default) return slots.default();
            return props.options.map((option) =>
              h(ElOption, {
                disabled: option.disabled,
                label: option.label,
                value: option.value,
              }),
            );
          },
        },
      );
  },
});

const Select = Object.assign(SelectBase, {
  Option: ElOption,
});

const Upload = defineComponent({
  name: 'AntdvCompatUpload',
  inheritAttrs: false,
  emits: ['change'],
  setup(_props, { attrs, emit, slots }) {
    return () =>
      h(
        ElUpload,
        {
          ...attrs,
          showFileList:
            attrs.showUploadList === undefined ? attrs.showFileList : attrs.showUploadList,
          onChange: (file: any, fileList: any[]) => {
            emit('change', {
              file: normalizeUploadFile(file),
              fileList: fileList.map(normalizeUploadFile),
            });
          },
        },
        slots,
      );
  },
});

const Tag = defineComponent({
  name: 'AntdvCompatTag',
  inheritAttrs: false,
  props: {
    color: {
      type: String,
      default: undefined,
    },
  },
  setup(props, { attrs, slots }) {
    return () =>
      h(
        ElTag,
        {
          ...attrs,
          style: props.color
            ? {
                backgroundColor: props.color,
                borderColor: props.color,
                color: '#fff',
              }
            : attrs.style,
        },
        slots,
      );
  },
});

const Tooltip = defineComponent({
  name: 'AntdvCompatTooltip',
  inheritAttrs: false,
  props: {
    title: {
      type: String,
      default: '',
    },
  },
  setup(props, { attrs, slots }) {
    return () =>
      h(
        ElTooltip,
        {
          ...attrs,
          content: props.title,
        },
        slots,
      );
  },
});

const Spin = defineComponent({
  name: 'AntdvCompatSpin',
  inheritAttrs: false,
  props: {
    spinning: Boolean,
    tip: {
      type: String,
      default: '',
    },
  },
  setup(props, { attrs, slots }) {
    return () =>
      h(
        Loading,
        {
          ...attrs,
          spinning: props.spinning,
          text: props.tip,
        },
        slots,
      );
  },
});

const Flex = defineComponent({
  name: 'AntdvCompatFlex',
  inheritAttrs: false,
  props: {
    align: {
      type: String,
      default: undefined,
    },
    gap: {
      type: [Number, String],
      default: undefined,
    },
    justify: {
      type: String,
      default: undefined,
    },
    vertical: Boolean,
    warp: {
      type: String,
      default: undefined,
    },
    wrap: {
      type: String,
      default: undefined,
    },
  },
  setup(props, { attrs, slots }) {
    return () =>
      h(
        'div',
        {
          ...attrs,
          style: {
            alignItems: props.align,
            display: 'flex',
            flexDirection: props.vertical ? 'column' : 'row',
            flexWrap: (props.wrap || props.warp) as string,
            gap: typeof props.gap === 'number' ? `${props.gap}px` : props.gap,
            justifyContent: props.justify,
            ...(attrs.style as Record<string, any>),
          },
        },
        slots.default?.(),
      );
  },
});

const Steps = defineComponent({
  name: 'AntdvCompatSteps',
  inheritAttrs: false,
  props: {
    current: {
      type: Number,
      default: 0,
    },
  },
  setup(props, { attrs, slots }) {
    return () =>
      h(
        ElSteps,
        {
          ...attrs,
          active: props.current,
        },
        slots,
      );
  },
});

const Modal = {
  confirm(options: Record<string, any>) {
    ElMessageBox.confirm(options.content, options.title || 'Confirm', {
      type: 'warning',
    })
      .then(() => options.onOk?.())
      .catch(() => options.onCancel?.());
  },
};

const message = {
  error(options: MessageOptions) {
    return ElMessage({
      duration: getMessageDuration(options),
      message: getMessageContent(options),
      type: 'error',
    });
  },
  info(options: MessageOptions) {
    return ElMessage({
      duration: getMessageDuration(options),
      message: getMessageContent(options),
      type: 'info',
    });
  },
  loading(options: MessageOptions) {
    const instance = ElMessage({
      duration: getMessageDuration(options, 0),
      message: getMessageContent(options),
      type: 'info',
    });
    return () => instance.close();
  },
  success(options: MessageOptions, _payload?: any) {
    return ElMessage({
      duration: getMessageDuration(options),
      message: getMessageContent(options),
      type: 'success',
    });
  },
};

const notification = {
  success(options: { description?: string; duration?: number; message?: string }) {
    return ElNotification({
      duration: options.duration ? options.duration * 1000 : 3000,
      message: options.description,
      title: options.message,
      type: 'success',
    });
  },
};

export {
  ElOption as AutoCompleteOption,
  Button,
  Card,
  Checkbox,
  ElCol as Col,
  ElAlert as Alert,
  ElAutocomplete as AutoComplete,
  ElEmpty as Empty,
  ElForm as Form,
  ElFormItem as FormItem,
  ElImage as Image,
  ElRate as Rate,
  ElRow as Row,
  ElSpace as Space,
  ElStep as Step,
  Flex,
  Input,
  InputNumber,
  Modal,
  Select,
  Slider,
  Spin,
  Steps,
  Switch,
  Tag,
  Tooltip,
  Upload,
  message,
  notification,
  Radio,
  RadioGroup,
};

export type {
  ChangeEvent,
  DataNode,
  RefSelectProps,
  UploadChangeParam,
  UploadFile,
} from './types';
