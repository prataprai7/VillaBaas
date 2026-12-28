type Color = [number, number, number];

interface Light {
  sun: Color;
  ambient: Color;
  horizon: Color;
  zenith: Color;
  night: number;
}

/** The light over the map at some hours of the day. Between them it is mixed. */
const DAY: [hour: number, light: Light][] = [
  [5, { sun: [0.02, 0.03, 0.06], ambient: [0.16, 0.2, 0.34], horizon: [0.24, 0.27, 0.42], zenith: [0.05, 0.08, 0.18], night: 1 }],
  [6.1, { sun: [1.05, 0.52, 0.32], ambient: [0.46, 0.47, 0.6], horizon: [0.8, 0.6, 0.55], zenith: [0.27, 0.36, 0.55], night: 0.35 }],
  [7, { sun: [1.15, 0.74, 0.46], ambient: [0.5, 0.53, 0.62], horizon: [0.93, 0.83, 0.74], zenith: [0.44, 0.6, 0.76], night: 0 }],
  [9, { sun: [1.1, 0.98, 0.82], ambient: [0.56, 0.62, 0.7], horizon: [0.86, 0.89, 0.88], zenith: [0.38, 0.59, 0.8], night: 0 }],
  [14, { sun: [1.12, 1.04, 0.9], ambient: [0.56, 0.62, 0.7], horizon: [0.84, 0.89, 0.9], zenith: [0.33, 0.56, 0.8], night: 0 }],
  [16.6, { sun: [1.2, 0.72, 0.4], ambient: [0.5, 0.5, 0.58], horizon: [0.95, 0.78, 0.62], zenith: [0.4, 0.52, 0.7], night: 0 }],
  [17.7, { sun: [0.95, 0.36, 0.2], ambient: [0.32, 0.31, 0.46], horizon: [0.78, 0.47, 0.42], zenith: [0.2, 0.24, 0.44], night: 0.5 }],
  [18.8, { sun: [0.12, 0.13, 0.22], ambient: [0.26, 0.31, 0.5], horizon: [0.24, 0.27, 0.43], zenith: [0.04, 0.06, 0.15], night: 1 }],
  [20, { sun: [0.1, 0.13, 0.24], ambient: [0.24, 0.3, 0.5], horizon: [0.17, 0.21, 0.36], zenith: [0.03, 0.05, 0.13], night: 1 }],
];

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const mixColor = (a: Color, b: Color, t: number): Color => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

export function lightAt(hour: number): Light {
  let i = 0;
  while (i < DAY.length - 2 && hour > DAY[i + 1][0]) i++;
  const [fromHour, a] = DAY[i];
  const [toHour, b] = DAY[i + 1];
  const t = Math.min(1, Math.max(0, (hour - fromHour) / (toHour - fromHour)));
  return {
    sun: mixColor(a.sun, b.sun, t),
    ambient: mixColor(a.ambient, b.ambient, t),
    horizon: mixColor(a.horizon, b.horizon, t),
    zenith: mixColor(a.zenith, b.zenith, t),
    night: mix(a.night, b.night, t),
  };
}
