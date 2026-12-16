import type { DaraGridHandle } from './types';
import { useRef } from 'react';

/** <DaraGrid ref={gridRef}>에 연결하는 타입 지정 ref. */
export function useDaraGrid() {
  return useRef<DaraGridHandle>(null);
}
