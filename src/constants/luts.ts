import { GENERATED_LUTS } from '@/constants/generatedLuts';
import { LutDefinition, LutId } from '@/types/lut';

export const LUT_GRID_SIZE = 16;
export const DEFAULT_LUT_ID: LutId = 'identity';

const BUILT_IN_LUTS: LutDefinition[] = [
  {
    id: 'identity',
    label: 'Identity',
    size: LUT_GRID_SIZE,
    source: require('../../assets/luts/identity-16.png')
  },
  {
    id: 'playa-el-agua',
    label: 'Playa El Agua',
    size: LUT_GRID_SIZE,
    source: require('../../assets/luts/playa-el-agua-16.png')
  },
  {
    id: 'atardecer-margarita',
    label: 'Atardecer Margarita',
    size: LUT_GRID_SIZE,
    source: require('../../assets/luts/atardecer-margarita-16.png')
  },
  {
    id: 'coco-sunset',
    label: 'Coco Sunset',
    size: LUT_GRID_SIZE,
    source: require('../../assets/luts/coco-sunset-16.png')
  },
  {
    id: 'porlamar',
    label: 'Porlamar',
    size: LUT_GRID_SIZE,
    source: require('../../assets/luts/porlamar-16.png')
  },
  {
    id: 'la-asuncion',
    label: 'La Asuncion',
    size: LUT_GRID_SIZE,
    source: require('../../assets/luts/la-asuncion-16.png')
  },
  {
    id: 'bienmesabe',
    label: 'Bienmesabe',
    size: LUT_GRID_SIZE,
    source: require('../../assets/luts/bienmesabe-16.png')
  },
  {
    id: 'guacuco',
    label: 'Guacuco',
    size: LUT_GRID_SIZE,
    source: require('../../assets/luts/guacuco-16.png')
  },
  {
    id: 'tamarindo',
    label: 'Tamarindo',
    size: LUT_GRID_SIZE,
    source: require('../../assets/luts/tamarindo-16.png')
  }
];

const GENERATED_LUT_DEFINITIONS: LutDefinition[] = GENERATED_LUTS.map((item) => ({
  id: item.id,
  label: item.label,
  size: item.size,
  source: item.source
}));

function mergeLutsById(input: LutDefinition[]) {
  const map = new Map<string, LutDefinition>();

  for (const lut of input) {
    map.set(lut.id, lut);
  }

  return Array.from(map.values());
}

export const AVAILABLE_LUTS = mergeLutsById([...BUILT_IN_LUTS, ...GENERATED_LUT_DEFINITIONS]);

export const LUT_DEFINITIONS: Record<string, LutDefinition> = Object.fromEntries(
  AVAILABLE_LUTS.map((lut) => [lut.id, lut])
);
