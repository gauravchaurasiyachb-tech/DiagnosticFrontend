export type ValueType = 'NUMERIC' | 'TEXT' | 'DROPDOWN' | 'FORMULA';
export type Spec = { t: ValueType; m?: string; o?: string; f?: string; i?: string };

// The backend has only a "method" text field, so the value setup is stored in it as JSON.
export function readSpec(method?: string): Spec {
  if (method?.startsWith('{')) {
    try { return JSON.parse(method) as Spec; } catch { /* plain method text */ }
  }
  return { t: 'NUMERIC', m: method };
}

// Formula example: {Total Protein} - {Albumin}
export function calculate(formula: string, values: Record<string, string>): string {
  let missing = false;
  const math = formula.replace(/\{([^}]+)\}/g, (_, name: string) => {
    const raw = values[name.trim().toLowerCase()]?.trim();
    if (!raw || Number.isNaN(Number(raw))) missing = true;
    return `(${Number(raw)})`;
  });
  if (missing || !/^[\d+\-*/().\se]+$/.test(math)) return '';
  try {
    const result = Function(`"use strict"; return (${math});`)() as number;
    return Number.isFinite(result) ? String(Math.round(result * 100) / 100) : '';
  } catch { return ''; }
}
