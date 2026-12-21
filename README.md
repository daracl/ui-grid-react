# @daracl/grid-react

`@daracl/grid`를 React 18/19에서 사용하는 TypeScript 모듈입니다. `ui-grid-vue`의 코어 래퍼 구조를 참고하며 그리드 엔진과 SCSS는 `ui-grid`를 재사용합니다. 목록, 트리, 그룹, 편집, 검색, 페이징, 체크, History, 원격 dataSource 및 내보내기를 코어 옵션/API로 사용할 수 있습니다.

## 로컬 실행

기본 배치는 `ui-grid`와 `ui-grid-react`를 같은 부모 폴더에 둡니다. Node.js는 `package.json`의 `engines` 범위를 따릅니다.

```sh
# ui-grid에서 배포 산출물이 없거나 소스를 변경한 경우
pnpm run build

# ui-grid-react에서
pnpm install
pnpm run dev
```

`dev`가 출력하는 로컬 URL을 열면 테마 전환, 셀 편집, 행 추가, 체크, 그룹 보기, CSV 예제를 확인할 수 있습니다. 개발 포트는 Vite가 선택합니다.

현재 `@daracl/grid`는 Vue 모듈과 같이 `file:../ui-grid` 의존성입니다. 다른 위치의 체크아웃은 `pnpm add /path/to/ui-grid`로 지정할 수 있습니다. 레지스트리 배포 전에는 검증한 코어 버전 범위로 의존성을 바꾸고 다시 빌드·검증해야 합니다. 아직 레지스트리에 게시하지 않았습니다.

### 로컬 코어 반영

형제 폴더 `../ui-grid`의 변경을 이 저장소에서 확인하려면 다음 명령을 사용합니다. 코어 배포 대상(`files`: dist, style)과 `package.json`을 `node_modules/@daracl/grid`에 복사하며, 의존성은 다시 설치하지 않습니다.

```sh
pnpm run sync:grid               # ui-grid 빌드 후 복사
pnpm run sync:grid --skip-build  # 이미 빌드된 ui-grid 산출물만 복사
pnpm run build:sync              # sync:grid 후 이 패키지 빌드
pnpm install --force             # 잠금 파일의 버전으로 복원
```

## 기본 사용

```tsx
import { useState } from 'react';
import { DaraGrid, DaraGridColumn, useDaraGrid } from '@daracl/grid-react';
import '@daracl/grid-react/style.css';

export function UserGrid() {
  const gridRef = useDaraGrid();
  const [items, setItems] = useState<Record<string, any>[]>([
    { id: 'a', name: '홍길동', age: 30 },
  ]);

  return <>
    <button onClick={() => gridRef.current?.run((grid) =>
      grid.addItems([{ id: crypto.randomUUID(), name: '새 사용자', age: 20 }])
    )}>행 추가</button>
    <DaraGrid ref={gridRef} items={items} onItemsChange={setItems}
      rowIdField="id" height={320} editable>
      <DaraGridColumn name="name" label="이름" width={160}
        editable editRenderer={{ type: 'text' }} />
      <DaraGridColumn name="age" label="나이" width={80} align="right" sort />
    </DaraGrid>
  </>;
}
```

`fields` 배열도 지원하며 우선순위는 직접 prop → `options` → 선언형 컬럼입니다. 선언형 컬럼에는 중첩 컬럼, Fragment, 배열, 조건부 렌더링을 사용할 수 있습니다. 임의의 사용자 컴포넌트로 컬럼을 감싸는 방식과 React 셀 렌더러/portal은 제공하지 않습니다. 셀 renderer는 코어 계약을 따릅니다.

## Props와 수명 관리

| 입력 | 동작 |
| --- | --- |
| `options` | 코어 옵션의 기본값. 중첩 옵션은 필요한 속성만 지정 가능 |
| `fields`, `items`, `height`, `width`, `editable`, `body`, `tree` 등 | 동일한 이름의 코어 옵션. 직접 지정한 값이 options보다 우선 |
| `style`, `className`, `id`, `containerProps` | 컨테이너의 React CSS/DOM 속성. 이벤트·ARIA 속성은 containerProps 사용 |
| `gridStyle` | 코어의 본문 style 옵션. `options.style`로도 지정 가능 |
| `checkedIds`, `onCheckedIdsChange` | 체크 상태 연동. 안정적인 `rowIdField`를 반드시 지정 |
| `onItemsChange` | 편집/행 변경 후 전체 로드 행 변경 알림 |
| `onReady`, `onBeforeDestroy` | 코어 생성 및 해제 알림 |
| `onCellClick`, `onCellDblClick` | 코어 body 콜백과 함께 호출. false 취소 의미 유지 |

React StrictMode의 생성 → 해제 → 재생성 주기를 지원합니다. unmount 시 코어 인스턴스, 문서 이벤트, 대기 타이머를 정리합니다. `onReady`는 재생성 때마다 호출됩니다. 관련 수명 규칙은 [React useEffect 문서](https://react.dev/reference/react/useEffect)를 따릅니다.

`items`는 새 배열을 전달하면 `setItems`로 갱신하며 행의 순수 객체/배열을 복사해 부모 데이터의 직접 변경을 방지합니다. Date·함수·DOM·클래스 인스턴스는 참조를 유지하므로 사용자 정의 변경 가능 객체는 직접 관리해야 합니다. 배열이나 행을 제자리에서 수정하지 말고 새 배열을 전달하세요.

`theme`, `gridStyle`은 코어 setter로 갱신합니다. 컬럼 및 나머지 구조 옵션이 바뀌면 destroy 후 재생성하므로 선택, 스크롤, History와 미동기화 편집값은 초기화됩니다. 순수 객체/배열은 내용으로 비교하므로 같은 인라인 옵션 때문에 재생성하지 않습니다. 구조 옵션 내부의 함수는 참조로 비교하므로 필요하면 `useCallback`/`useMemo`로 유지하세요. 최상위 이벤트 props는 재생성 없이 최신 콜백을 사용합니다.

`onItemsChange`는 `getAllItems()`를 사용하므로 검색·페이지 전환으로 표시 행이 줄어도 부모 배열을 잘라내지 않습니다. 코어 계약상 트리는 평탄화된 행, 원격 페이징은 현재 로드된 행, soft 삭제는 삭제 상태의 행을 포함합니다. 중첩 tree 입력을 관리한다면 콜백 결과를 그대로 돌려주지 말고 애플리케이션에서 트리 구조로 변환하세요.

DOM 편집 신호와 원격 load/save/remove는 코어 처리가 끝난 다음 tick에 동기화합니다. 임의의 외부 코드가 코어를 직접 수정하는 것은 자동 관찰하지 않습니다. `run`을 사용하거나 작업 후 `syncState()`를 호출하세요. `onItemsChange`에 전달된 배열을 그대로 돌려주면 중복 `setItems`를 생략합니다.

## ref와 코어 API

```tsx
const gridRef = useDaraGrid();
// getItems, getAllItems, 검색, 선택, undo/redo, exportPdf/Excel/Csv/Json 등 모든 코어 API
gridRef.current?.grid?.getItems();
await gridRef.current?.run((grid) => grid.load());
gridRef.current?.syncState();
```

`ref.current.grid`는 현재 코어 인스턴스이며 마운트 전/해제 후에는 null입니다. `run`은 작업 결과를 반환하고 비동기 작업은 완료 후 동기화합니다. 인스턴스 수명은 컴포넌트가 관리하므로 직접 `destroy()`하지 마세요. 공통 설정은 `setDefaultOptions`, `setGridIcons`, `setGridMessage`, 행 내부 ID 추출은 `extractRowId`를 제공합니다.

## 스타일

배포 패키지에서는 `@daracl/grid-react/style.css`를 한 번 import하세요. 코어의 `.daracl-grid`, `.dg-*`, `--dui-*`, `--dg-*` 규칙과 고정 영역·편집기·숨김 레이어 스타일을 그대로 빌드합니다. 별도 React용 그리드 CSS를 복제하지 않습니다.

`<div data-daracl-theme="dark">`로 상위 테마를 지정하거나 `theme="dark"`로 개별 그리드를 고정할 수 있습니다. `theme`를 제거하면 상위 테마를 따릅니다. 기본 높이는 코어 기본값을 사용하며 예제처럼 명시적인 `height` 사용을 권장합니다.

브라우저 DOM을 사용하는 라이브러리입니다. SSR 전체 지원을 보장하지 않으며 SSR 프레임워크에서는 클라이언트 전용 경계에서 로드하세요.

## 검증과 빌드

```sh
pnpm lint            # ESLint + Stylelint (@daracl/lint-config). 자동 수정은 pnpm lint:fix
pnpm run typecheck
pnpm test
pnpm run build
pnpm run build:example
```

ESM/CJS, 타입 선언, 코어 스타일을 `dist`에 생성합니다. React와 코어 엔진은 번들 외부 의존성으로 유지합니다. 테스트는 실제 코어를 jsdom에 마운트하며 Canvas 측정만 보완합니다. 실제 브라우저 레이아웃, 스크롤, 포인터 드래그, 다운로드 결과의 시각 검증은 별도입니다.
