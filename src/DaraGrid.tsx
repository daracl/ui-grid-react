import type { DaraGridHandle, DaraGridOptions, DaraGridProps, GridOptions, RowId } from './types';
import { DaraGrid as CoreDaraGrid } from '@daracl/grid';
import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { buildColumns } from './DaraGridColumn';
import { equal, snapshot } from './options';

const DOM_EVENTS = ['click', 'keyup', 'focusout', 'change', 'paste', 'drop'] as const;
const EMPTY_ITEMS: GridOptions['items'] = [];

export const DaraGrid = forwardRef<DaraGridHandle, DaraGridProps>(function DaraGrid(props, ref) {
  const element = useRef<HTMLDivElement>(null);
  const state = useRef({
    grid: null as CoreDaraGrid | null,
    props,
    structural: undefined as unknown,
    items: undefined as unknown,
    emittedItems: undefined as unknown,
    rows: undefined as unknown,
    checked: [] as RowId[],
    theme: undefined as GridOptions['theme'],
    gridStyle: undefined as GridOptions['style'] | undefined,
    timer: undefined as ReturnType<typeof setTimeout> | undefined,
  });

  function syncState() {
    const s = state.current;
    if (s.timer !== undefined) clearTimeout(s.timer);
    s.timer = undefined;
    if (!s.grid) return;
    if (s.props.onItemsChange) {
      const rows = s.grid.getAllItems();
      if (!equal(s.rows, rows)) {
        s.rows = snapshot(rows);
        s.emittedItems = rows;
        s.props.onItemsChange(rows);
      }
    }
    const ids = s.grid.getCheckedIds();
    if (ids.length !== s.checked.length || ids.some((id) => !s.checked.includes(id))) {
      s.checked = [...ids];
      s.props.onCheckedIdsChange?.(ids);
    }
  }

  function scheduleSync() {
    const s = state.current;
    if (s.timer === undefined) s.timer = setTimeout(syncState, 0);
  }

  useImperativeHandle(
    ref,
    () => ({
      get grid() {
        return state.current.grid;
      },
      syncState,
      run<T>(action: (grid: CoreDaraGrid) => T): T {
        const grid = state.current.grid;
        if (!grid) throw new Error('DaraGrid가 마운트되지 않았습니다.');
        try {
          const result = action(grid);
          if (result && typeof (result as unknown as PromiseLike<unknown>).then === 'function') {
            return Promise.resolve(result).finally(() => {
              if (state.current.grid === grid) syncState();
            }) as T;
          }
          syncState();
          return result;
        } catch (error) {
          syncState();
          throw error;
        }
      },
    }),
    [],
  );

  function destroyGrid() {
    const s = state.current;
    if (s.timer !== undefined) clearTimeout(s.timer);
    s.timer = undefined;
    const grid = s.grid;
    s.grid = null;
    if (grid) {
      try {
        s.props.onBeforeDestroy?.(grid);
      } finally {
        grid.destroy();
      }
    }
  }

  // React가 관리하는 host에는 자식을 렌더링하지 않아 코어 DOM과 충돌하지 않는다.
  useEffect(() => {
    const host = element.current!;
    const onEvent = (event: Event) => {
      if (event.target instanceof Node && host.contains(event.target)) scheduleSync();
    };
    DOM_EVENTS.forEach((name) => document.addEventListener(name, onEvent, true));
    return () => {
      DOM_EVENTS.forEach((name) => document.removeEventListener(name, onEvent, true));
      destroyGrid();
    };
  }, []);

  // 커밋 이후에만 인스턴스와 콜백을 갱신한다. 중단된 concurrent render는 코어에 영향을 주지 않는다.
  useEffect(() => {
    const s = state.current;
    const hadItemsListener = !!s.props.onItemsChange;
    s.props = props;
    const {
      options,
      children,
      style,
      gridStyle,
      className,
      id,
      containerProps,
      checkedIds,
      onReady,
      onBeforeDestroy,
      onItemsChange,
      onCheckedIdsChange,
      onCellClick,
      onCellDblClick,
      ...direct
    } = props;
    const merged: DaraGridOptions = { ...options };
    for (const [key, value] of Object.entries(direct)) {
      if (value !== undefined) (merged as Record<string, unknown>)[key] = value;
    }
    merged.fields = direct.fields ?? options?.fields ?? buildColumns(children);
    if (gridStyle !== undefined) merged.style = gridStyle;
    const { items = EMPTY_ITEMS, theme, style: bodyStyle, ...structural } = merged;
    const recreate =
      !s.grid || !equal(s.structural, structural) || (s.gridStyle !== bodyStyle && bodyStyle === undefined);
    const replaceItems = s.items !== items && s.emittedItems !== items;

    if (checkedIds !== undefined && !merged.rowIdField) {
      throw new Error('checkedIds를 사용하려면 rowIdField를 지정해야 합니다.');
    }

    if (recreate) {
      destroyGrid();
      s.structural = snapshot(structural);
      // 코어가 추가하는 메타데이터/기본값이 React props를 수정하지 않도록 분리한다.
      const input = snapshot(merged) as GridOptions;
      input.items = snapshot(items);
      input.body = { ...input.body };
      const cellClick = input.body.cellClick;
      const cellDblClick = input.body.cellDblClick;
      input.body.cellClick = (info) => {
        const result = cellClick?.(info);
        const callbackResult = s.props.onCellClick?.(info);
        return result === false ? false : callbackResult ?? result;
      };
      input.body.cellDblClick = (info) => {
        const result = cellDblClick?.(info);
        const callbackResult = s.props.onCellDblClick?.(info);
        return result === false ? false : callbackResult ?? result;
      };
      // 원격 툴바 작업도 데이터 반영 이후 동기화한다.
      if (input.dataSource) {
        const events = { ...input.dataSource.events };
        const withSync =
          <T,>(callback: ((event: T) => unknown) | undefined) =>
            (event: T) => {
              try {
                return callback?.(event);
              } finally {
                scheduleSync();
              }
            };
        input.dataSource = {
          ...input.dataSource,
          events: {
            ...events,
            load: withSync(events.load),
            save: withSync(events.save),
            remove: withSync(events.remove),
          },
        };
      }
      s.grid = CoreDaraGrid.create(element.current!, input);
      s.items = items;
      s.emittedItems = undefined;
      s.theme = theme;
      s.gridStyle = bodyStyle;
    } else {
      if (replaceItems) {
        s.grid!.setItems(snapshot(items));
      }
      s.items = items;
      if (s.theme !== theme) {
        s.grid!.setTheme(theme ?? '');
        s.theme = theme;
      }
      if (s.gridStyle !== bodyStyle && bodyStyle !== undefined) {
        s.grid!.setStyle(bodyStyle);
        s.gridStyle = bodyStyle;
      }
    }
    const grid = s.grid!;
    if (checkedIds !== undefined && !equal(grid.getCheckedIds(), checkedIds)) {
      grid.setCheckedItemByValue(merged.rowIdField!, checkedIds);
    }
    s.checked = [...grid.getCheckedIds()];
    if (onItemsChange && (recreate || replaceItems || !hadItemsListener)) {
      s.rows = snapshot(grid.getAllItems());
    }
    if (recreate) {
      try {
        onReady?.(grid);
      } catch (error) {
        destroyGrid();
        throw error;
      }
    }
  });

  return (
    <div
      {...props.containerProps}
      ref={element}
      id={props.id ?? props.containerProps?.id}
      className={props.className ?? props.containerProps?.className}
      style={props.style ?? props.containerProps?.style}
    />
  );
});
