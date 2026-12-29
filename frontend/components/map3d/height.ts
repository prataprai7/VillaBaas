/** Land is drawn about 2.2 times taller than it is, so the hills show. */
export const HEIGHT_SCALE = 0.024;

/** Metres above the sea in the units of the map. */
export const heightOf = (metres: number) => (metres / 1000) * HEIGHT_SCALE;
