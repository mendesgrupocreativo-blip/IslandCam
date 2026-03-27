#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const { PNG } = require('pngjs');

const LUT_SIZE = 16;
const WIDTH = LUT_SIZE * LUT_SIZE;
const HEIGHT = LUT_SIZE;
const OUTPUT_DIR = path.resolve(__dirname, '../assets/luts');

function clamp01(value) {
  return Math.min(1, Math.max(0, value));
}

function mix(a, b, t) {
  return a + (b - a) * t;
}

function smoothstep(edge0, edge1, x) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function luminance([r, g, b]) {
  return r * 0.2126 + g * 0.7152 + b * 0.0722;
}

function applySaturation([r, g, b], scale) {
  const l = luminance([r, g, b]);
  return [
    clamp01(l + (r - l) * scale),
    clamp01(l + (g - l) * scale),
    clamp01(l + (b - l) * scale)
  ];
}

function applyVibrance([r, g, b], amount) {
  const hsl = rgbToHsl(r, g, b);
  const boost = 1 + amount * (1 - hsl.s) * 1.45;
  return applySaturation([r, g, b], boost);
}

function applyContrast(value, amount, pivot = 0.5) {
  return clamp01((value - pivot) * amount + pivot);
}

function applySCurve(value, amount) {
  const s = value * value * (3 - 2 * value);
  return clamp01(mix(value, s, amount));
}

function liftBlacks(value, lift) {
  return clamp01(value * (1 - lift) + lift);
}

function compressHighlights(value, amount) {
  const h = smoothstep(0.68, 1, value);
  return clamp01(value - amount * h * h);
}

function rgbToHsl(r, g, b) {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;

  let h = 0;
  if (delta > 0) {
    if (max === r) {
      h = ((g - b) / delta + (g < b ? 6 : 0)) / 6;
    } else if (max === g) {
      h = ((b - r) / delta + 2) / 6;
    } else {
      h = ((r - g) / delta + 4) / 6;
    }
  }

  const l = (max + min) / 2;
  const s = delta === 0 ? 0 : delta / (1 - Math.abs(2 * l - 1));

  return { h, s, l };
}

function toneMasks(luma) {
  const shadows = 1 - smoothstep(0.2, 0.58, luma);
  const highlights = smoothstep(0.46, 0.9, luma);
  const midtones = clamp01(1 - Math.abs(luma * 2 - 1) * 1.45);
  return { shadows, midtones, highlights };
}

function skinPreservationMask([r, g, b]) {
  const hsl = rgbToHsl(r, g, b);
  const hueDistance = Math.min(Math.abs(hsl.h - 0.08), 1 - Math.abs(hsl.h - 0.08));
  const hueMask = 1 - smoothstep(0.03, 0.13, hueDistance);
  const satMask = smoothstep(0.08, 0.55, hsl.s);
  const lightMask = smoothstep(0.15, 0.82, hsl.l) * (1 - smoothstep(0.88, 1, hsl.l));
  return clamp01(hueMask * satMask * lightMask);
}

function applyPorlamartTransform(rgb) {
  let [r, g, b] = rgb;
  const luma = luminance([r, g, b]);
  const { shadows, midtones, highlights } = toneMasks(luma);

  r += highlights * 0.115 - shadows * 0.008;
  g += shadows * 0.085 + midtones * 0.012 - highlights * 0.008;
  b += shadows * 0.14 + midtones * 0.026 - highlights * 0.006;

  b += shadows * 0.09;
  r += highlights * 0.08;

  const skinMask = skinPreservationMask([r, g, b]);
  g -= skinMask * shadows * 0.095;
  r += skinMask * (0.03 + highlights * 0.02);
  b -= skinMask * 0.014;

  [r, g, b] = applySaturation([r, g, b], 0.9);

  r = applyContrast(r, 1.16);
  g = applyContrast(g, 1.16);
  b = applyContrast(b, 1.16);

  r = applySCurve(r, 0.24);
  g = applySCurve(g, 0.24);
  b = applySCurve(b, 0.24);

  r = liftBlacks(r, 0.04);
  g = liftBlacks(g, 0.04);
  b = liftBlacks(b, 0.04);

  b += midtones * 0.01;

  return [clamp01(r), clamp01(g), clamp01(b)];
}

function applyCocoSunsetTransform(rgb) {
  let [r, g, b] = rgb;
  const luma = luminance([r, g, b]);
  const { shadows, midtones, highlights } = toneMasks(luma);

  r += 0.055;
  g += 0.024;
  b -= 0.032;

  const shadowSatScale = 1 - shadows * 0.2;
  [r, g, b] = applySaturation([r, g, b], shadowSatScale);

  r += shadows * 0.032 + midtones * 0.095 + highlights * 0.06;
  g += shadows * 0.018 + midtones * 0.055 + highlights * 0.04;
  b -= shadows * 0.01 + midtones * 0.052 + highlights * 0.09;

  r += 0.028;

  [r, g, b] = applySaturation([r, g, b], 0.88);

  const beige = [0.72, 0.655, 0.54];
  r = mix(r, beige[0], 0.095);
  g = mix(g, beige[1], 0.085);
  b = mix(b, beige[2], 0.06);

  const cocoaBlack = [0.2, 0.145, 0.1];
  const cocoaShadowStrength = shadows * 0.34;
  r = mix(r, cocoaBlack[0], cocoaShadowStrength);
  g = mix(g, cocoaBlack[1], cocoaShadowStrength);
  b = mix(b, cocoaBlack[2], cocoaShadowStrength);

  r += shadows * 0.048;
  g += shadows * 0.022;
  b -= shadows * 0.06;

  r = applyContrast(r, 1.03);
  g = applyContrast(g, 1.03);
  b = applyContrast(b, 1.03);

  r = applySCurve(r, 0.12);
  g = applySCurve(g, 0.12);
  b = applySCurve(b, 0.12);

  r = compressHighlights(r, 0.06);
  g = compressHighlights(g, 0.06);
  b = compressHighlights(b, 0.05);

  r = liftBlacks(r, 0.13);
  g = liftBlacks(g, 0.13);
  b = liftBlacks(b, 0.13);

  const matteCocoa = [0.19, 0.14, 0.1];
  const matteBlend = shadows * 0.22;
  r = mix(r, Math.max(r, matteCocoa[0]), matteBlend);
  g = mix(g, Math.max(g, matteCocoa[1]), matteBlend);
  b = mix(b, Math.max(b, matteCocoa[2]), matteBlend);

  return [clamp01(r), clamp01(g), clamp01(b)];
}

function applyJuangriegoTransform(rgb) {
  let [r, g, b] = rgb;
  const luma = luminance([r, g, b]);
  const { shadows, midtones, highlights } = toneMasks(luma);

  r += 0.085;
  g += 0.045;
  b -= 0.03;

  r += shadows * 0.03 + midtones * 0.105 + highlights * 0.13;
  g += shadows * 0.015 + midtones * 0.06 + highlights * 0.085;
  b -= shadows * 0.01 + midtones * 0.05 + highlights * 0.075;

  const blueDominance = clamp01((b - r) * 1.2 + (b - g) * 0.8);
  g += blueDominance * (midtones * 0.08 + highlights * 0.045);
  b -= blueDominance * (midtones * 0.065 + highlights * 0.03);

  const skinMask = skinPreservationMask([r, g, b]);
  r += skinMask * 0.065;
  g += skinMask * 0.022;
  b -= skinMask * 0.03;

  [r, g, b] = applyVibrance([r, g, b], 0.58);
  [r, g, b] = applySaturation([r, g, b], 1.08);

  const cream = [0.965, 0.845, 0.67];
  const glow = highlights * 0.3;
  r = mix(r, cream[0], glow);
  g = mix(g, cream[1], glow);
  b = mix(b, cream[2], glow);

  r = applyContrast(r, 0.94);
  g = applyContrast(g, 0.94);
  b = applyContrast(b, 0.94);

  r = applySCurve(r, 0.08);
  g = applySCurve(g, 0.08);
  b = applySCurve(b, 0.08);

  r = liftBlacks(r, 0.11);
  g = liftBlacks(g, 0.11);
  b = liftBlacks(b, 0.11);

  r = compressHighlights(r, 0.03);
  g = compressHighlights(g, 0.024);
  b = compressHighlights(b, 0.018);

  return [clamp01(r), clamp01(g), clamp01(b)];
}

function applyLuisaCaceresIso400Transform(rgb) {
  const base = luminance(rgb);
  const deepToe = Math.pow(base, 1.28);
  const shadowOpenMask = 1 - smoothstep(0.03, 0.42, base);
  const shadowOpen = deepToe + shadowOpenMask * 0.075;
  let mono = mix(deepToe, shadowOpen, 0.5);

  mono = applyContrast(mono, 1.34);
  mono = applySCurve(mono, 0.22);

  const burnMask = smoothstep(0.7, 1, mono);
  mono = clamp01(mono + burnMask * 0.08);

  const gray = clamp01(mono);
  return [gray, gray, gray];
}

function writeLutPng(filePath, transformFn) {
  const png = new PNG({ width: WIDTH, height: HEIGHT });
  const max = LUT_SIZE - 1;

  for (let g = 0; g < LUT_SIZE; g += 1) {
    for (let b = 0; b < LUT_SIZE; b += 1) {
      for (let r = 0; r < LUT_SIZE; r += 1) {
        const input = [r / max, g / max, b / max];
        const output = transformFn(input);

        const x = r + b * LUT_SIZE;
        const y = g;
        const index = (y * WIDTH + x) * 4;

        png.data[index] = Math.round(clamp01(output[0]) * 255);
        png.data[index + 1] = Math.round(clamp01(output[1]) * 255);
        png.data[index + 2] = Math.round(clamp01(output[2]) * 255);
        png.data[index + 3] = 255;
      }
    }
  }

  const encoded = PNG.sync.write(png, {
    bitDepth: 8,
    colorType: 6,
    inputColorType: 6,
    deflateLevel: 9
  });

  fs.writeFileSync(filePath, encoded);
}

function ensureOutputDir() {
  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  }
}

function copyFile(sourcePath, targetPath) {
  fs.copyFileSync(sourcePath, targetPath);
}

function build() {
  ensureOutputDir();

  const targets = [
    {
      fileName: 'luisa-caceres-iso-400.png',
      aliases: ['vivid-1-16.png'],
      transform: applyLuisaCaceresIso400Transform
    },
    {
      fileName: 'porlamart.png',
      aliases: ['porlamar-16.png'],
      transform: applyPorlamartTransform
    },
    {
      fileName: 'coco_sunset.png',
      aliases: ['coco-sunset-16.png'],
      transform: applyCocoSunsetTransform
    },
    {
      fileName: 'juangriego.png',
      aliases: ['vivid-5-16.png'],
      transform: applyJuangriegoTransform
    }
  ];

  for (const target of targets) {
    const outputPath = path.join(OUTPUT_DIR, target.fileName);
    writeLutPng(outputPath, target.transform);

    for (const aliasFile of target.aliases) {
      copyFile(outputPath, path.join(OUTPUT_DIR, aliasFile));
    }

    console.log(`LUT generado: ${target.fileName} (256x16)`);
    for (const aliasFile of target.aliases) {
      console.log(`Alias actualizado: ${aliasFile}`);
    }
  }
}

try {
  build();
  process.exit(0);
} catch (error) {
  console.error('Error al generar LUTs:', error instanceof Error ? error.message : error);
  process.exit(1);
}
