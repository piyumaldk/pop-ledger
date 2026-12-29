import type { ParsedFile } from './contentLoader';

export function toSelectionUint8Array(value: unknown): Uint8Array | null {
  if (value instanceof Uint8Array) return value;
  if (
    value &&
    typeof value === 'object' &&
    'toUint8Array' in value &&
    typeof (value as { toUint8Array?: unknown }).toUint8Array === 'function'
  ) {
    return (value as { toUint8Array: () => Uint8Array }).toUint8Array();
  }
  return null;
}

export function checkedToSelectionBytes(checked: Record<string, boolean>, file: ParsedFile): Uint8Array {
  const total = file.sections.reduce((sum, section) => sum + section.items.length, 0);
  const bytes = new Uint8Array(Math.ceil(total / 8));

  let index = 0;
  for (let si = 0; si < file.sections.length; si++) {
    for (let ii = 0; ii < file.sections[si].items.length; ii++, index++) {
      if (checked[`${si}-${ii}`]) bytes[index >> 3] |= 1 << (index & 7);
    }
  }
  return bytes;
}

export function selectionBytesToChecked(bytes: Uint8Array, file: ParsedFile): Record<string, boolean> {
  const checked: Record<string, boolean> = {};
  let index = 0;
  for (let si = 0; si < file.sections.length; si++) {
    for (let ii = 0; ii < file.sections[si].items.length; ii++, index++) {
      if ((bytes[index >> 3] & (1 << (index & 7))) !== 0) checked[`${si}-${ii}`] = true;
    }
  }
  return checked;
}

export function countSelectionBits(bytes: Uint8Array): number {
  let count = 0;
  for (const byte of bytes) {
    let value = byte;
    while (value) {
      count += value & 1;
      value >>= 1;
    }
  }
  return count;
}

export function getStoredSelectionCount(data: Record<string, unknown> | null): number {
  const bytes = toSelectionUint8Array(data?.selection);
  return bytes ? countSelectionBits(bytes) : 0;
}
