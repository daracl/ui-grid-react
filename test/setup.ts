import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

// jsdom에는 Canvas 텍스트 측정과 실제 레이아웃이 없다.
HTMLCanvasElement.prototype.getContext = (() => ({
  font: '',
  measureText: (text: string) => ({ width: String(text).length * 8 }),
  fillText() {},
  fillRect() {},
  clearRect() {},
  save() {},
  restore() {},
  scale() {},
  translate() {},
})) as unknown as typeof HTMLCanvasElement.prototype.getContext;
afterEach(cleanup);
