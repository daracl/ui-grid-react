import { Children, Fragment, isValidElement } from 'react';
import type { ReactNode } from 'react';
import type { DaraGridColumnProps, GridFieldOption } from './types';

/** 컬럼 선언용 컴포넌트. 실제 DOM은 코어 그리드가 생성한다. */
export function DaraGridColumn(_props: DaraGridColumnProps) {
  return null;
}

export function buildColumns(children: ReactNode): GridFieldOption[] {
  const fields: GridFieldOption[] = [];
  Children.forEach(children, (child) => {
    if (child == null || typeof child === 'boolean') return;
    if (!isValidElement<DaraGridColumnProps>(child))
      throw new Error('DaraGrid에는 DaraGridColumn만 배치할 수 있습니다.');
    if (child.type === Fragment) {
      fields.push(...buildColumns(child.props.children));
      return;
    }
    if (child.type !== DaraGridColumn) throw new Error('DaraGrid에는 DaraGridColumn만 배치할 수 있습니다.');
    const { children: nested, ...field } = child.props;
    fields.push({ ...field, ...(nested != null ? { children: buildColumns(nested) } : {}) });
  });
  return fields;
}
