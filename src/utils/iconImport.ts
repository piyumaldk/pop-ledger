export function unwrapIcon<T>(value: T): T {
  let current: unknown = value;
  while (
    current !== null
    && typeof current === 'object'
    && 'default' in current
  ) {
    current = (current as { default: unknown }).default;
  }
  return current as T;
}
