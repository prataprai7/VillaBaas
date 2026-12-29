import { HEIGHT_SCALE } from "./height";

const NOISE = `
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float layers(vec2 p) {
  float size = .5, sum = 0.;
  for (int i = 0; i < 4; i++) { sum += size * noise(p); p = p * 2.03 + 7.1; size *= .5; }
  return sum;
}`;

export const LAND_VERTEX = `
in vec3 position;
uniform mat4 viewProjection;
out vec3 world;
void main() { world = position; gl_Position = viewProjection * vec4(position, 1); }`;

/** Colours the land by height and slope. The three pictures hold the slopes: all of Nepal, the Kathmandu valley, Pokhara. */
export const LAND_FRAGMENT = `
in vec3 world;
out vec4 color;
uniform sampler2D slopes0, slopes1, slopes2;
uniform vec4 box0, box1, box2;
uniform vec3 eye, sunDirection, sunColor, ambient, horizon;
uniform float time, night, fog;
${NOISE}
vec2 slope(vec3 c) { vec2 s = clamp(c.xy * 2. - 1., -.97, .97); return .5 * log((1. + s) / (1. - s)) / 1.1; }
vec2 inBox(vec4 b) { return (world.xz - b.xy) / (b.zw - b.xy); }
float inside(vec4 b) { vec2 e = min(world.xz - b.xy, b.zw - world.xz); return smoothstep(0., .05, min(e.x, e.y)); }
void main() {
  vec2 g = slope(texture(slopes0, inBox(box0)).rgb);
  float valley = inside(box1), pokhara = inside(box2);
  if (valley > 0.) g = mix(g, slope(texture(slopes1, inBox(box1)).rgb), valley);
  if (pokhara > 0.) g = mix(g, slope(texture(slopes2, inBox(box2)).rgb), pokhara);

  float km = world.y / ${HEIGHT_SCALE};
  vec3 normal = normalize(vec3(-g.x * 1.7, 1., -g.y * 1.7));
  float steep = length(g);
  float fine = layers(world.xz * 70.), coarse = layers(world.xz * 16.), grain = noise(world.xz * 900.);

  vec3 c = mix(vec3(.60, .63, .42), vec3(.46, .53, .33), smoothstep(.1, 1., km + coarse * .5)); // fields
  float forest = smoothstep(.10, .30, steep + (fine - .5) * .45 + (coarse - .5) * .25) * smoothstep(4.1, 2.9, km);
  c = mix(c, mix(vec3(.17, .26, .17), vec3(.27, .36, .22), grain), forest * .92);
  float floorOfValley = (1. - smoothstep(.0, .12, steep + (fine - .5) * .08)) * smoothstep(.9, 1.2, km) * smoothstep(1.7, 1.4, km);
  c = mix(c, vec3(.71, .67, .57), floorOfValley * .7);
  c = mix(c, vec3(.52, .47, .39), smoothstep(3.1, 4.4, km + (fine - .5) * 1.1)); // rock
  float snow = smoothstep(4.5, 5.5, km + (fine - .5) * 1.5 - steep * .55 - g.y * .25);
  c = mix(c, vec3(.97, .97, .99), snow);

  vec3 lit = c * (ambient * (.55 + .45 * normal.y) + sunColor * max(dot(normal, sunDirection), 0.) * 1.25);

  // Houses light up in the Kathmandu valley at night
  float city = (1. - smoothstep(.02, .10, steep)) * smoothstep(1.2, 1.25, km) * smoothstep(1.5, 1.4, km) * valley;
  vec2 cell = world.xz * 620.;
  float window = step(.86, hash(floor(cell))) * smoothstep(.42, .1, length(fract(cell) - .5));
  lit += vec3(1., .68, .34) * city * window * night * .9;

  float distanceToEye = distance(world, eye);
  float haze = 1. - exp(-pow(distanceToEye * fog, 1.6));
  float mist = smoothstep(1.5, .5, km + (layers(world.xz * 7. + time * .02) - .5) * 1.1) * .5 * (1. - night * .4);
  haze = clamp(max(haze, mist * smoothstep(.15, 1.2, distanceToEye)), 0., 1.) * mix(1., .62, snow);
  color = vec4(mix(lit, horizon, haze), 1.);
}`;

export const SKY_VERTEX = `
in vec2 position;
out vec2 screen;
void main() { screen = position; gl_Position = vec4(position, .9999, 1); }`;

export const SKY_FRAGMENT = `
in vec2 screen;
out vec4 color;
uniform vec3 horizon, zenith, sunColor, sunDirection, right, up, forward;
uniform vec2 lens;
uniform float night;
${NOISE}
void main() {
  vec3 ray = normalize(forward + right * screen.x * lens.x + up * screen.y * lens.y);
  float height = clamp(ray.y, 0., 1.);
  vec3 c = mix(horizon, zenith, pow(smoothstep(0., .5, height), .7));
  float glow = max(dot(ray, sunDirection), 0.);
  c += sunColor * (pow(glow, 8.) * .22 + pow(glow, 220.) * .6);
  vec2 cell = ray.xz / (ray.y + .35) * 90.;
  float star = step(.985, hash(floor(cell))) * smoothstep(.45, .0, length(fract(cell) - .5));
  color = vec4(c + star * night * smoothstep(.02, .2, height) * .8, 1);
}`;
