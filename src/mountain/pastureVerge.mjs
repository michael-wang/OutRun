/**
 * Offline material-mask sampling for the R01 art variant.
 * s = metres along the route, t = signed metres from the existing visual
 * asphalt edge, positive outwards on either side. width = measured m from
 * that edge to the end of the editable verge (guard, cut, field, etc.).
 * drain = authored 0..1 coverage of an actual runoff hollow at this station.
 * The result mixes material appearances only. null preserves the host surface.
 */
function smooth(a, b, x) {
  const u = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return u * u * (3 - 2 * u);
}

function sampleBand(x, spacing, seed) {
  const cell = Math.floor(x / spacing);
  function value(i) {
    let h = Math.imul(i ^ seed, 0x45d9f3b);
    h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  }
  const f = smooth(0, 1, x / spacing - cell);
  return value(cell) * (1 - f) + value(cell + 1) * f;
}

export function samplePastureVerge({s, t, width, drain = 0, side}) {
  if (![s, t, width, drain].every(Number.isFinite) || width < 0 ||
      drain < 0 || drain > 1 || (side !== 'right' && side !== 'left')) {
    throw new TypeError('Expected metric station, signed edge distance, nonnegative verge width, drainage 0..1 and side');
  }
  if (width === 0 || t >= width || t < -0.34) return null;

  const seed = side === 'right' ? 173 : 359;
  const erosion = 0.72 * sampleBand(s, 22, seed) + 0.28 * sampleBand(s, 4.2, seed + 7);
  const lip = Math.min(width * 0.19, 0.05 + 0.21 * (1 - erosion));
  const gravelEnd = Math.min(width * 0.64, lip + 0.18 + 0.65 * erosion);
  const outside = smooth(-Math.min(0.18, width * 0.1), lip, t);
  const exposed = 1 - smooth(lip, gravelEnd, t);
  const gravel = outside * exposed;
  const outer = outside - gravel;
  const drainMid = Math.min(width * 0.78, gravelEnd + 0.26);
  const drainHalf = Math.min(width * 0.14, 0.24);
  const ditch = drain * smooth(0.36, 0.95, width) *
    (1 - smooth(0, drainHalf, Math.abs(t - drainMid)));
  const groundMix = outer * (1 - ditch);
  return {
    // Mix these four weights in linear space. "ground" is the actual hillside
    // soil / grass at this point, so the outer edge rejoins the host at width.
    asphalt: 1 - outside,
    gravel,
    drainBed: outer * ditch,
    ground: groundMix,
    // Secondary (non-normalised) mask for a little worn colour in the asphalt.
    wear: (1 - outside) * smooth(-0.34, 0, t) * (0.21 + 0.64 * erosion),
  };
}
