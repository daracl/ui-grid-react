import { useRef } from 'react';
import type { DaraGridHandle } from './types';

/** <DaraGrid ref={gridRef}>에 연결하는 타입 지정 ref. */
export function useDaraGrid() {
  return useRef<DaraGridHandle>(null);
}
