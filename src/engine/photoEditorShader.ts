export const PHOTO_EDITOR_SHADER = `
uniform shader image;
uniform shader lutTexture;
uniform vec2 resolution;
uniform float lutSize;
uniform float lutIntensity;
uniform float exposure;
uniform float contrast;
uniform float shadows;
uniform float highlights;
uniform float temperature;
uniform float saturation;
uniform float sharpness;
uniform float grain;
uniform float grainSize;
uniform float grainDensity;
uniform float grainType;
uniform float vignette;
uniform float haze;
uniform float blur;
uniform float focus;

uniform float redHue; uniform float redSat; uniform float redLum;
uniform float orangeHue; uniform float orangeSat; uniform float orangeLum;
uniform float yellowHue; uniform float yellowSat; uniform float yellowLum;
uniform float greenHue; uniform float greenSat; uniform float greenLum;
uniform float aquaHue; uniform float aquaSat; uniform float aquaLum;
uniform float blueHue; uniform float blueSat; uniform float blueLum;
uniform float purpleHue; uniform float purpleSat; uniform float purpleLum;
uniform float magentaHue; uniform float magentaSat; uniform float magentaLum;

float luma(vec3 c) {
  return dot(c, vec3(0.2126, 0.7152, 0.0722));
}

vec3 rgb2hsv(vec3 c) {
  vec4 K = vec4(0.0, -1.0 / 3.0, 2.0 / 3.0, -1.0);
  vec4 p = mix(vec4(c.bg, K.wz), vec4(c.gb, K.xy), step(c.b, c.g));
  vec4 q = mix(vec4(p.xyw, c.r), vec4(c.r, p.yzx), step(p.x, c.r));

  float d = q.x - min(q.w, q.y);
  float e = 1.0e-10;
  return vec3(abs(q.z + (q.w - q.y) / (6.0 * d + e)), d / (q.x + e), q.x);
}

vec3 hsv2rgb(vec3 c) {
  vec4 K = vec4(1.0, 2.0 / 3.0, 1.0 / 3.0, 3.0);
  vec3 p = abs(fract(c.xxx + K.xyz) * 6.0 - K.www);
  return c.z * mix(K.xxx, clamp(p - K.xxx, 0.0, 1.0), c.y);
}

float hueDistance(float h, float center) {
  float d = abs(h - center);
  return min(d, 1.0 - d);
}

float hueMask(float h, float center, float width) {
  return smoothstep(width, 0.0, hueDistance(h, center));
}

vec3 applyGroupHsl(vec3 hsv, float mask, float h, float s, float l) {
  hsv.x = fract(hsv.x + h * mask);
  hsv.y = clamp(hsv.y + s * mask, 0.0, 1.0);
  hsv.z = clamp(hsv.z + l * mask, 0.0, 1.0);
  return hsv;
}

vec3 applyHsl(vec3 color) {
  vec3 hsv = rgb2hsv(clamp(color, 0.0, 1.0));
  float h = hsv.x;

  float mRed = hueMask(h, 0.00, 0.09);
  float mOrange = hueMask(h, 0.08, 0.09);
  float mYellow = hueMask(h, 0.15, 0.09);
  float mGreen = hueMask(h, 0.33, 0.10);
  float mAqua = hueMask(h, 0.50, 0.10);
  float mBlue = hueMask(h, 0.66, 0.10);
  float mPurple = hueMask(h, 0.78, 0.09);
  float mMagenta = hueMask(h, 0.90, 0.09);

  hsv = applyGroupHsl(hsv, mRed, redHue, redSat, redLum);
  hsv = applyGroupHsl(hsv, mOrange, orangeHue, orangeSat, orangeLum);
  hsv = applyGroupHsl(hsv, mYellow, yellowHue, yellowSat, yellowLum);
  hsv = applyGroupHsl(hsv, mGreen, greenHue, greenSat, greenLum);
  hsv = applyGroupHsl(hsv, mAqua, aquaHue, aquaSat, aquaLum);
  hsv = applyGroupHsl(hsv, mBlue, blueHue, blueSat, blueLum);
  hsv = applyGroupHsl(hsv, mPurple, purpleHue, purpleSat, purpleLum);
  hsv = applyGroupHsl(hsv, mMagenta, magentaHue, magentaSat, magentaLum);

  return hsv2rgb(hsv);
}

float noise(vec2 p) {
  return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}

vec3 blurSample(vec2 xy, float amount) {
  if (amount < 0.001) {
    return image.eval(xy).rgb;
  }

  vec2 px = vec2(1.0 / resolution.x, 1.0 / resolution.y) * (2.0 + amount * 10.0);

  vec3 c = image.eval(xy).rgb * 0.36;
  c += image.eval(xy + vec2(px.x, 0.0)).rgb * 0.14;
  c += image.eval(xy - vec2(px.x, 0.0)).rgb * 0.14;
  c += image.eval(xy + vec2(0.0, px.y)).rgb * 0.14;
  c += image.eval(xy - vec2(0.0, px.y)).rgb * 0.14;
  c += image.eval(xy + px).rgb * 0.04;
  c += image.eval(xy - px).rgb * 0.04;
  return c;
}

vec3 sampleLut(vec3 color) {
  float size = max(lutSize, 2.0);
  float sizeMinusOne = size - 1.0;

  float blueIndex = clamp(color.b, 0.0, 1.0) * sizeMinusOne;
  float slice0 = floor(blueIndex);
  float slice1 = min(slice0 + 1.0, sizeMinusOne);
  float lerpFactor = fract(blueIndex);

  float redIndex = clamp(color.r, 0.0, 1.0) * sizeMinusOne;
  float greenIndex = clamp(color.g, 0.0, 1.0) * sizeMinusOne;

  float u0 = (slice0 * size + redIndex + 0.5) / (size * size);
  float u1 = (slice1 * size + redIndex + 0.5) / (size * size);
  float v = 1.0 - ((greenIndex + 0.5) / size);

  vec3 lut0 = lutTexture.eval(vec2(u0, v)).rgb;
  vec3 lut1 = lutTexture.eval(vec2(u1, v)).rgb;

  return mix(lut0, lut1, lerpFactor);
}

float grainSource(vec2 xy, float size, float type) {
  float frequency = mix(2.8, 0.45, clamp(size, 0.0, 1.0));
  vec2 baseCoord = xy * frequency;
  float base = noise(baseCoord);

  if (type < 0.5) {
    return base;
  }

  if (type < 1.5) {
    float medium = noise(floor(baseCoord * 1.6) / 1.6);
    return mix(base, medium, 0.55);
  }

  float coarse = noise(floor(baseCoord * 0.9) / 0.9);
  float broad = noise(baseCoord * 0.42 + vec2(7.13, 3.71));
  return mix(coarse, broad, 0.35);
}

half4 main(vec2 xy) {
  vec4 src = image.eval(xy);
  vec3 c = blurSample(xy, blur);

  c *= exp2(exposure);

  float lum = luma(c);
  float shadowMask = 1.0 - smoothstep(0.15, 0.65, lum);
  float highlightMask = smoothstep(0.35, 0.92, lum);

  c += shadows * shadowMask * 0.45;
  c += highlights * highlightMask * 0.45;

  c = (c - 0.5) * (1.0 + contrast) + 0.5;

  float g = luma(c);
  c = mix(vec3(g), c, 1.0 + saturation);

  c.r += temperature * 0.18;
  c.b -= temperature * 0.18;

  if (haze > 0.0) {
    c = mix(c, vec3(1.0), haze * 0.42);
    float fogLum = luma(c);
    c = mix(c, vec3(fogLum), haze * 0.1);
  } else {
    c = (c - 0.5) * (1.0 + (-haze) * 0.95) + 0.5;
    c = mix(c, vec3(luma(c)), (-haze) * 0.06);
  }

  c = applyHsl(c);

  if (lutIntensity > 0.001) {
    vec3 lutColor = sampleLut(clamp(c, 0.0, 1.0));
    c = c + (lutColor - c) * lutIntensity;
  }

  if (sharpness > 0.0) {
    vec3 soft = blurSample(xy, 0.2);
    c = c + (c - soft) * (sharpness * 0.85);
  } else if (sharpness < 0.0) {
    vec3 soft = blurSample(xy, 0.24 + abs(sharpness) * 0.5);
    c = mix(c, soft, abs(sharpness) * 0.65);
  }

  if (focus > 0.001) {
    vec3 medium = blurSample(xy, 0.18);
    float detail = luma(c) - luma(medium);
    c += vec3(detail) * (focus * 1.4);
  }

  vec2 uv = xy / resolution;
  float dist = distance(uv, vec2(0.5, 0.5));
  float vig = smoothstep(0.58, 0.99, dist);
  c *= (1.0 - vig * vignette * 0.9);

  float density = clamp(grainDensity, 0.0, 1.0);
  float grainSample = grainSource(xy, grainSize, grainType);
  float distribution = noise(xy * vec2(0.37, 0.51) + vec2(19.1, 4.7));
  float densityMask = smoothstep(1.0 - density, 1.0, distribution);
  float grainAmount = grain * mix(0.55, 1.55, density);
  float n = (grainSample - 0.5) * grainAmount * mix(0.25, 1.0, densityMask);
  c += vec3(n);

  return vec4(clamp(c, 0.0, 1.0), src.a);
}
`;
