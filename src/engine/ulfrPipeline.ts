import {
  BLOOM_BLUR_FRAG,
  BLOOM_EXTRACT_FRAG,
  COMPOSITE_FRAG,
  createSceneFragmentShader,
  FULLSCREEN_QUAD_VERT,
  PARTICLE_FRAG,
  PARTICLE_VERT,
  SIMULATION_FRAG,
} from './ulfrShaders';
import type { PointerImpulse, SomaticState } from './somaticPhysics';

interface RenderTarget {
  fbo: WebGLFramebuffer;
  tex: WebGLTexture;
  width: number;
  height: number;
}

interface ProgramBundle {
  program: WebGLProgram;
  uniforms: Record<string, WebGLUniformLocation | null>;
}

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string
): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) {
    throw new Error('Failed to create WebGL shader');
  }
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const info = gl.getShaderInfoLog(shader) || 'Unknown shader compile error';
    gl.deleteShader(shader);
    throw new Error(info);
  }
  return shader;
}

function createProgramBundle(
  gl: WebGLRenderingContext,
  vertSource: string,
  fragSource: string,
  uniformNames: string[]
): ProgramBundle {
  const vert = compileShader(gl, gl.VERTEX_SHADER, vertSource);
  const frag = compileShader(gl, gl.FRAGMENT_SHADER, fragSource);
  const program = gl.createProgram();
  if (!program) {
    throw new Error('Failed to create WebGL program');
  }
  gl.attachShader(program, vert);
  gl.attachShader(program, frag);
  gl.linkProgram(program);
  gl.deleteShader(vert);
  gl.deleteShader(frag);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const info = gl.getProgramInfoLog(program) || 'Unknown program link error';
    gl.deleteProgram(program);
    throw new Error(info);
  }

  const uniforms: Record<string, WebGLUniformLocation | null> = {};
  for (const name of uniformNames) {
    uniforms[name] = gl.getUniformLocation(program, name);
  }

  return { program, uniforms };
}

function createRenderTarget(
  gl: WebGLRenderingContext,
  width: number,
  height: number
): RenderTarget {
  const tex = gl.createTexture();
  const fbo = gl.createFramebuffer();
  if (!tex || !fbo) {
    throw new Error('Failed to create WebGL render target');
  }

  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.RGBA,
    width,
    height,
    0,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    null
  );

  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferTexture2D(
    gl.FRAMEBUFFER,
    gl.COLOR_ATTACHMENT0,
    gl.TEXTURE_2D,
    tex,
    0
  );
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.bindTexture(gl.TEXTURE_2D, null);

  return { fbo, tex, width, height };
}

function resizeRenderTarget(
  gl: WebGLRenderingContext,
  target: RenderTarget,
  width: number,
  height: number
): void {
  if (target.width === width && target.height === height) return;
  target.width = width;
  target.height = height;
  gl.bindTexture(gl.TEXTURE_2D, target.tex);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.RGBA,
    width,
    height,
    0,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    null
  );
  gl.bindTexture(gl.TEXTURE_2D, null);
}

export class UlfrWebGLPipeline {
  private gl: WebGLRenderingContext;
  public readonly isSoftwareGl: boolean;

  private quadBuffer: WebGLBuffer;
  private particleBuffer: WebGLBuffer;
  private particleCount: number;

  private simProg: ProgramBundle;
  private sceneProg: ProgramBundle;
  private particleProg: ProgramBundle;
  private bloomExtractProg: ProgramBundle;
  private bloomBlurProg: ProgramBundle;
  private compositeProg: ProgramBundle;

  private simPing: RenderTarget;
  private simPong: RenderTarget;
  private sceneTarget: RenderTarget;
  private bloomA: RenderTarget;
  private bloomB: RenderTarget;

  private frameIndex = 0;

  constructor(gl: WebGLRenderingContext, isSoftwareGl: boolean) {
    this.gl = gl;
    this.isSoftwareGl = isSoftwareGl;

    const quadBuf = gl.createBuffer();
    if (!quadBuf) throw new Error('Failed to create quad VBO');
    this.quadBuffer = quadBuf;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    // Deterministic seeded GPU Lagrangian particle field (sparse motes in stillness, embers in agitation)
    this.particleCount = isSoftwareGl ? 900 : 3200;
    const seeds = new Float32Array(this.particleCount * 3);
    let rng = 1337;
    const nextRand = () => {
      rng = (rng * 16807) % 2147483647;
      return (rng - 1) / 2147483646;
    };
    for (let i = 0; i < this.particleCount; i++) {
      seeds[i * 3] = nextRand() * 2.4 - 1.2;
      seeds[i * 3 + 1] = nextRand() * 2.2 - 1.1;
      seeds[i * 3 + 2] = nextRand();
    }
    const pBuf = gl.createBuffer();
    if (!pBuf) throw new Error('Failed to create particle VBO');
    this.particleBuffer = pBuf;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.particleBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, seeds, gl.STATIC_DRAW);

    this.simProg = createProgramBundle(gl, FULLSCREEN_QUAD_VERT, SIMULATION_FRAG, [
      'u_prevSim',
      'u_texelSize',
      'u_resolution',
      'u_time',
      'u_dt',
      'u_frame',
      'u_entropy',
      'u_intensity',
      'u_rotation',
      'u_impulsePos',
      'u_impulseVel',
      'u_impulseStrength',
      'u_impulseHeat',
    ]);

    const fbmOctaves = isSoftwareGl ? 5 : 6;
    this.sceneProg = createProgramBundle(
      gl,
      FULLSCREEN_QUAD_VERT,
      createSceneFragmentShader(fbmOctaves),
      [
        'u_simTex',
        'u_resolution',
        'u_texelSize',
        'u_time',
        'u_entropy',
        'u_intensity',
        'u_rotation',
        'u_breath',
      ]
    );

    this.particleProg = createProgramBundle(gl, PARTICLE_VERT, PARTICLE_FRAG, [
      'u_resolution',
      'u_time',
      'u_entropy',
      'u_intensity',
      'u_rotation',
      'u_breath',
      'u_pointScale',
    ]);

    this.bloomExtractProg = createProgramBundle(
      gl,
      FULLSCREEN_QUAD_VERT,
      BLOOM_EXTRACT_FRAG,
      ['u_sceneTex']
    );

    this.bloomBlurProg = createProgramBundle(
      gl,
      FULLSCREEN_QUAD_VERT,
      BLOOM_BLUR_FRAG,
      ['u_tex', 'u_direction']
    );

    this.compositeProg = createProgramBundle(
      gl,
      FULLSCREEN_QUAD_VERT,
      COMPOSITE_FRAG,
      ['u_sceneTex', 'u_bloomTex', 'u_time', 'u_intensity', 'u_entropy']
    );

    const simW = isSoftwareGl ? 192 : 384;
    const simH = isSoftwareGl ? 128 : 256;
    this.simPing = createRenderTarget(gl, simW, simH);
    this.simPong = createRenderTarget(gl, simW, simH);

    this.sceneTarget = createRenderTarget(gl, 640, 360);
    this.bloomA = createRenderTarget(gl, 320, 180);
    this.bloomB = createRenderTarget(gl, 320, 180);
  }

  public resize(width: number, height: number): void {
    const gl = this.gl;
    const safeW = Math.max(2, width);
    const safeH = Math.max(2, height);
    resizeRenderTarget(gl, this.sceneTarget, safeW, safeH);
    const bloomW = Math.max(2, Math.floor(safeW / 2));
    const bloomH = Math.max(2, Math.floor(safeH / 2));
    resizeRenderTarget(gl, this.bloomA, bloomW, bloomH);
    resizeRenderTarget(gl, this.bloomB, bloomW, bloomH);
  }

  private bindFullscreenQuad(program: WebGLProgram): void {
    const gl = this.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuffer);
    const posLoc = gl.getAttribLocation(program, 'aPosition');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);
  }

  public render(
    canvasWidth: number,
    canvasHeight: number,
    timeSec: number,
    dtSec: number,
    state: SomaticState,
    impulse: PointerImpulse
  ): void {
    const gl = this.gl;
    this.frameIndex += 1;

    // 1. Ping-Pong Simulation Pass (Curl Advection + Vascular Memory + Thermal Scars)
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.simPong.fbo);
    gl.viewport(0, 0, this.simPong.width, this.simPong.height);
    gl.useProgram(this.simProg.program);
    this.bindFullscreenQuad(this.simProg.program);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.simPing.tex);
    gl.uniform1i(this.simProg.uniforms.u_prevSim, 0);
    gl.uniform2f(
      this.simProg.uniforms.u_texelSize,
      1 / this.simPong.width,
      1 / this.simPong.height
    );
    gl.uniform2f(this.simProg.uniforms.u_resolution, canvasWidth, canvasHeight);
    gl.uniform1f(this.simProg.uniforms.u_time, timeSec);
    gl.uniform1f(this.simProg.uniforms.u_dt, dtSec);
    gl.uniform1f(this.simProg.uniforms.u_frame, this.frameIndex);
    gl.uniform1f(this.simProg.uniforms.u_entropy, state.entropy);
    gl.uniform1f(this.simProg.uniforms.u_intensity, state.intensity);
    gl.uniform1f(this.simProg.uniforms.u_rotation, state.rotation);
    gl.uniform2f(this.simProg.uniforms.u_impulsePos, impulse.u, impulse.v);
    gl.uniform2f(this.simProg.uniforms.u_impulseVel, impulse.vx, impulse.vy);
    gl.uniform1f(
      this.simProg.uniforms.u_impulseStrength,
      impulse.active ? impulse.strength : 0
    );
    gl.uniform1f(this.simProg.uniforms.u_impulseHeat, impulse.heat);
    gl.drawArrays(gl.TRIANGLES, 0, 6);

    const swap = this.simPing;
    this.simPing = this.simPong;
    this.simPong = swap;

    // 2. Volumetric Strata + Dendritic Vasculature + Blackbody Scene Pass -> sceneTarget
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.sceneTarget.fbo);
    gl.viewport(0, 0, this.sceneTarget.width, this.sceneTarget.height);
    gl.useProgram(this.sceneProg.program);
    this.bindFullscreenQuad(this.sceneProg.program);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.simPing.tex);
    gl.uniform1i(this.sceneProg.uniforms.u_simTex, 0);
    gl.uniform2f(
      this.sceneProg.uniforms.u_resolution,
      this.sceneTarget.width,
      this.sceneTarget.height
    );
    gl.uniform2f(
      this.sceneProg.uniforms.u_texelSize,
      1 / this.simPing.width,
      1 / this.simPing.height
    );
    gl.uniform1f(this.sceneProg.uniforms.u_time, timeSec);
    gl.uniform1f(this.sceneProg.uniforms.u_entropy, state.entropy);
    gl.uniform1f(this.sceneProg.uniforms.u_intensity, state.intensity);
    gl.uniform1f(this.sceneProg.uniforms.u_rotation, state.rotation);
    gl.uniform1f(this.sceneProg.uniforms.u_breath, state.breathPhase);
    gl.drawArrays(gl.TRIANGLES, 0, 6);

    // 3. GPU Curl-Advected Lagrangian Particles Pass -> additive onto sceneTarget
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    gl.useProgram(this.particleProg.program);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.particleBuffer);
    const seedLoc = gl.getAttribLocation(this.particleProg.program, 'aSeed');
    gl.enableVertexAttribArray(seedLoc);
    gl.vertexAttribPointer(seedLoc, 3, gl.FLOAT, false, 0, 0);

    gl.uniform2f(
      this.particleProg.uniforms.u_resolution,
      this.sceneTarget.width,
      this.sceneTarget.height
    );
    gl.uniform1f(this.particleProg.uniforms.u_time, timeSec);
    gl.uniform1f(this.particleProg.uniforms.u_entropy, state.entropy);
    gl.uniform1f(this.particleProg.uniforms.u_intensity, state.intensity);
    gl.uniform1f(this.particleProg.uniforms.u_rotation, state.rotation);
    gl.uniform1f(this.particleProg.uniforms.u_breath, state.breathPhase);
    gl.uniform1f(
      this.particleProg.uniforms.u_pointScale,
      this.isSoftwareGl ? 0.8 : Math.min(window.devicePixelRatio || 1, 1.5)
    );
    gl.drawArrays(gl.POINTS, 0, this.particleCount);
    gl.disableVertexAttribArray(seedLoc);
    gl.disable(gl.BLEND);

    // 4A. Bloom Bright-Pass Extract -> bloomA
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.bloomA.fbo);
    gl.viewport(0, 0, this.bloomA.width, this.bloomA.height);
    gl.useProgram(this.bloomExtractProg.program);
    this.bindFullscreenQuad(this.bloomExtractProg.program);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.sceneTarget.tex);
    gl.uniform1i(this.bloomExtractProg.uniforms.u_sceneTex, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 6);

    // 4B. Dual-Pass Separable Blur (Horizontal -> bloomB, Vertical -> bloomA)
    gl.useProgram(this.bloomBlurProg.program);
    this.bindFullscreenQuad(this.bloomBlurProg.program);

    gl.bindFramebuffer(gl.FRAMEBUFFER, this.bloomB.fbo);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.bloomA.tex);
    gl.uniform1i(this.bloomBlurProg.uniforms.u_tex, 0);
    gl.uniform2f(
      this.bloomBlurProg.uniforms.u_direction,
      1.75 / this.bloomA.width,
      0
    );
    gl.drawArrays(gl.TRIANGLES, 0, 6);

    gl.bindFramebuffer(gl.FRAMEBUFFER, this.bloomA.fbo);
    gl.bindTexture(gl.TEXTURE_2D, this.bloomB.tex);
    gl.uniform2f(
      this.bloomBlurProg.uniforms.u_direction,
      0,
      1.75 / this.bloomB.height
    );
    gl.drawArrays(gl.TRIANGLES, 0, 6);

    // 5. Final ACES Filmic Composite -> Screen
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvasWidth, canvasHeight);
    gl.useProgram(this.compositeProg.program);
    this.bindFullscreenQuad(this.compositeProg.program);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.sceneTarget.tex);
    gl.uniform1i(this.compositeProg.uniforms.u_sceneTex, 0);

    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.bloomA.tex);
    gl.uniform1i(this.compositeProg.uniforms.u_bloomTex, 1);

    gl.uniform1f(this.compositeProg.uniforms.u_time, timeSec);
    gl.uniform1f(this.compositeProg.uniforms.u_intensity, state.intensity);
    gl.uniform1f(this.compositeProg.uniforms.u_entropy, state.entropy);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  public dispose(): void {
    const gl = this.gl;
    gl.deleteBuffer(this.quadBuffer);
    gl.deleteBuffer(this.particleBuffer);
    gl.deleteProgram(this.simProg.program);
    gl.deleteProgram(this.sceneProg.program);
    gl.deleteProgram(this.particleProg.program);
    gl.deleteProgram(this.bloomExtractProg.program);
    gl.deleteProgram(this.bloomBlurProg.program);
    gl.deleteProgram(this.compositeProg.program);
    for (const target of [
      this.simPing,
      this.simPong,
      this.sceneTarget,
      this.bloomA,
      this.bloomB,
    ]) {
      gl.deleteFramebuffer(target.fbo);
      gl.deleteTexture(target.tex);
    }
  }
}
