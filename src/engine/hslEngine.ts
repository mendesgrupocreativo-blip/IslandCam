import { HslAdjustments } from '@/types/editor';

const hue = (value: number) => (Math.max(-100, Math.min(100, value)) / 100) * 0.18;
const sat = (value: number) => (Math.max(-100, Math.min(100, value)) / 100) * 0.8;
const lum = (value: number) => (Math.max(-100, Math.min(100, value)) / 100) * 0.7;

export function buildHslUniforms(hsl: HslAdjustments) {
  return {
    redHue: hue(hsl.red.hue),
    redSat: sat(hsl.red.saturation),
    redLum: lum(hsl.red.luminance),
    orangeHue: hue(hsl.orange.hue),
    orangeSat: sat(hsl.orange.saturation),
    orangeLum: lum(hsl.orange.luminance),
    yellowHue: hue(hsl.yellow.hue),
    yellowSat: sat(hsl.yellow.saturation),
    yellowLum: lum(hsl.yellow.luminance),
    greenHue: hue(hsl.green.hue),
    greenSat: sat(hsl.green.saturation),
    greenLum: lum(hsl.green.luminance),
    aquaHue: hue(hsl.aqua.hue),
    aquaSat: sat(hsl.aqua.saturation),
    aquaLum: lum(hsl.aqua.luminance),
    blueHue: hue(hsl.blue.hue),
    blueSat: sat(hsl.blue.saturation),
    blueLum: lum(hsl.blue.luminance),
    purpleHue: hue(hsl.purple.hue),
    purpleSat: sat(hsl.purple.saturation),
    purpleLum: lum(hsl.purple.luminance),
    magentaHue: hue(hsl.magenta.hue),
    magentaSat: sat(hsl.magenta.saturation),
    magentaLum: lum(hsl.magenta.luminance)
  };
}
