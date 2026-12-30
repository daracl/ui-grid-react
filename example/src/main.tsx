import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { DaraGrid, DaraGridColumn, useDaraGrid } from '../../src';
import './style.css';

const initialItems = [
  { id: '1', name: '홍길동', team: '개발', age: 32 },
  { id: '2', name: '김민지', team: '디자인', age: 28 },
  { id: '3', name: '이준호', team: '개발', age: 35 },
];

// 트리 행 이동 예제 데이터. 폴더는 하위 항목과 함께 옮겨진다.
const treeItems = [
  {
    id: 'dev',
    name: '개발',
    use: 'Y',
    children: [
      { id: 'dev-web', name: '웹', use: 'Y', children: [{ id: 'dev-web-1', name: '홍길동', use: 'Y' }] },
      { id: 'dev-app', name: '앱', use: 'N' },
    ],
  },
  { id: 'design', name: '디자인', use: 'Y', children: [{ id: 'design-1', name: '김민지', use: 'N' }] },
  { id: 'sales', name: '영업', use: 'N' },
];

// 옵션 안의 함수가 렌더링마다 새로 만들어지면 그리드를 다시 만들므로 컴포넌트 밖에 둔다.
const treeOptions = { expandDepth: 3 };
// 부서 자동완성: 입력한 글자가 들어 있는 항목을 추천한다. 목록에 없는 값도 입력할 수 있다.
const teamEditRenderer = {
  type: 'autocomplete',
  listItem: { list: ['개발', '디자인', '영업', '인사', '재무'] },
  autocomplete: { minLength: 0 },
};
const treeBody = (allowChangeParent: boolean) => ({
  rowMove: {
    enabled: true,
    dragHandle: 'name',
    allowChangeParent,
    // 최상위 '개발' 은 옮기지 못하게 막는다
    draggable: isDraggable,
  },
});
function isDraggable(item: Record<string, any>) {
  return item.id !== 'dev';
}
const treeBodies = { fixed: treeBody(false), free: treeBody(true) };

function App() {
  const gridRef = useDaraGrid();
  const [items, setItems] = useState<Record<string, any>[]>(initialItems);
  const [dark, setDark] = useState(false);
  const [checked, setChecked] = useState<(string | number)[]>([]);
  const [grouped, setGrouped] = useState(false);
  const [changeParent, setChangeParent] = useState(true);
  return (
    <main data-daracl-theme={dark ? 'dark' : 'light'}>
      <header>
        <span>DARACL / REACT</span>
        <h1>React 데이터 그리드</h1>
        <p>기존 ui-grid 엔진과 스타일을 React에서 사용합니다.</p>
      </header>
      <section className="actions" aria-label="그리드 작업">
        <button onClick={() => setDark(!dark)}>{dark ? '라이트 테마' : '다크 테마'}</button>
        <button
          onClick={() =>
            gridRef.current?.run((grid) =>
              grid.addItems([{ id: crypto.randomUUID(), name: '새 사용자', team: '개발', age: 20 }]))}
        >
          행 추가
        </button>
        <button onClick={() => setItems(initialItems.map((item) => ({ ...item })))}>데이터 초기화</button>
        <button onClick={() => setGrouped(!grouped)}>{grouped ? '목록 보기' : '부서별 그룹'}</button>
        <button onClick={() => gridRef.current?.grid?.exportCsv()}>CSV 다운로드</button>
      </section>
      <DaraGrid
        ref={gridRef}
        items={items}
        onItemsChange={setItems}
        rowIdField="id"
        checkedIds={checked}
        onCheckedIdsChange={setChecked}
        height={380}
        editable
        groupingFields={grouped ? ['team'] : undefined}
        aside={{ rowCheckbox: { enabled: true } }}
      >
        <DaraGridColumn name="name" label="이름" width={180} editable editRenderer={{ type: 'text' }} />
        <DaraGridColumn name="team" label="부서" width={160} sort editable editRenderer={teamEditRenderer} />
        <DaraGridColumn name="age" label="나이" width={100} align="right" sort />
      </DaraGrid>
      <footer>
        전체
        {' '}
        {items.length}
        행 · 체크
        {checked.length}
        행 · 이름 셀을 더블클릭해 편집하세요. 부서 셀은 자동완성으로 편집합니다.
      </footer>
      <section className="example" aria-label="트리 행 이동">
        <h2>트리 행 이동</h2>
        <p>
          이름 컬럼을 잡아 옮깁니다. 폴더는 하위 항목과 함께 옮겨지고 자기 하위로는 놓을 수 없습니다.
          사용 컬럼은 보기 전용 switch 입니다.
        </p>
        <label>
          <input type="checkbox" checked={changeParent} onChange={(event) => setChangeParent(event.target.checked)} />
          {' '}
          allowChangeParent (행 가운데에 놓으면 그 행의 자식이 됩니다)
        </label>
        <DaraGrid
          items={treeItems}
          rowIdField="id"
          height={300}
          selectionMode="row"
          tree={treeOptions}
          body={changeParent ? treeBodies.free : treeBodies.fixed}
          aside={{ lineNumber: { enabled: true } }}
        >
          <DaraGridColumn name="name" label="이름" width={260} renderer={{ type: 'tree' }} />
          <DaraGridColumn
            name="use"
            label="사용"
            width={100}
            renderer={{ type: 'switch', trueValue: 'Y', falseValue: 'N', showLabel: true }}
          />
        </DaraGrid>
      </section>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
