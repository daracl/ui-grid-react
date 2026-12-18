import type { DaraGridHandle } from '../src';
import { act, fireEvent, render } from '@testing-library/react';
import { createRef, StrictMode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { DaraGrid, DaraGridColumn } from '../src';

const fields = [{ name: 'name', label: '이름', width: 140, editable: true }];
const rows = () => [
  { id: 'a', name: '홍길동' },
  { id: 'b', name: '김철수' },
];

describe('React와 실제 그리드 엔진 연동', () => {
  it('StrictMode 재마운트와 unmount에서 모든 인스턴스를 해제한다', () => {
    const ref = createRef<DaraGridHandle>();
    const ready = vi.fn();
    const destroy = vi.fn();
    const view = render(
      <StrictMode>
        <DaraGrid ref={ref} fields={fields} items={rows()} onReady={ready} onBeforeDestroy={destroy} />
      </StrictMode>,
    );
    expect(ready).toHaveBeenCalledTimes(2);
    expect(destroy).toHaveBeenCalledTimes(1);
    expect(ref.current!.grid!.getItems()).toHaveLength(2);
    view.unmount();
    expect(destroy).toHaveBeenCalledTimes(2);
    expect(ref.current).toBeNull();
  });

  it('items 교체는 인스턴스를 유지하고 부모 데이터는 수정하지 않는다', () => {
    const ref = createRef<DaraGridHandle>();
    const items = rows();
    const view = render(<DaraGrid ref={ref} fields={fields} items={items} rowIdField="id" />);
    const grid = ref.current!.grid!;
    expect(items).toEqual(rows());
    view.rerender(<DaraGrid ref={ref} fields={[...fields]} items={[{ id: 'c', name: '새 행' }]} rowIdField="id" />);
    expect(ref.current!.grid).toBe(grid);
    expect(grid.getItems()[0].name).toBe('새 행');
    grid.getItemById('c').name = '수정';
    expect(items).toEqual(rows());
  });

  it('컬럼 구조 변경은 재생성하고 theme 변경은 재생성하지 않는다', () => {
    const ref = createRef<DaraGridHandle>();
    const items = rows();
    const view = render(<DaraGrid ref={ref} fields={fields} items={items} />);
    const first = ref.current!.grid;
    view.rerender(<DaraGrid ref={ref} fields={fields} items={items} theme="dark" />);
    expect(ref.current!.grid).toBe(first);
    expect(view.container.querySelector('[data-daracl-theme="dark"]')).not.toBeNull();
    view.rerender(<DaraGrid ref={ref} fields={[{ name: 'id', label: 'ID' }]} items={items} />);
    expect(ref.current!.grid).not.toBe(first);
    expect(ref.current!.grid!.getFields().some((field) => field.name === 'id')).toBe(true);
  });

  it('Fragment와 중첩 선언형 컬럼을 지원한다', () => {
    const ref = createRef<DaraGridHandle>();
    render(
      <DaraGrid ref={ref} items={rows()}>
        <>
          <DaraGridColumn name="person" label="사용자">
            <DaraGridColumn name="id" label="ID" width={80} />
            <DaraGridColumn name="name" label="이름" width={140} />
          </DaraGridColumn>
        </>
      </DaraGrid>,
    );
    expect(ref.current!.grid!.getFields().map((field) => field.name)).toContain('name');
  });

  it('트리 행 이동 옵션(draggable·allowChangeParent)을 코어에 전달하고 같은 옵션이면 재생성하지 않는다', () => {
    const ref = createRef<DaraGridHandle>();
    const draggable = vi.fn(() => true);
    const body = { rowMove: { enabled: true, dragHandle: 'name', allowChangeParent: true, draggable } };
    const treeFields = [{ name: 'name', label: '이름', width: 200, renderer: { type: 'tree' } }];
    const items = [{ id: 'a', name: 'A', children: [{ id: 'a1', name: 'A1' }] }];
    const tree = { expandDepth: 2 };
    const view = render(<DaraGrid ref={ref} fields={treeFields} items={items} rowIdField="id" tree={tree} body={body} />);
    const grid = ref.current!.grid!;
    const rowMove = grid.getOptions().body.rowMove!;
    expect(rowMove.allowChangeParent).toBe(true);
    expect(rowMove.draggable).toBe(draggable);
    expect(grid.getAllItems().map((item) => item.name)).toEqual(['A', 'A1']);

    view.rerender(
      <DaraGrid ref={ref} fields={treeFields} items={items} rowIdField="id" tree={{ ...tree }} body={{ rowMove: { ...body.rowMove } }} />,
    );
    expect(ref.current!.grid).toBe(grid);
  });

  it('renderer 에 switch 를 지정하면 보기 전용 switch 로 그린다', () => {
    const view = render(
      <DaraGrid
        editable
        fields={[{ name: 'use', label: '사용', width: 100, renderer: { type: 'switch', trueValue: 'Y', falseValue: 'N' } }]}
        items={[{ id: 'a', use: 'Y' }]}
      />,
    );
    const slider = view.container.querySelector<HTMLElement>('.dg-body td:not(.dg-aside) .dg-slider')!;
    expect(slider.classList.contains('dg-readonly')).toBe(true);
    expect(slider.classList.contains('dg-checked')).toBe(true);
  });

  it('체크 props와 ref 작업의 상태 변경을 동기화한다', () => {
    const ref = createRef<DaraGridHandle>();
    const checked = vi.fn();
    render(
      <DaraGrid
        ref={ref}
        fields={fields}
        items={rows()}
        rowIdField="id"
        checkedIds={['a']}
        onCheckedIdsChange={checked}
      />,
    );
    expect(ref.current!.grid!.getCheckedIds()).toEqual(['a']);
    act(() => ref.current!.run((grid) => grid.setCheckedItemByValue('id', ['b'])));
    expect(checked).toHaveBeenLastCalledWith(['b']);
  });

  it('변경 콜백의 배열을 돌려주어도 setItems를 반복하지 않는다', () => {
    const ref = createRef<DaraGridHandle>();
    const change = vi.fn();
    const items = rows();
    const view = render(<DaraGrid ref={ref} fields={fields} items={items} rowIdField="id" onItemsChange={change} />);
    const grid = ref.current!.grid!;
    act(() => ref.current!.run((instance) => instance.addItems([{ id: 'c', name: '추가' }])));
    expect(change).toHaveBeenCalledTimes(1);
    const emitted = change.mock.calls[0][0];
    expect(emitted).toHaveLength(3);
    const setter = vi.spyOn(grid, 'setItems');
    view.rerender(<DaraGrid ref={ref} fields={fields} items={emitted} rowIdField="id" onItemsChange={change} />);
    expect(setter).not.toHaveBeenCalled();
  });

  it('DOM 편집 신호를 지연 처리하며 사용자 입력 배열을 보존한다', async () => {
    const ref = createRef<DaraGridHandle>();
    const change = vi.fn();
    const items = rows();
    const view = render(<DaraGrid ref={ref} fields={fields} items={items} rowIdField="id" onItemsChange={change} />);
    ref.current!.grid!.getItemById('a').name = '수정됨';
    fireEvent.focusOut(view.container.firstElementChild!);
    await act(() => new Promise((resolve) => setTimeout(resolve, 10)));
    expect(change).toHaveBeenCalledTimes(1);
    expect(change.mock.calls[0][0][0].name).toBe('수정됨');
    expect(items[0].name).toBe('홍길동');
  });

  it('복수 인스턴스의 데이터와 정리 동작이 독립적이다', () => {
    const first = createRef<DaraGridHandle>();
    const second = createRef<DaraGridHandle>();
    render(
      <>
        <DaraGrid ref={first} fields={fields} items={rows()} />
        <DaraGrid ref={second} fields={fields} items={[]} />
      </>,
    );
    act(() => first.current!.run((grid) => grid.addItems([{ name: '추가' }])));
    expect(second.current!.grid!.getAllItems()).toHaveLength(0);
  });

  it('최상위 콜백을 교체하면 재생성 없이 최신 콜백을 호출한다', () => {
    const ref = createRef<DaraGridHandle>();
    const first = vi.fn();
    const next = vi.fn();
    const items = rows();
    const view = render(<DaraGrid ref={ref} fields={fields} items={items} onCellClick={first} />);
    const grid = ref.current!.grid!;
    view.rerender(<DaraGrid ref={ref} fields={fields} items={items} onCellClick={next} />);
    grid.getOptions().body.cellClick?.({} as never);
    expect(ref.current!.grid).toBe(grid);
    expect(first).not.toHaveBeenCalled();
    expect(next).toHaveBeenCalledOnce();
  });

  it('부모 재렌더링이 대기 중인 편집 알림을 삼키지 않는다', async () => {
    const ref = createRef<DaraGridHandle>();
    const change = vi.fn();
    const items = rows();
    const view = render(<DaraGrid ref={ref} fields={fields} items={items} rowIdField="id" onItemsChange={change} />);
    ref.current!.grid!.getItemById('a').name = '변경';
    fireEvent.focusOut(view.container.firstElementChild!);
    view.rerender(
      <DaraGrid ref={ref} fields={fields} items={items} rowIdField="id" onItemsChange={change} className="updated" />,
    );
    await act(() => new Promise((resolve) => setTimeout(resolve, 10)));
    expect(change).toHaveBeenCalledOnce();
    expect(view.container.querySelector('.daracl-grid')).not.toBeNull();
    expect(view.container.firstElementChild!.classList.contains('updated')).toBe(true);
  });

  it('비동기 작업 완료 후 동기화하고 unmount 후에는 알리지 않는다', async () => {
    const ref = createRef<DaraGridHandle>();
    const change = vi.fn();
    const view = render(<DaraGrid ref={ref} fields={fields} items={rows()} rowIdField="id" onItemsChange={change} />);
    await act(async () => {
      const result = await ref.current!.run(async (grid) => {
        await Promise.resolve();
        grid.addItems([{ id: 'c', name: '비동기' }]);
        return 42;
      });
      expect(result).toBe(42);
    });
    expect(change).toHaveBeenCalledOnce();
    fireEvent.focusOut(view.container.firstElementChild!);
    view.unmount();
    await act(() => new Promise((resolve) => setTimeout(resolve, 10)));
    expect(change).toHaveBeenCalledOnce();
  });
});
