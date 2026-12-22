export const MAX_DROPS = 12;

export const VERTEX = `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;

// All positions are CSS pixels in document space (y down), so ripples, seabed
// and text scroll together with the page.
export const FRAGMENT = `#version 300 es
precision highp float;
out vec4 outColor;
uniform vec2 uRes;
uniform float uScale, uTime, uScroll, uDoc, uDeep, uHasText;
uniform vec4 uDrops[${MAX_DROPS}];
uniform sampler2D uText;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
             mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { v += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= 0.5; }
  return v;
}

// Light focused by the surface onto the seabed.
float caustic(vec2 uv, float time) {
  vec2 p = mod(uv * 6.28318, 6.28318) - 250.0;
  vec2 i = p;
  float c = 1.0;
  for (int n = 0; n < 4; n++) {
    float t = time * (1.0 - 3.5 / float(n + 1));
    i = p + vec2(cos(t - i.x) + sin(t + i.y), sin(t - i.y) + cos(t + i.x));
    c += 1.0 / length(vec2(p.x / (sin(i.x + t) / 0.005), p.y / (cos(i.y + t) / 0.005)));
  }
  c = 1.17 - pow(c / 4.0, 1.4);
  return pow(abs(c), 8.0);
}

void main() {
  vec2 screen = vec2(gl_FragCoord.x, uRes.y * uScale - gl_FragCoord.y) / uScale;
  vec2 px = screen + vec2(0.0, uScroll);

  // Surface slope: slow swell plus a ring for every drop.
  vec2 q = px / 210.0;
  vec2 slope = vec2(
    sin(q.x * 1.3 + q.y * 0.7 + uTime * 0.9) + 0.6 * sin(q.x * -2.1 + q.y * 2.6 + uTime * 1.3),
    cos(q.x * 0.8 - q.y * 1.5 + uTime * 0.8) + 0.6 * cos(q.x * 2.4 + q.y * 1.7 - uTime * 1.1)) * 0.22;
  float glint = 0.0;
  for (int k = 0; k < ${MAX_DROPS}; k++) {
    vec4 d = uDrops[k];
    float age = uTime - d.z;
    if (age < 0.0 || age > 3.5) continue;
    vec2 v = px - d.xy;
    float r = length(v) + 0.001;
    float front = r - age * 210.0;
    float ring = sin(front * 0.105) * exp(-front * front / 2600.0) * exp(-age * 1.35) * d.w;
    slope += v / r * ring * 1.9;
    glint += ring * dot(v / r, vec2(-0.6, -0.8));
  }

  // How far down the water column this pixel is, 0 to 1.
  float edge = sin(px.x / 170.0 + uTime * 0.35) * 16.0 + sin(px.x / 71.0 - uTime * 0.5) * 6.0;
  float y = px.y + edge;
  float depth = 0.5 * smoothstep(0.86 * uRes.y, 1.4 * uRes.y, y)
              + 0.5 * smoothstep(1.4 * uRes.y, max(uDoc, 1.5 * uRes.y), y);
  depth *= uDeep;
  depth = mix(depth, floor(depth * 9.0 + 0.5) / 9.0, 0.6);

  // Seabed, tinted and contoured like a nautical chart.
  vec2 bed = px + slope * 15.0;
  float h = fbm(bed / 520.0 + 3.7);
  float side = smoothstep(0.15, 1.0, bed.x / uRes.x);
  float tone = clamp(h * 1.25 - 0.32 + side * 0.32, 0.0, 1.0);
  tone = mix(tone, floor(tone * 6.0) / 6.0, 0.65);
  vec3 col = mix(vec3(0.80, 0.945, 0.90), vec3(0.27, 0.70, 0.72), tone);
  float iso = (h * 1.25 + side * 0.32) * 12.0;
  float w = fwidth(iso);
  float line = 1.0 - smoothstep(0.0, 1.4 * w, abs(fract(iso - 0.5) - 0.5));
  col = mix(col, vec3(0.05, 0.38, 0.44), line * 0.26);

  // Refracted headline and its shadow on the seabed.
  if (uHasText > 0.5 && px.y < uRes.y + 40.0) {
    vec2 t = (px + slope * 7.0) / uRes;
    float shadow = texture(uText, t - vec2(9.0, 14.0) / uRes, 0.0).a;
    float ink = texture(uText, t).a;
    col = mix(col, col * vec3(0.55, 0.72, 0.76), shadow * 0.55);
    col = mix(col, vec3(0.012, 0.155, 0.195), ink * 0.97);
  }

  // Going down: teal, then blue-green, then almost no light.
  vec3 column = mix(vec3(0.03, 0.36, 0.42), vec3(0.012, 0.17, 0.215), smoothstep(0.25, 0.62, depth));
  column = mix(column, vec3(0.004, 0.055, 0.075), smoothstep(0.6, 1.0, depth));
  col = mix(col, column, smoothstep(0.0, 0.3, depth));

  float light = 1.0 - smoothstep(0.0, 0.75, depth);
  vec2 warp = vec2(noise(px / 330.0), noise(px / 330.0 + 9.0)) * 0.35;
  float c = caustic((px + slope * 12.0) / 620.0 + warp, uTime * 0.42 + 23.0);
  col += vec3(0.85, 1.0, 0.93) * min(c, 1.0) * 0.5 * light * light;
  col += glint * 0.32 * (0.3 + 0.7 * light);

  if (depth > 0.02) {
    float ray = noise(vec2((screen.x + screen.y * 0.45) / 95.0 + uTime * 0.06, uTime * 0.09));
    col += vec3(0.25, 0.75, 0.7) * pow(ray, 3.0) * 0.3 * smoothstep(0.0, 0.3, depth) * (1.0 - smoothstep(0.3, 0.9, depth));
    vec2 g = px / 74.0 + vec2(sin(uTime * 0.12) * 0.4, -uTime * 0.09);
    vec2 id = floor(g);
    vec2 o = vec2(hash(id), hash(id + 7.1)) * 0.7 + 0.15;
    float size = 0.012 + 0.018 * hash(id + 3.3);
    float speck = smoothstep(size, size * 0.3, length(fract(g) - o)) * step(0.55, hash(id + 1.9));
    col += vec3(0.6, 0.95, 0.88) * speck * 0.42 * smoothstep(0.35, 0.7, depth);
  }

  outColor = vec4(col, 1.0);
}`;
