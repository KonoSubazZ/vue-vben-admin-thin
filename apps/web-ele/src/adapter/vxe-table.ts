import type { VxeTableGridOptions } from '@vben/plugins/vxe-table';
import type { Recordable } from '@vben/types';

import type { ComponentType } from './component';

import { h } from 'vue';

import { IconifyIcon } from '@vben/icons';
import { $te } from '@vben/locales';
import {
  setupVbenVxeTable,
  useVbenVxeGrid as useGrid,
} from '@vben/plugins/vxe-table';
import { get, isFunction, isString } from '@vben/utils';

import { ElButton, ElImage, ElMessageBox, ElSwitch, ElTag } from 'element-plus';

import { $t } from '#/locales';

import { useVbenForm } from './form';

function getTagStyle(color?: string) {
  switch (color) {
    case 'danger':
    case 'error': {
      return {
        backgroundColor: 'var(--el-color-danger-light-9)',
        borderColor: 'var(--el-color-danger-light-5)',
        color: 'var(--el-color-danger)',
      };
    }
    case 'success': {
      return {
        backgroundColor: 'var(--el-color-success-light-9)',
        borderColor: 'var(--el-color-success-light-5)',
        color: 'var(--el-color-success)',
      };
    }
    case 'warning': {
      return {
        backgroundColor: 'var(--el-color-warning-light-9)',
        borderColor: 'var(--el-color-warning-light-5)',
        color: 'var(--el-color-warning)',
      };
    }
    case 'processing': {
      return {
        backgroundColor: 'var(--el-color-primary-light-9)',
        borderColor: 'var(--el-color-primary-light-5)',
        color: 'var(--el-color-primary)',
      };
    }
    default: {
      return {
        backgroundColor: 'var(--el-fill-color-light)',
        borderColor: 'var(--el-border-color-light)',
        color: 'var(--el-text-color-regular)',
      };
    }
  }
}

setupVbenVxeTable({
  configVxeTable: (vxeUI) => {
    vxeUI.setConfig({
      grid: {
        align: 'center',
        border: false,
        columnConfig: {
          resizable: true,
        },
        formConfig: {
          enabled: false,
        },
        minHeight: 180,
        proxyConfig: {
          autoLoad: true,
          response: {
            list: '',
            result: 'items',
            total: 'total',
          },
          showActiveMsg: true,
          showResponseMsg: false,
        },
        round: true,
        showOverflow: true,
        size: 'small',
      } as VxeTableGridOptions,
    });

    vxeUI.renderer.forEach((_item, key) => {
      if (key.startsWith('Cell')) {
        vxeUI.renderer.delete(key);
      }
    });

    vxeUI.renderer.add('CellImage', {
      renderTableDefault(renderOpts, params) {
        const { props } = renderOpts;
        const { column, row } = params;
        return h(ElImage, { previewSrcList: [row[column.field]], src: row[column.field], ...props });
      },
    });

    vxeUI.renderer.add('CellLink', {
      renderTableDefault(renderOpts) {
        const { props } = renderOpts;
        return h(
          ElButton,
          { link: true, size: 'small' },
          { default: () => props?.text },
        );
      },
    });

    vxeUI.renderer.add('CellTag', {
      renderTableDefault({ options, props }, { column, row }) {
        const value = get(row, column.field);
        const tagOptions = options ?? [
          { color: 'success', label: $t('common.enabled'), value: 1 },
          { color: 'danger', label: $t('common.disabled'), value: 0 },
        ];
        const tagItem = tagOptions.find((item) => item.value === value);
        const { color: _color, label: _label, ...tagProps } = tagItem ?? {};
        return h(
          ElTag,
          {
            ...props,
            effect: 'light',
            round: true,
            size: 'default',
            style: {
              fontWeight: 500,
              minWidth: '54px',
              ...getTagStyle(tagItem?.color),
            },
            ...tagProps,
          },
          { default: () => tagItem?.label ?? value },
        );
      },
    });

    vxeUI.renderer.add('CellSwitch', {
      renderTableDefault({ attrs, props }, { column, row }) {
        const loadingKey = `__loading_${column.field}`;
        const finallyProps = {
          ...props,
          activeText: $t('common.enabled'),
          inactiveText: $t('common.disabled'),
          inlinePrompt: true,
          loading: row[loadingKey] ?? false,
          modelValue: row[column.field],
          'onUpdate:modelValue': onChange,
        };
        async function onChange(newVal: any) {
          row[loadingKey] = true;
          try {
            const result = await attrs?.beforeChange?.(newVal, row);
            if (result !== false) {
              row[column.field] = newVal;
            }
          } finally {
            row[loadingKey] = false;
          }
        }
        return h(ElSwitch, finallyProps);
      },
    });

    vxeUI.renderer.add('CellOperation', {
      renderTableDefault({ attrs, options, props }, { column, row }) {
        const defaultProps = { link: true, size: 'small', ...props };
        let align: string;
        switch (column.align) {
          case 'center': {
            align = 'center';
            break;
          }
          case 'left': {
            align = 'start';
            break;
          }
          default: {
            align = 'end';
            break;
          }
        }
        const presets: Recordable<Recordable<any>> = {
          delete: {
            danger: true,
            text: $t('common.delete'),
          },
          edit: {
            text: $t('common.edit'),
          },
        };
        const operations: Array<Recordable<any>> = (options || ['edit', 'delete'])
          .map((opt) => {
            if (isString(opt)) {
              return presets[opt]
                ? { code: opt, ...presets[opt], ...defaultProps }
                : {
                    code: opt,
                    text: $te(`common.${opt}`) ? $t(`common.${opt}`) : opt,
                    ...defaultProps,
                  };
            }
            return { ...defaultProps, ...presets[opt.code], ...opt };
          })
          .map((opt) => {
            const option: Recordable<any> = {};
            Object.keys(opt).forEach((key) => {
              option[key] = isFunction(opt[key]) ? opt[key](row) : opt[key];
            });
            return option;
          })
          .filter((opt) => opt.show !== false);

        function renderBtn(opt: Recordable<any>) {
          const mergedProps: Recordable<any> = {
            ...props,
            ...opt,
            link: true,
            type: opt.danger && !opt.type ? 'danger' : opt.type,
            style: {
              fontWeight: 500,
              paddingLeft: '0',
              paddingRight: '0',
            },
          };
          const { code: _code, icon: _icon, show: _show, text: _text, ...buttonProps } =
            mergedProps;

          return h(
            ElButton,
            {
              ...buttonProps,
              onClick:
                opt.code === 'delete'
                  ? async () => {
                      try {
                        await ElMessageBox.confirm(
                          $t('ui.actionMessage.deleteConfirm', [
                            row[attrs?.nameField || 'name'],
                          ]),
                          $t('ui.actionTitle.delete', [attrs?.nameTitle || '']),
                          { type: 'warning' },
                        );
                        attrs?.onClick?.({
                          code: opt.code,
                          row,
                        });
                      } catch {
                        // ignore
                      }
                    }
                  : () =>
                      attrs?.onClick?.({
                        code: opt.code,
                        row,
                      }),
            },
            {
              default: () => {
                const content = [];
                if (opt.icon) {
                  content.push(
                    h(IconifyIcon, { class: 'size-5', icon: opt.icon }),
                  );
                }
                content.push(opt.text);
                return content;
              },
            },
          );
        }

        return h(
          'div',
          {
            class: 'flex gap-2 table-operations',
            style: { justifyContent: align },
          },
          operations.map(renderBtn),
        );
      },
    });
  },
  useVbenForm,
});

export const useVbenVxeGrid = <T extends Record<string, any>>(
  ...rest: Parameters<typeof useGrid<T, ComponentType>>
) => useGrid<T, ComponentType>(...rest);

export type OnActionClickParams<T = Recordable<any>> = {
  code: string;
  row: T;
};

export type OnActionClickFn<T = Recordable<any>> = (
  params: OnActionClickParams<T>,
) => void;

export type * from '@vben/plugins/vxe-table';
