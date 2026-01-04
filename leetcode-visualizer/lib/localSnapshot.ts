import type { SimulationStep } from '@/types';

export type LocalRunSnapshotV1 = {
  version: 1;
  createdAt: string;
  selectedTypeId: string;
  code: string;
  inputsText: string;
  steps: SimulationStep[];
};

export function makeSnapshotV1(input: Omit<LocalRunSnapshotV1, 'version' | 'createdAt'>): LocalRunSnapshotV1 {
  return {
    version: 1,
    createdAt: new Date().toISOString(),
    ...input,
  };
}

export function isSnapshotV1(value: any): value is LocalRunSnapshotV1 {
  return !!(
    value &&
    value.version === 1 &&
    typeof value.createdAt === 'string' &&
    typeof value.selectedTypeId === 'string' &&
    typeof value.code === 'string' &&
    typeof value.inputsText === 'string' &&
    Array.isArray(value.steps)
  );
}

export function downloadJson(filename: string, data: unknown) {
  const json = JSON.stringify(data, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();

  URL.revokeObjectURL(url);
}

export async function readJsonFile(file: File): Promise<unknown> {
  const text = await file.text();
  return JSON.parse(text);
}
