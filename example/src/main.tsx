import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { DaraGrid, DaraGridColumn, useDaraGrid } from '../../src';
import './style.css';

const initialItems = [
  { id: '1', name: '홍길동', team: '개발', age: 32 },
  { id: '2', name: '김민지', team: '디자인', age: 28 },
  { id: '3', name: '이준호', team: '개발', age: 35 },
];

function App() {
  const gridRef = useDaraGrid();
  const [items, setItems] = useState<Record<string, any>[]>(initialItems);
  const [dark, setDark] = useState(false);
  const [checked, setChecked] = useState<(string | number)[]>([]);
  const [grouped, setGrouped] = useState(false);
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
        <DaraGridColumn name="team" label="부서" width={160} sort />
        <DaraGridColumn name="age" label="나이" width={100} align="right" sort />
      </DaraGrid>
      <footer>
        전체
        {' '}
        {items.length}
        행 · 체크
        {checked.length}
        행 · 이름 셀을 더블클릭해 편집하세요.
      </footer>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
