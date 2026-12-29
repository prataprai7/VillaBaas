import { heightOf } from "./height";
import { lightAt } from "./light";
import { LAND_FRAGMENT, LAND_VERTEX, SKY_FRAGMENT, SKY_VERTEX } from "./shaders";

type Vec3 = [number, number, number];
type Box = [number, number, number, number];
export interface MapPoint { x: number; z: number; h: number }

/** public/map3d/terrain.json. x runs east and z south, in units of 100 km. h is metres. */
export interface Terrain {
  nx: number;
  nz: number;
  xs: number[];
  zs: number[];
  box: Box;
  valley: Box;
  pokhara: Box;
  villas: Record<string, MapPoint>;
  places: Record<string, MapPoint>;
  peaks: (MapPoint & { name: string })[];
  /** Little-endian 16-bit heights, row by row, in base64. */
  heights: string;
}

export interface Camera {
  /** Point the camera looks at. */
  x: number;
  y: number;
  z: number;
  distance: number;
  yaw: number;
  pitch: number;
  /** Moves the target up in the picture, to leave room for the cards below. */
  lift: number;
}

const normalize = (v: Vec3): Vec3 => {
  const length = Math.hypot(...v);
  return [v[0] / length, v[1] / length, v[2] / length];
};
const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

const FIELD_OF_VIEW = 1 / Math.tan(0.36);
const NEAR = 0.004;
const FAR = 9;

export interface View {
  matrix: Float32Array;
  eye: Vec3;
  right: Vec3;
  up: Vec3;
  forward: Vec3;
  lens: [number, number];
}

export function createView(camera: Camera, aspect: number): View {
  const { x, y, z, distance, yaw, pitch, lift } = camera;
  const eye: Vec3 = [
    x + Math.sin(yaw) * Math.cos(pitch) * distance,
    y + Math.sin(pitch) * distance,
    z + Math.cos(yaw) * Math.cos(pitch) * distance,
  ];
  const forward = normalize([x - eye[0], y + lift - eye[1], z - eye[2]]);
  const right = normalize(cross(forward, [0, 1, 0]));
  const up = cross(right, forward);

  // Column-major, as WebGL reads them.
  const look = [
    right[0], up[0], -forward[0], 0,
    right[1], up[1], -forward[1], 0,
    right[2], up[2], -forward[2], 0,
    -dot(right, eye), -dot(up, eye), dot(forward, eye), 1,
  ];
  const project = [
    FIELD_OF_VIEW / aspect, 0, 0, 0,
    0, FIELD_OF_VIEW, 0, 0,
    0, 0, (FAR + NEAR) / (NEAR - FAR), -1,
    0, 0, (2 * FAR * NEAR) / (NEAR - FAR), 0,
  ];
  const matrix = new Float32Array(16);
  for (let column = 0; column < 4; column++) {
    for (let row = 0; row < 4; row++) {
      for (let k = 0; k < 4; k++) matrix[column * 4 + row] += project[k * 4 + row] * look[column * 4 + k];
    }
  }
  return { matrix, eye, right, up, forward, lens: [aspect / FIELD_OF_VIEW, 1 / FIELD_OF_VIEW] };
}

/** Where a point of the land is on the screen. `inFront` is false behind the camera. */
export function projectPoint(view: View, [x, y, z]: Vec3, width: number, height: number) {
  const m = view.matrix;
  const w = m[3] * x + m[7] * y + m[11] * z + m[15];
  return {
    left: ((1 + (m[0] * x + m[4] * y + m[8] * z + m[12]) / w) / 2) * width,
    top: ((1 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w) / 2) * height,
    inFront: w > 0,
  };
}

const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Could not load ${src}`));
    image.src = src;
  });

interface Program {
  program: WebGLProgram;
  uniform: (name: string) => WebGLUniformLocation | null;
}

function createProgram(gl: WebGL2RenderingContext, vertex: string, fragment: string): Program {
  const program = gl.createProgram()!;
  const sources = [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const;
  for (const [type, source] of sources) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, `#version 300 es\nprecision highp float;\n${source}`);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) ?? "shader");
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? "program");

  const locations = new Map<string, WebGLUniformLocation | null>();
  return {
    program,
    uniform: (name) => {
      if (!locations.has(name)) locations.set(name, gl.getUniformLocation(program, name));
      return locations.get(name)!;
    },
  };
}

function createTexture(gl: WebGL2RenderingContext, image: HTMLImageElement, unit: number) {
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); // the pictures hold numbers, not colours
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
}

function createMesh(gl: WebGL2RenderingContext, program: WebGLProgram, vertices: Float32Array, size: number, indices?: Uint32Array) {
  const mesh = gl.createVertexArray();
  gl.bindVertexArray(mesh);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, "position");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, size, gl.FLOAT, false, 0, 0);
  if (indices) {
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
  }
  return mesh;
}

/** A grid of triangles over the land. `step` 2 leaves out every other point, for weaker devices. */
function buildLand(terrain: Terrain, heights: Uint16Array, step: number) {
  const { nx, nz, xs, zs } = terrain;
  const columns = Array.from({ length: Math.ceil(nx / step) }, (_, i) => i * step);
  const rows = Array.from({ length: Math.ceil(nz / step) }, (_, i) => i * step);

  const vertices = new Float32Array(columns.length * rows.length * 3);
  let v = 0;
  for (const row of rows) {
    for (const column of columns) {
      vertices[v++] = xs[column];
      vertices[v++] = heightOf(heights[row * nx + column]);
      vertices[v++] = zs[row];
    }
  }

  const indices = new Uint32Array((columns.length - 1) * (rows.length - 1) * 6);
  let i = 0;
  for (let row = 0; row < rows.length - 1; row++) {
    for (let column = 0; column < columns.length - 1; column++) {
      const a = row * columns.length + column;
      const below = a + columns.length;
      indices.set([a, below, a + 1, a + 1, below, below + 1], i);
      i += 6;
    }
  }
  return { vertices, indices };
}

/** Peaks fall between grid points, so each name goes on the highest drawn point nearby. */
export function drawnPeakHeights(terrain: Terrain, heights: Uint16Array): number[] {
  const { nx, xs, zs } = terrain;
  return terrain.peaks.map((peak) => {
    const column = xs.findIndex((x) => x > peak.x);
    const row = zs.findIndex((z) => z > peak.z);
    let highest = 0;
    for (let r = -4; r < 4; r++) {
      for (let c = -4; c < 4; c++) highest = Math.max(highest, heights[(row + r) * nx + column + c] || 0);
    }
    return heightOf(highest || peak.h);
  });
}

export function decodeHeights(base64: string): Uint16Array {
  const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  return new Uint16Array(bytes.buffer);
}

export class TerrainScene {
  private constructor(
    private gl: WebGL2RenderingContext,
    private land: Program,
    private sky: Program,
    private landMesh: WebGLVertexArrayObject | null,
    private skyMesh: WebGLVertexArrayObject | null,
    private indexCount: number
  ) {}

  static async create(canvas: HTMLCanvasElement, terrain: Terrain, heights: Uint16Array, weakDevice: boolean) {
    const gl = canvas.getContext("webgl2", { alpha: false, antialias: !weakDevice });
    if (!gl) throw new Error("This browser has no WebGL 2");

    const pictures = await Promise.all(["nepal", "valley", "pokhara"].map((name) => loadImage(`/map3d/${name}.jpg`)));
    const land = createProgram(gl, LAND_VERTEX, LAND_FRAGMENT);
    const sky = createProgram(gl, SKY_VERTEX, SKY_FRAGMENT);
    const { vertices, indices } = buildLand(terrain, heights, weakDevice ? 2 : 1);
    const landMesh = createMesh(gl, land.program, vertices, 3, indices);
    const skyMesh = createMesh(gl, sky.program, new Float32Array([-1, -1, 3, -1, -1, 3]), 2);

    pictures.forEach((picture, unit) => createTexture(gl, picture, unit));
    gl.useProgram(land.program);
    [terrain.box, terrain.valley, terrain.pokhara].forEach((box, i) => {
      gl.uniform1i(land.uniform(`slopes${i}`), i);
      gl.uniform4fv(land.uniform(`box${i}`), box);
    });
    return new TerrainScene(gl, land, sky, landMesh, skyMesh, indices.length);
  }

  /** `sharpness` is device pixels for each CSS pixel. */
  resize(width: number, height: number, sharpness: number) {
    const { canvas } = this.gl;
    const w = Math.max(1, Math.round(width * sharpness));
    const h = Math.max(1, Math.round(height * sharpness));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    this.gl.viewport(0, 0, w, h);
  }

  draw(view: View, hour: number, seconds: number, fog: number) {
    const { gl, land, sky } = this;
    const light = lightAt(hour);
    const angle = ((hour - 6) / 12) * Math.PI;
    const sunDirection = normalize([
      Math.cos(angle),
      Math.max(0.1, Math.sin(angle) * 0.85),
      0.38 + 0.2 * Math.sin(angle),
    ]);

    gl.disable(gl.DEPTH_TEST);
    gl.useProgram(sky.program);
    gl.uniform3fv(sky.uniform("horizon"), light.horizon);
    gl.uniform3fv(sky.uniform("zenith"), light.zenith);
    gl.uniform3fv(sky.uniform("sunColor"), light.sun);
    gl.uniform3fv(sky.uniform("sunDirection"), sunDirection);
    gl.uniform3fv(sky.uniform("right"), view.right);
    gl.uniform3fv(sky.uniform("up"), view.up);
    gl.uniform3fv(sky.uniform("forward"), view.forward);
    gl.uniform2fv(sky.uniform("lens"), view.lens);
    gl.uniform1f(sky.uniform("night"), light.night);
    gl.bindVertexArray(this.skyMesh);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.enable(gl.DEPTH_TEST);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(land.program);
    gl.uniformMatrix4fv(land.uniform("viewProjection"), false, view.matrix);
    gl.uniform3fv(land.uniform("eye"), view.eye);
    gl.uniform3fv(land.uniform("sunDirection"), sunDirection);
    gl.uniform3fv(land.uniform("sunColor"), light.sun);
    gl.uniform3fv(land.uniform("ambient"), light.ambient);
    gl.uniform3fv(land.uniform("horizon"), light.horizon);
    gl.uniform1f(land.uniform("time"), seconds);
    gl.uniform1f(land.uniform("night"), light.night);
    gl.uniform1f(land.uniform("fog"), fog);
    gl.bindVertexArray(this.landMesh);
    gl.drawElements(gl.TRIANGLES, this.indexCount, gl.UNSIGNED_INT, 0);

    return light;
  }

  /** Frees the graphics memory. */
  dispose() {
    this.gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
}
