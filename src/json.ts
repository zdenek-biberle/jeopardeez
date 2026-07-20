import { complex } from "mathjs";


export function jsonSerialize<T>(data: T): string {
  return JSON.stringify(data, (_key, value) => {
    if (value instanceof Map) {
      return { __type: 'Map', value: Array.from(value.entries()) };
    }
    if (value instanceof Set) {
      return { __type: 'Set', value: Array.from(value) };
    }
    return value;
  });
}

export function jsonDeserialize<T>(json: string): T {
  return JSON.parse(json, (_key, value) => {
    if (value && typeof value === 'object' && '__type' in value) {
      switch (value.__type) {
        case 'Map':
          return new Map(value.value);
        case 'Set':
          return new Set(value.value);
      }
    } else if (value && typeof value === "object" && "mathjs" in value && value.mathjs === "Complex") {
      return complex(value.re, value.im);
    }
    return value;
  });
}