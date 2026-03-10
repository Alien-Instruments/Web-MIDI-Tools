export const $ = (id) => document.getElementById(id);

export function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v));
}

// axis in [-1, 1] -> value in [0, 127]
export function axisToCC(axis, deadzone, curve = 1.0) {
  const s = Math.sign(axis);
  let x = Math.abs(axis);

  if (x < deadzone) x = 0;
  else x = (x - deadzone) / (1 - deadzone);

  x = Math.pow(x, curve);

  const norm = s * x; // [-1,1]
  const v01 = (norm + 1) / 2; // [0,1]
  return Math.round(clamp(v01 * 127, 0, 127));
}

// analog button value in [0,1] -> CC [0,127]
export function buttonValueToCC(v01, curve = 1.0, invert = false) {
  let x = clamp(Number(v01) || 0, 0, 1);
  x = Math.pow(x, Math.max(1, Number(curve) || 1));
  if (invert) x = 1 - x;
  return Math.round(clamp(x * 127, 0, 127));
}
