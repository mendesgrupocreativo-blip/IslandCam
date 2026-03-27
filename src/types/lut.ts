export type BuiltInLutId =
  | 'identity'
  | 'playa-el-agua'
  | 'atardecer-margarita'
  | 'coco-sunset'
  | 'porlamar'
  | 'la-asuncion'
  | 'bienmesabe'
  | 'guacuco'
  | 'tamarindo';

export type LutId = BuiltInLutId | (string & {});

export type LutLoadStatus = 'idle' | 'loading' | 'loaded' | 'error';

export type LutDefinition = {
  id: LutId;
  label: string;
  size: number;
  source: number;
};
