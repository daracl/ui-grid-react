/** 순수 옵션은 복사하며 함수·DOM·클래스 인스턴스의 정체성은 보존한다. */
function isPlain(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== 'object') return false;
  const proto = Object.getPrototypeOf(value);
  return Array.isArray(value) || proto === Object.prototype || proto === null;
}

export function snapshot<T>(value: T, seen = new WeakMap<object, unknown>()): T {
  if (!isPlain(value)) return value;
  if (seen.has(value)) return seen.get(value) as T;
  const result: Record<string, unknown> = Array.isArray(value) ? ([] as unknown as Record<string, unknown>) : {};
  seen.set(value, result);
  Object.keys(value).forEach((key) => {
    result[key] = snapshot(value[key], seen);
  });
  return result as T;
}

export function equal(a: unknown, b: unknown, seen = new WeakMap<object, object>()): boolean {
  if (Object.is(a, b)) return true;
  if (!isPlain(a) || !isPlain(b) || Array.isArray(a) !== Array.isArray(b)) return false;
  if (seen.get(a) === b) return true;
  seen.set(a, b);
  const keys = Object.keys(a);
  return (
    keys.length === Object.keys(b).length &&
    keys.every((key) => Object.prototype.hasOwnProperty.call(b, key) && equal(a[key], b[key], seen))
  );
}
