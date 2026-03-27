#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const { PNG } = require('pngjs');

const REQUIRED_SIZE = 16;
const DEFAULT_OUTPUT_DIR = path.resolve(__dirname, '../assets/luts');
const DEFAULT_GENERATED_FILE = path.resolve(__dirname, '../src/constants/generatedLuts.ts');
const DEFAULT_INPUT_PATHS = [
  'C:/Users/carlo/Downloads/IWLTBAP_-_Sedona_(Free_LUT)/IWLTBAP - Sedona (Free LUT)/LUTs by IWLTBAP (CUBE)/IWLTBAP Sedona - Standard.cube',
  'C:/Users/carlo/Downloads/vivid-luts-studio-dusk/Assets/Vivid LUTs 1.cube',
  'C:/Users/carlo/Downloads/vivid-luts-studio-dusk/Assets/Vivid LUTs 2.cube',
  'C:/Users/carlo/Downloads/vivid-luts-studio-dusk/Assets/Vivid LUTs 3.cube',
  'C:/Users/carlo/Downloads/vivid-luts-studio-dusk/Assets/Vivid LUTs 4.cube',
  'C:/Users/carlo/Downloads/vivid-luts-studio-dusk/Assets/Vivid LUTs 5.cube',
  'C:/Users/carlo/Downloads/vintage-overlay-lut-filmbro (1)/Vintage-Overlay-LUT/Assets/Universal-LUT---Vintage-Overlay.cube',
  'C:/Users/carlo/Downloads/teal--orange-film-studio-orange/Teal-and-Orange-Film/Assets/Teal-and-Orange.cube',
  'C:/Users/carlo/Downloads/cinematic-ice-blue-lut-studio-orange/Assets/Cinematic Ice Blue LUT.cube'
];

const IGNORE_VARIANT_REGEX = [
  /(?:^|[^a-z])(v-?log|s-?log|c-?log|log)(?:[^a-z]|$)/i,
  /(?:^|[^a-z])(flat|neutral-log)(?:[^a-z]|$)/i
];

const NAME_OVERRIDES = {
  sedona: {
    id: 'sedona',
    label: 'Sedona',
    appName: 'Golden Dust',
    vibe: 'warm desert cinematic'
  },
  'vivid-1': {
    id: 'vivid-1',
    label: 'Vivid 1',
    appName: 'Studio Bloom',
    vibe: 'clean vibrant editorial'
  },
  'vivid-2': {
    id: 'vivid-2',
    label: 'Vivid 2',
    appName: 'Neon Harbor',
    vibe: 'punchy contrast with cool highlights'
  },
  'vivid-3': {
    id: 'vivid-3',
    label: 'Vivid 3',
    appName: 'Dusk Pulse',
    vibe: 'moody dusk saturation'
  },
  'vivid-4': {
    id: 'vivid-4',
    label: 'Vivid 4',
    appName: 'Velvet Pop',
    vibe: 'rich tones with bold color separation'
  },
  'vivid-5': {
    id: 'vivid-5',
    label: 'Vivid 5',
    appName: 'Color Tide',
    vibe: 'high-energy tropical vivid look'
  },
  'teal-and-orange': {
    id: 'teal-and-orange',
    label: 'Teal and Orange',
    appName: 'GUACUCO TAN SKIN',
    vibe: 'caribbean golden skin with bronze highlights'
  },
  'cinematic-ice-blue': {
    id: 'cinematic-ice-blue',
    label: 'Cinematic Ice Blue',
    appName: 'Arctic Frame',
    vibe: 'cold cinematic blue atmosphere'
  },
  'vintage-overlay': {
    id: 'vintage-overlay',
    label: 'Vintage Overlay',
    appName: 'Archive Veil',
    vibe: 'faded film nostalgia with soft haze'
  }
};

const NOISE_TOKENS = new Set([
  'iwltbap',
  'lut',
  'luts',
  'cube',
  'free',
  'by',
  'assets',
  'pack',
  'look',
  'universal'
]);

function parseArgs(argv) {
  const options = {
    src: [],
    out: DEFAULT_OUTPUT_DIR,
    generated: DEFAULT_GENERATED_FILE,
    clean: false,
    dryRun: false,
    strictSize: false,
    targetSize: REQUIRED_SIZE
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];

    if (arg === '--clean') {
      options.clean = true;
      continue;
    }

    if (arg === '--dry-run') {
      options.dryRun = true;
      continue;
    }

    if (arg === '--strict-size') {
      options.strictSize = true;
      continue;
    }

    if (arg.startsWith('--size=')) {
      const parsed = Number(arg.slice('--size='.length));
      if (!Number.isInteger(parsed) || parsed < 2) {
        throw new Error('Valor inválido para --size');
      }
      options.targetSize = parsed;
      continue;
    }

    if (arg === '--size') {
      const next = argv[i + 1];
      if (!next) {
        throw new Error('Falta valor para --size');
      }
      const parsed = Number(next);
      if (!Number.isInteger(parsed) || parsed < 2) {
        throw new Error('Valor inválido para --size');
      }
      options.targetSize = parsed;
      i += 1;
      continue;
    }

    if (arg.startsWith('--src=')) {
      options.src.push(arg.slice('--src='.length));
      continue;
    }

    if (arg === '--src') {
      const next = argv[i + 1];
      if (!next) {
        throw new Error('Falta valor para --src');
      }
      options.src.push(next);
      i += 1;
      continue;
    }

    if (arg.startsWith('--out=')) {
      options.out = path.resolve(arg.slice('--out='.length));
      continue;
    }

    if (arg === '--out') {
      const next = argv[i + 1];
      if (!next) {
        throw new Error('Falta valor para --out');
      }
      options.out = path.resolve(next);
      i += 1;
      continue;
    }

    if (arg.startsWith('--generated=')) {
      options.generated = path.resolve(arg.slice('--generated='.length));
      continue;
    }

    if (arg === '--generated') {
      const next = argv[i + 1];
      if (!next) {
        throw new Error('Falta valor para --generated');
      }
      options.generated = path.resolve(next);
      i += 1;
      continue;
    }

    throw new Error(`Argumento no reconocido: ${arg}`);
  }

  options.src = options.src.length > 0 ? options.src.map((item) => path.resolve(item)) : DEFAULT_INPUT_PATHS.map((item) => path.resolve(item));
  options.out = path.resolve(options.out);
  options.generated = path.resolve(options.generated);

  return options;
}

function walkCubeFiles(inputPath, files, warnings) {
  if (!fs.existsSync(inputPath)) {
    warnings.push(`Ruta no encontrada: ${inputPath}`);
    return;
  }

  const stat = fs.statSync(inputPath);

  if (stat.isFile()) {
    if (inputPath.toLowerCase().endsWith('.cube')) {
      files.push(inputPath);
    }
    return;
  }

  const entries = fs.readdirSync(inputPath, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(inputPath, entry.name);
    if (entry.isDirectory()) {
      walkCubeFiles(fullPath, files, warnings);
    } else if (entry.isFile() && entry.name.toLowerCase().endsWith('.cube')) {
      files.push(fullPath);
    }
  }
}

function cleanTokens(rawName) {
  return rawName
    .toLowerCase()
    .replace(/[\[\](){}]+/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

function isLogVariant(rawName) {
  return IGNORE_VARIANT_REGEX.some((regex) => regex.test(rawName));
}

function toSlug(value) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-');
}

function toTitleCase(slug) {
  return slug
    .split('-')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function buildNameInfo(filePath) {
  const rawName = path.basename(filePath, path.extname(filePath));
  const rawTokens = cleanTokens(rawName);

  const variantTokens = new Set(['standard', 'std', 'vlog', 'v', 'log', 'slog', 'c', 'flat']);
  const filteredForFamily = rawTokens.filter((token) => !NOISE_TOKENS.has(token) && !variantTokens.has(token));

  const familyKey = toSlug(filteredForFamily.join(' ')) || toSlug(rawName);
  const standard = /(?:^|\W)(standard|std)(?:$|\W)/i.test(rawName);

  return {
    filePath,
    rawName,
    familyKey,
    standard,
    logVariant: isLogVariant(rawName)
  };
}

function pickPreferredVariant(groupItems) {
  const nonLog = groupItems.filter((item) => !item.logVariant);
  if (nonLog.length === 0) {
    return null;
  }

  const standards = nonLog.filter((item) => item.standard);
  if (standards.length > 0) {
    return standards.sort((a, b) => a.filePath.localeCompare(b.filePath))[0];
  }

  return nonLog.sort((a, b) => a.filePath.localeCompare(b.filePath))[0];
}

function parseCube(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  const lines = content.split(/\r?\n/);

  let size = null;
  const domainMin = [0, 0, 0];
  const domainMax = [1, 1, 1];
  const data = [];

  for (const lineRaw of lines) {
    const line = lineRaw.replace(/#.*/, '').trim();
    if (!line) {
      continue;
    }

    const parts = line.split(/\s+/);
    const keyword = parts[0]?.toUpperCase();

    if (keyword === 'TITLE') {
      continue;
    }

    if (keyword === 'LUT_3D_SIZE') {
      const parsed = Number(parts[1]);
      if (!Number.isInteger(parsed) || parsed <= 1) {
        throw new Error(`LUT_3D_SIZE inválido en ${filePath}`);
      }
      size = parsed;
      continue;
    }

    if (keyword === 'DOMAIN_MIN') {
      if (parts.length < 4) {
        throw new Error(`DOMAIN_MIN inválido en ${filePath}`);
      }
      domainMin[0] = Number(parts[1]);
      domainMin[1] = Number(parts[2]);
      domainMin[2] = Number(parts[3]);
      continue;
    }

    if (keyword === 'DOMAIN_MAX') {
      if (parts.length < 4) {
        throw new Error(`DOMAIN_MAX inválido en ${filePath}`);
      }
      domainMax[0] = Number(parts[1]);
      domainMax[1] = Number(parts[2]);
      domainMax[2] = Number(parts[3]);
      continue;
    }

    const values = parts.slice(0, 3).map((value) => Number(value));
    if (values.length !== 3 || values.some((value) => Number.isNaN(value))) {
      throw new Error(`Línea de datos inválida en ${filePath}: ${lineRaw}`);
    }

    data.push(values);
  }

  if (!size) {
    throw new Error(`No se encontró LUT_3D_SIZE en ${filePath}`);
  }

  const expectedPoints = size * size * size;
  if (data.length !== expectedPoints) {
    throw new Error(`Estructura inválida en ${filePath}. Esperados ${expectedPoints} puntos, recibidos ${data.length}`);
  }

  return {
    size,
    domainMin,
    domainMax,
    data
  };
}

function clamp01(value) {
  if (value < 0) return 0;
  if (value > 1) return 1;
  return value;
}

function toByte(value) {
  return Math.round(clamp01(value) * 255);
}

function getCubePoint(cube, r, g, b) {
  const idx = b + g * cube.size + r * cube.size * cube.size;
  return cube.data[idx];
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function trilinearSample(cube, rPos, gPos, bPos) {
  const max = cube.size - 1;

  const r0 = Math.floor(rPos);
  const g0 = Math.floor(gPos);
  const b0 = Math.floor(bPos);

  const r1 = Math.min(r0 + 1, max);
  const g1 = Math.min(g0 + 1, max);
  const b1 = Math.min(b0 + 1, max);

  const tr = rPos - r0;
  const tg = gPos - g0;
  const tb = bPos - b0;

  const c000 = getCubePoint(cube, r0, g0, b0);
  const c100 = getCubePoint(cube, r1, g0, b0);
  const c010 = getCubePoint(cube, r0, g1, b0);
  const c110 = getCubePoint(cube, r1, g1, b0);
  const c001 = getCubePoint(cube, r0, g0, b1);
  const c101 = getCubePoint(cube, r1, g0, b1);
  const c011 = getCubePoint(cube, r0, g1, b1);
  const c111 = getCubePoint(cube, r1, g1, b1);

  const out = [0, 0, 0];

  for (let i = 0; i < 3; i += 1) {
    const c00 = lerp(c000[i], c100[i], tr);
    const c10 = lerp(c010[i], c110[i], tr);
    const c01 = lerp(c001[i], c101[i], tr);
    const c11 = lerp(c011[i], c111[i], tr);

    const c0 = lerp(c00, c10, tg);
    const c1 = lerp(c01, c11, tg);

    out[i] = lerp(c0, c1, tb);
  }

  return out;
}

function resampleCube(cube, targetSize) {
  if (cube.size === targetSize) {
    return cube;
  }

  const sourceMax = cube.size - 1;
  const targetMax = targetSize - 1;
  const data = new Array(targetSize * targetSize * targetSize);

  for (let r = 0; r < targetSize; r += 1) {
    for (let g = 0; g < targetSize; g += 1) {
      for (let b = 0; b < targetSize; b += 1) {
        const rPos = (r / targetMax) * sourceMax;
        const gPos = (g / targetMax) * sourceMax;
        const bPos = (b / targetMax) * sourceMax;

        const idx = b + g * targetSize + r * targetSize * targetSize;
        data[idx] = trilinearSample(cube, rPos, gPos, bPos);
      }
    }
  }

  return {
    ...cube,
    size: targetSize,
    data
  };
}

function writeLutPng(cube, outputPath) {
  const size = cube.size;
  const png = new PNG({ width: size * size, height: size });

  for (let g = 0; g < size; g += 1) {
    for (let b = 0; b < size; b += 1) {
      for (let r = 0; r < size; r += 1) {
        const cubeIndex = b + g * size + r * size * size;
        const rgb = cube.data[cubeIndex];

        const x = r + b * size;
        const y = g;

        const pixelIndex = (png.width * y + x) << 2;
        png.data[pixelIndex] = toByte(rgb[0]);
        png.data[pixelIndex + 1] = toByte(rgb[1]);
        png.data[pixelIndex + 2] = toByte(rgb[2]);
        png.data[pixelIndex + 3] = 255;
      }
    }
  }

  const encoded = PNG.sync.write(png);
  fs.writeFileSync(outputPath, encoded);
}

function inferMetadata(familyKey) {
  const override = NAME_OVERRIDES[familyKey];
  if (override) {
    return {
      id: toSlug(override.id),
      label: override.label,
      appName: override.appName,
      vibe: override.vibe
    };
  }

  const id = toSlug(familyKey);
  const label = toTitleCase(id);

  return {
    id,
    label,
    appName: label,
    vibe: 'editorial balanced color'
  };
}

function ensureParentDir(targetPath) {
  const parent = path.dirname(targetPath);
  fs.mkdirSync(parent, { recursive: true });
}

function buildGeneratedFile(entries) {
  const body = entries
    .map((entry) => {
      const requirePath = `../../assets/luts/${entry.fileName}`;
      return [
        '  {',
        `    id: ${JSON.stringify(entry.id)},`,
        `    label: ${JSON.stringify(entry.label)},`,
        `    appName: ${JSON.stringify(entry.appName)},`,
        `    vibe: ${JSON.stringify(entry.vibe)},`,
        `    size: ${entry.size},`,
        `    source: require(${JSON.stringify(requirePath)}),`,
        '  },'
      ].join('\n');
    })
    .join('\n');

  return [
    'export const GENERATED_LUTS = [',
    body,
    '] as const;',
    ''
  ].join('\n');
}

function groupByFamily(items) {
  const map = new Map();
  for (const item of items) {
    if (!map.has(item.familyKey)) {
      map.set(item.familyKey, []);
    }
    map.get(item.familyKey).push(item);
  }
  return map;
}

function cleanOutputDir(outputDir) {
  if (!fs.existsSync(outputDir)) {
    return;
  }

  const entries = fs.readdirSync(outputDir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.isFile() && entry.name.endsWith('-16.png')) {
      fs.unlinkSync(path.join(outputDir, entry.name));
    }
  }
}

function main() {
  const options = parseArgs(process.argv.slice(2));

  const warnings = [];
  const errors = [];

  const discovered = [];
  for (const srcPath of options.src) {
    walkCubeFiles(srcPath, discovered, warnings);
  }

  if (discovered.length === 0) {
    throw new Error('No se encontraron archivos .cube en las rutas de entrada.');
  }

  const named = discovered.map((filePath) => buildNameInfo(filePath));
  const groups = groupByFamily(named);

  if (options.clean && !options.dryRun) {
    ensureParentDir(path.join(options.out, 'placeholder.tmp'));
    cleanOutputDir(options.out);
  }

  const usedIds = new Set();
  const generatedEntries = [];

  for (const [familyKey, groupItems] of groups.entries()) {
    const preferred = pickPreferredVariant(groupItems);

    if (!preferred) {
      warnings.push(`Grupo ${familyKey} omitido: solo se encontraron variantes LOG/S-LOG/V-LOG.`);
      continue;
    }

    try {
      const parsed = parseCube(preferred.filePath);
      let cube = parsed;

      if (parsed.size !== options.targetSize) {
        if (options.strictSize) {
          throw new Error(`LUT size no soportado (${parsed.size}) en ${preferred.filePath}. Se requiere ${options.targetSize}`);
        }

        warnings.push(`LUT remuestreado ${parsed.size} -> ${options.targetSize}: ${preferred.rawName}`);
        cube = resampleCube(parsed, options.targetSize);
      }

      const metadata = inferMetadata(familyKey);

      if (!metadata.id) {
        throw new Error(`ID técnico vacío para ${preferred.filePath}`);
      }

      if (usedIds.has(metadata.id)) {
        throw new Error(`ID duplicado detectado: ${metadata.id} (archivo ${preferred.filePath})`);
      }

      usedIds.add(metadata.id);

      const fileName = `${metadata.id}-${options.targetSize}.png`;
      const outputPath = path.join(options.out, fileName);

      if (!options.dryRun) {
        ensureParentDir(outputPath);
        writeLutPng(cube, outputPath);
      }

      generatedEntries.push({
        id: metadata.id,
        label: metadata.label,
        appName: metadata.appName,
        vibe: metadata.vibe,
        size: cube.size,
        sourceFile: preferred.filePath,
        fileName
      });
    } catch (error) {
      errors.push(error instanceof Error ? error.message : String(error));
    }
  }

  generatedEntries.sort((a, b) => a.id.localeCompare(b.id));

  if (!options.dryRun) {
    ensureParentDir(options.generated);
    const generatedSource = buildGeneratedFile(generatedEntries);
    fs.writeFileSync(options.generated, generatedSource, 'utf8');
  }

  console.log(`\nLUTs detectados: ${discovered.length}`);
  console.log(`LUTs convertidos: ${generatedEntries.length}`);
  console.log(`Output PNG: ${options.out}`);
  console.log(`Archivo generado: ${options.generated}`);

  if (warnings.length > 0) {
    console.log('\nWarnings:');
    for (const warning of warnings) {
      console.log(`- ${warning}`);
    }
  }

  if (errors.length > 0) {
    console.log('\nErrores:');
    for (const error of errors) {
      console.log(`- ${error}`);
    }
    process.exitCode = 1;
  }
}

try {
  main();
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}


