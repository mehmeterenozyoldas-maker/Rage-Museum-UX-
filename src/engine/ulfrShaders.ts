export const FULLSCREEN_QUAD_VERT = `
precision highp float;
attribute vec2 aPosition;
varying vec2 vUv;

void main() {
  vUv = aPosition * 0.5 + 0.5;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}
`;

const NOISE_LIB = `
vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec3 permute(vec3 x) { return mod289(((x * 34.0) + 1.0) * x); }
vec4 permute(vec4 x) { return mod289(((x * 34.0) + 1.0) * x); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

// Smooth isotropic 2D simplex noise (zero grid artifacts, fast 3-corner evaluation)
float snoise2(vec2 v) {
  const vec4 C = vec4(
    0.211324865405187,   // (3.0 - sqrt(3.0)) / 6.0
    0.366025403784439,   // 0.5 * (sqrt(3.0) - 1.0)
   -0.577350269189626,   // -1.0 + 2.0 * C.x
    0.024390243902439    // 1.0 / 41.0
  );
  vec2 i  = floor(v + dot(v, C.yy));
  vec2 x0 = v - i + dot(i, C.xx);
  vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz;
  x12.xy -= i1;
  i = mod289(i);
  vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
  vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
  m = m * m;
  m = m * m;
  vec3 x = 2.0 * fract(p * C.www) - 1.0;
  vec3 h = abs(x) - 0.5;
  vec3 ox = floor(x + 0.5);
  vec3 a0 = x - ox;
  m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
  vec3 g;
  g.x  = a0.x  * x0.x  + h.x  * x0.y;
  g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130.0 * dot(m, g);
}

float snoise(vec3 v) {
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i  = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;
  i = mod289(i);
  vec4 p = permute(permute(permute(
             i.z + vec4(0.0, i1.z, i2.z, 1.0))
           + i.y + vec4(0.0, i1.y, i2.y, 1.0))
           + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 0.142857142857;
  vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0) * 2.0 + 1.0;
  vec4 s1 = floor(b1) * 2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}

vec2 curlVelocity(vec2 p, float t) {
  float eps = 0.03;
  float n1 = snoise(vec3(p.x, p.y + eps, t));
  float n2 = snoise(vec3(p.x, p.y - eps, t));
  float a = (n1 - n2) / (2.0 * eps);
  float n3 = snoise(vec3(p.x + eps, p.y, t));
  float n4 = snoise(vec3(p.x - eps, p.y, t));
  float b = (n3 - n4) / (2.0 * eps);
  return vec2(a, -b);
}
`;

/**
 * PASS 1: Continuous Somatic Fluid Wake & Memory Field (FBO Ping-Pong)
 * R = advected fluid density perturbation
 * G = kinetic wake / pointer & camera swirl memory
 * B = thermal adrenaline scar memory
 * A = fluid shear vorticity
 */
export const SIMULATION_FRAG = `
precision highp float;
varying vec2 vUv;

uniform sampler2D u_prevSim;
uniform vec2 u_texelSize;
uniform vec2 u_resolution;
uniform float u_time;
uniform float u_dt;
uniform float u_frame;
uniform float u_entropy;
uniform float u_intensity;
uniform float u_rotation;

uniform vec2 u_impulsePos;
uniform vec2 u_impulseVel;
uniform float u_impulseStrength;
uniform float u_impulseHeat;

${NOISE_LIB}

mat2 rot2(float a) {
  float c = cos(a);
  float s = sin(a);
  return mat2(c, -s, s, c);
}

void main() {
  vec2 aspect = vec2(u_resolution.x / max(u_resolution.y, 1.0), 1.0);
  vec2 p = (vUv - 0.5) * aspect * 1.8;
  p = rot2(u_rotation * 0.45) * p;

  if (u_frame < 2.0) {
    float n0 = snoise2(p * 0.85) * 0.5 + 0.5;
    gl_FragColor = vec4(n0, 0.0, 0.0, 0.0);
    return;
  }

  float tFlow = u_time * mix(0.04, 0.22, u_entropy);
  vec2 vel = curlVelocity(p * mix(0.85, 1.45, u_entropy), tFlow);

  vec2 diff = (vUv - u_impulsePos) * aspect;
  float dist2 = dot(diff, diff);
  float splat = exp(-dist2 / 0.018) * u_impulseStrength;
  vec2 swirl = vec2(-diff.y, diff.x) * splat * 2.2;
  vec2 totalVel = vel * mix(0.025, 0.14, u_entropy) + u_impulseVel * splat * 11.0 + swirl * 0.08;

  vec2 backUv = clamp(vUv - totalVel * u_dt, vec2(0.002), vec2(0.998));
  vec4 adv = texture2D(u_prevSim, backUv);

  vec4 nN = texture2D(u_prevSim, backUv + vec2(0.0, u_texelSize.y));
  vec4 nS = texture2D(u_prevSim, backUv - vec2(0.0, u_texelSize.y));
  vec4 nE = texture2D(u_prevSim, backUv + vec2(u_texelSize.x, 0.0));
  vec4 nW = texture2D(u_prevSim, backUv - vec2(u_texelSize.x, 0.0));
  vec4 lap = (nN + nS + nE + nW) * 0.25 - adv;

  float anchor = snoise(vec3(p * 0.9 + vel * 0.14, u_time * 0.035)) * 0.5 + 0.5;
  float phi = clamp(adv.r + lap.r * 0.18 + (anchor - adv.r) * 0.03 + splat * 0.12, 0.0, 1.0);

  float wake = clamp(adv.g * exp(-u_dt * 1.15) + lap.g * 0.16 + splat * 0.68, 0.0, 1.0);

  float coolFactor = exp(-u_dt * 1.5);
  float faultBand = smoothstep(0.09, 0.0, abs(phi - 0.5));
  float heatInput = u_intensity * faultBand * 0.26 + splat * u_impulseHeat * 0.60;
  float heat = clamp(adv.b * coolFactor + lap.b * 0.08 + heatInput, 0.0, 1.0);

  float shear = clamp(length(vel) * 0.20 * u_entropy + splat * 0.75 + adv.a * exp(-u_dt * 1.3), 0.0, 1.0);

  gl_FragColor = vec4(phi, wake, heat, shear);
}
`;

/**
 * PASS 2: ÚLFR Somatic Fluidity Core Shader
 * Faithful to the original 3.1 Pro Triple-Layer Domain-Warped Silk Architecture:
 *   1. Void Mist (Obsidian-silver heavy rolling vapor with smooth volumetric fold lighting)
 *   2. Muspelheim Ash (Deep pyroclastic charcoal smoke & glowing ember crevasses)
 *   3. Yin & Yang Coherence Boundary + Yggdrasil Bioluminescent Capillaries
 *   4. Berserkergang (Heat space-bending + arterial blackbody magma tear)
 */
export function createSceneFragmentShader(fbmOctaves = 6): string {
  return `
precision highp float;
varying vec2 vUv;

uniform sampler2D u_simTex;
uniform vec2 u_resolution;
uniform vec2 u_texelSize;
uniform float u_time;
uniform float u_entropy;
uniform float u_intensity;
uniform float u_rotation;
uniform float u_breath;

${NOISE_LIB}

mat2 rot2(float a) {
  float c = cos(a);
  float s = sin(a);
  return mat2(c, -s, s, c);
}

// Signed zero-mean silky FBM in [-1, 1] with wide dynamic range
float fbmSigned(vec2 x) {
  float v = 0.0;
  float a = 0.54;
  vec2 shift = vec2(100.0);
  mat2 rot = mat2(0.87758256, 0.47942554, -0.47942554, 0.87758256);
  for (int i = 0; i < ${fbmOctaves}; ++i) {
    v += a * snoise2(x);
    x = rot * x * 2.0 + shift;
    a *= 0.5;
  }
  return v;
}

// Smooth 3-octave silky boundary FBM (sweeping organic curves without jagged fractal noise)
float fbmBoundary(vec2 x) {
  float v = 0.0;
  float a = 0.56;
  mat2 rot = mat2(0.87758256, 0.47942554, -0.47942554, 0.87758256);
  for (int i = 0; i < 3; ++i) {
    v += a * snoise2(x);
    x = rot * x * 1.95 + vec2(41.7, 17.3);
    a *= 0.48;
  }
  return v;
}

float fbmDetail(vec2 x) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.87758256, 0.47942554, -0.47942554, 0.87758256);
  for (int i = 0; i < 4; ++i) {
    v += a * (snoise2(x) * 0.5 + 0.5);
    x = rot * x * 2.02 + vec2(37.2, -19.4);
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 aspect = vec2(u_resolution.x / max(u_resolution.y, 1.0), 1.0);
  vec2 uv = (vUv - 0.5) * 2.0 * aspect;
  vec4 sim = texture2D(u_simTex, vUv);

  // Smooth fluid-wake gradient from ping-pong simulation
  vec2 gradSim = vec2(
    texture2D(u_simTex, vUv + vec2(u_texelSize.x * 2.0, 0.0)).r -
    texture2D(u_simTex, vUv - vec2(u_texelSize.x * 2.0, 0.0)).r,
    texture2D(u_simTex, vUv + vec2(0.0, u_texelSize.y * 2.0)).r -
    texture2D(u_simTex, vUv - vec2(0.0, u_texelSize.y * 2.0)).r
  );

  // 1. Somatic Rotation & Calm Breath Expansion
  float breathScale = 1.0 + sin(u_breath) * 0.045 * (1.0 - u_entropy * 0.75);
  vec2 rotatedUV = rot2(u_rotation) * uv * breathScale;

  // Couple real-time pointer/camera kinetic wake directly into the flowing silk coordinates
  rotatedUV += gradSim * (0.28 + sim.g * 0.52);

  // 2. Heat Refraction (Adrenaline Distortion before Berserkergang tear)
  float heatStrength = clamp(u_intensity + sim.b * 0.35, 0.0, 1.0);
  if (heatStrength > 0.05) {
    float heatDist = fbmDetail(rotatedUV * 2.1 - vec2(0.0, u_time * 1.55));
    rotatedUV += vec2(heatDist - 0.5) * heatStrength * 0.14;
  }

  // 3. Triple-Layer Domain Warping (Hyper-Silky Fluids, True Full-Range 0..1 Field)
  float timeFlow = u_time * mix(0.055, 0.22, u_entropy);
  vec2 q;
  q.x = fbmSigned(rotatedUV * 0.65 + vec2(0.0, timeFlow)) * 0.5 + 0.5;
  q.y = fbmSigned(rotatedUV * 0.65 + vec2(5.2, 1.3) - vec2(timeFlow * 0.38, 0.0)) * 0.5 + 0.5;

  float turbulence = mix(0.95, 3.2, u_entropy) + sim.g * 0.85;
  vec2 r;
  r.x = fbmSigned(rotatedUV * 0.72 + turbulence * q + vec2(1.7, 9.2) + timeFlow * 1.45) * 0.5 + 0.5;
  r.y = fbmSigned(rotatedUV * 0.72 + turbulence * q + vec2(8.3, 2.8) + timeFlow * 1.15) * 0.5 + 0.5;

  // Sweeping silky boundary field (clean smooth S-curves, zero noisy crumpled edges)
  float warpSilk = fbmBoundary(rotatedUV * 0.68 + (r - 0.5) * 1.55);
  float macroField = snoise2(rotatedUV * 0.38 + (q - 0.5) * 0.75) * 0.48;
  float f = clamp(0.5 + warpSilk * 0.56 + macroField, 0.0, 1.0);

  // =========================================================================
  // MUSPELHEIM (The Weight of Pyroclastic Ash & Deep Ember Crevasses)
  // =========================================================================
  float ashBase = fbmDetail(rotatedUV * 1.35 - (r - 0.5) * 1.4 - vec2(0.0, u_time * 0.14));
  float ashDetail = fbmDetail(rotatedUV * 4.2 + (r - 0.5) * 1.05);
  vec3 ashCol = mix(vec3(0.008, 0.008, 0.011), vec3(0.11, 0.095, 0.10), smoothstep(0.22, 0.82, ashBase));

  float emberCrevasse = smoothstep(0.42, 0.49, ashBase) * (1.0 - smoothstep(0.49, 0.57, ashBase));
  float emberSparks = pow(ashDetail, 3.0) * emberCrevasse;
  float ashIgnite = smoothstep(0.16, 0.85, u_entropy + sim.g * 0.55);
  vec3 emberGlow = mix(vec3(0.98, 0.20, 0.02), vec3(1.42, 0.54, 0.12), ashDetail) * emberSparks * ashIgnite * 5.6;
  ashCol += emberGlow;

  // =========================================================================
  // THE VOID MIST (Niflheim Coherence — Smooth Heavy Obsidian-Silver Vapor)
  // =========================================================================
  vec2 mistCoord = rotatedUV * 1.02 + (r - 0.5) * 1.25 + vec2(u_time * 0.042, 0.0);
  float mistBase = fbmDetail(mistCoord);
  float mistR = fbmDetail(mistCoord + vec2(0.09, 0.0));
  float mistU = fbmDetail(mistCoord + vec2(0.0, 0.09));
  vec3 mistNormal = normalize(vec3((mistBase - mistR) * 1.65, (mistBase - mistU) * 1.65, 1.0));
  float mistLit = clamp(dot(mistNormal, normalize(vec3(-0.4, 0.65, 0.64))), 0.0, 1.0);

  vec3 deepMist = vec3(0.014, 0.018, 0.028);
  vec3 surfaceMist = vec3(0.175, 0.215, 0.285);
  vec3 mistCol = mix(deepMist, surfaceMist, smoothstep(0.20, 0.84, mistBase));

  float mistFlow = fbmDetail(rotatedUV * 2.1 - (r - 0.5) * 0.82 + vec2(u_time * 0.028, -u_time * 0.018));
  float softRidges = smoothstep(0.35, 0.82, mistFlow);
  mistCol += vec3(0.095, 0.135, 0.205) * softRidges * mix(0.65, 1.15, u_entropy);
  mistCol += vec3(0.12, 0.18, 0.28) * pow(mistLit, 2.0) * 0.35;

  // =========================================================================
  // THE BOUNDARY (Yin & Yang Coherence between Mist & Ash)
  // =========================================================================
  float balance = mix(0.48, 0.72, smoothstep(0.32, 0.90, u_entropy));
  float spread = mix(0.06, 0.42, u_entropy);
  float mask = smoothstep(balance - spread, balance + spread, f);
  vec3 col = mix(ashCol, mistCol, mask);

  // =========================================================================
  // YGGDRASIL CAPILLARIES (The Fragile Bioluminescent Nerve Bridge)
  // =========================================================================
  float faultLine = abs(f - 0.5);
  float rootStructure = fbmDetail(rotatedUV * 3.8 + (r - 0.5) * 1.6 - vec2(0.0, u_time * 0.04));
  float rootSecondary = fbmDetail(rotatedUV * 7.2 - (r - 0.5) * 1.0 + vec2(u_time * 0.025, 0.0));
  float primaryVeins = pow(max(0.0, 1.0 - abs(rootStructure * 2.0 - 1.0)), 7.5);
  float fineVeins = pow(max(0.0, 1.0 - abs(rootSecondary * 2.0 - 1.0)), 9.0) * 0.55;
  float veins = primaryVeins + fineVeins;

  float rootMask = smoothstep(0.11, 0.008, faultLine) * clamp(1.0 - u_entropy * 2.5, 0.0, 1.0);
  float rootPulse = sin(u_breath * 3.0) * 0.5 + 0.5;
  vec3 rootColor = vec3(0.36, 0.74, 1.15) * veins * rootMask * (0.95 + 0.90 * rootPulse);
  col += rootColor;

  // =========================================================================
  // BERSERKERGANG (The Exposed Nerve / Boiling Arterial Magma Tear)
  // =========================================================================
  float ruptureLevel = clamp(u_intensity * 1.12 + sim.b * 0.35, 0.0, 1.0);
  if (ruptureLevel > 0.06) {
    float activeRupture = smoothstep(0.06, 0.25, ruptureLevel);
    float tearWidth = ruptureLevel * 0.055;

    vec2 bloodUV = rotatedUV * 3.0 - vec2(0.0, u_time * 2.6);
    float bloodNoise = fbmDetail(bloodUV + (r - 0.5) * 1.6);
    float plasmaLines = pow(max(0.0, 1.0 - abs(fbmDetail(bloodUV * 1.8) * 2.0 - 1.0)), 3.8);

    vec3 bloodCore = mix(vec3(0.45, 0.01, 0.005), vec3(1.15, 0.72, 0.16), smoothstep(0.24, 0.78, bloodNoise));
    bloodCore += vec3(1.25, 0.98, 0.48) * plasmaLines * 0.65;

    float tearMask = smoothstep(tearWidth, max(0.004, tearWidth - 0.018), faultLine) * activeRupture;
    float bleedSpread = ruptureLevel * 0.26;
    float bleedMask = smoothstep(bleedSpread, 0.0, faultLine) * activeRupture;

    float pulse = sin(u_breath * 4.0) * 0.5 + 0.5;
    vec3 bloodGlow = vec3(0.92, 0.04, 0.01) * bleedMask * (0.45 + pulse * 0.55) * ruptureLevel;

    col = mix(col, col * 0.12, bleedMask * 0.76);
    col = mix(col, bloodCore, tearMask);
    col += bloodGlow * (1.0 - tearMask * 0.55);
  }

  gl_FragColor = vec4(max(col, vec3(0.0)), 1.0);
}
`;
}

/**
 * PASS 3: Subtle Mist Spores & Pyroclastic Ember Particles
 */
export const PARTICLE_VERT = `
precision highp float;
attribute vec3 aSeed;

uniform vec2 u_resolution;
uniform float u_time;
uniform float u_entropy;
uniform float u_intensity;
uniform float u_rotation;
uniform float u_breath;
uniform float u_pointScale;

varying float vLife;
varying float vHeat;
varying float vAlphaScale;

${NOISE_LIB}

mat2 rot2(float a) {
  float c = cos(a);
  float s = sin(a);
  return mat2(c, -s, s, c);
}

void main() {
  float activity = clamp(u_entropy * 1.05 + u_intensity * 1.15, 0.0, 1.0);
  float speed = mix(0.04, 0.30, activity);
  float life = fract(aSeed.z + u_time * speed * 0.24);
  vLife = sin(life * 3.14159265);

  vec2 pos = aSeed.xy;
  vec2 curl = curlVelocity(pos * 1.25 + aSeed.z * 3.1, u_time * 0.12);
  pos += curl * (0.14 + activity * 0.28) * life;
  pos.y += (u_entropy * 0.32 + u_intensity * 0.40) * (life - 0.5);

  pos = rot2(u_rotation) * pos;
  float aspect = u_resolution.x / max(u_resolution.y, 1.0);
  vec2 clip = vec2(pos.x / max(aspect, 0.5), pos.y);

  float depth = fract(aSeed.z * 17.31);
  vHeat = activity;
  // Keep calm mist serene (tiny trace of drifting motes); awaken into hot embers under agitation
  float sparseGate = step(0.86, fract(aSeed.z * 43.17));
  vAlphaScale = mix(sparseGate * 0.14, 0.65, activity) * mix(0.35, 1.0, depth);

  gl_Position = vec4(clip, 0.0, 1.0);
  gl_PointSize = mix(1.4, 4.0, depth) * u_pointScale * (0.7 + 0.4 * vLife);
}
`;

export const PARTICLE_FRAG = `
precision highp float;
varying float vLife;
varying float vHeat;
varying float vAlphaScale;

void main() {
  if (vAlphaScale < 0.01) discard;
  vec2 d = gl_PointCoord - vec2(0.5);
  float r2 = dot(d, d);
  if (r2 > 0.25) discard;

  float alpha = exp(-r2 * 16.0) * vLife * vAlphaScale;
  vec3 coolMist = vec3(0.55, 0.78, 1.05);
  vec3 hotEmber = vec3(1.45, 0.42, 0.08);
  vec3 col = mix(coolMist, hotEmber, vHeat);

  gl_FragColor = vec4(col * alpha, alpha);
}
`;

export const BLOOM_EXTRACT_FRAG = `
precision highp float;
varying vec2 vUv;
uniform sampler2D u_sceneTex;

void main() {
  vec3 c = texture2D(u_sceneTex, vUv).rgb;
  float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
  float soft = smoothstep(0.36, 1.05, lum);
  gl_FragColor = vec4(c * soft, 1.0);
}
`;

export const BLOOM_BLUR_FRAG = `
precision highp float;
varying vec2 vUv;
uniform sampler2D u_tex;
uniform vec2 u_direction;

void main() {
  vec3 sum = texture2D(u_tex, vUv).rgb * 0.227027;
  sum += texture2D(u_tex, vUv + u_direction * 1.384615).rgb * 0.316216;
  sum += texture2D(u_tex, vUv - u_direction * 1.384615).rgb * 0.316216;
  sum += texture2D(u_tex, vUv + u_direction * 3.230769).rgb * 0.070270;
  sum += texture2D(u_tex, vUv - u_direction * 3.230769).rgb * 0.070270;
  gl_FragColor = vec4(sum, 1.0);
}
`;

export const COMPOSITE_FRAG = `
precision highp float;
varying vec2 vUv;

uniform sampler2D u_sceneTex;
uniform sampler2D u_bloomTex;
uniform float u_time;
uniform float u_intensity;
uniform float u_entropy;

vec3 acesFilmic(vec3 x) {
  float a = 2.51;
  float b = 0.03;
  float c = 2.43;
  float d = 0.59;
  float e = 0.14;
  return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
}

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

void main() {
  vec2 centered = vUv - 0.5;
  float rDist = length(centered);
  float ca = (0.0006 + u_intensity * 0.0042) * rDist;
  vec2 dir = rDist > 0.0001 ? centered / rDist : vec2(0.0);

  vec3 scene;
  scene.r = texture2D(u_sceneTex, vUv + dir * ca).r;
  scene.g = texture2D(u_sceneTex, vUv).g;
  scene.b = texture2D(u_sceneTex, vUv - dir * ca).b;

  vec3 bloom = texture2D(u_bloomTex, vUv).rgb;
  vec3 hdr = scene + bloom * mix(0.42, 0.72, u_intensity);

  vec3 mapped = acesFilmic(hdr * 1.24);
  mapped = pow(mapped, vec3(0.95));

  float vig = smoothstep(1.06, 0.20, rDist * 1.08);
  mapped *= mix(0.28, 1.0, vig);

  float grain = (hash12(vUv * 950.0 + fract(u_time) * 137.0) - 0.5) * mix(0.016, 0.045, u_intensity);
  mapped = clamp(mapped + grain, 0.0, 1.0);

  gl_FragColor = vec4(mapped, 1.0);
}
`;
