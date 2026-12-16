import type { DaraGrid as CoreDaraGrid, FieldItem, GridOptions } from '@daracl/grid';
import type { CSSProperties, HTMLAttributes, ReactNode } from 'react';

/** 코어의 기본값 병합을 활용하는 입력 옵션. 콜백과 배열은 원래 타입을 유지한다. */
export type GridOptionInput<T> = T extends (...args: any[]) => any
  ? T
  : T extends readonly unknown[]
    ? T
    : T extends object
      ? { [K in keyof T]?: GridOptionInput<T[K]> }
      : T;

export type GridFieldOption = Omit<Partial<FieldItem>, 'children' | 'renderer' | 'editRenderer'> & {
  children?: GridFieldOption[];
  renderer?: GridOptionInput<FieldItem['renderer']>;
  editRenderer?: GridOptionInput<FieldItem['editRenderer']>;
};

export type DaraGridOptions = Omit<GridOptionInput<GridOptions>, 'fields'> & { fields?: GridFieldOption[] };
export type RowId = ReturnType<CoreDaraGrid['getCheckedIds']>[number];

export interface DaraGridHandle {
  /** 현재 코어 인스턴스. 마운트 전/해제 후에는 null이다. */
  readonly grid: CoreDaraGrid | null;
  /** 코어 API 직접 호출 후 React 데이터 변경 콜백을 동기화한다. */
  syncState(): void;
  /** 동기·비동기 코어 작업을 실행하고 완료 후 상태를 동기화한다. */
  run<T>(action: (grid: CoreDaraGrid) => T): T;
}

export interface DaraGridProps extends Omit<DaraGridOptions, 'style'> {
  options?: DaraGridOptions;
  /** React 컨테이너 CSS. 코어의 style 옵션은 gridStyle로 지정한다. */
  style?: CSSProperties;
  gridStyle?: GridOptions['style'];
  className?: string;
  id?: string;
  containerProps?: Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'dangerouslySetInnerHTML'>;
  children?: ReactNode;
  checkedIds?: RowId[];
  onReady?: (grid: CoreDaraGrid) => void;
  onBeforeDestroy?: (grid: CoreDaraGrid) => void;
  /** 검색/페이징과 관계없는 전체 로드 행. 트리는 코어 getAllItems()의 평탄화 결과다. */
  onItemsChange?: (items: ReturnType<CoreDaraGrid['getAllItems']>) => void;
  onCheckedIdsChange?: (ids: RowId[]) => void;
  onCellClick?: GridOptions['body']['cellClick'];
  onCellDblClick?: GridOptions['body']['cellDblClick'];
}

export type DaraGridColumnProps = Omit<GridFieldOption, 'children'> & { children?: ReactNode };
export type { CoreDaraGrid, FieldItem, GridOptions };
