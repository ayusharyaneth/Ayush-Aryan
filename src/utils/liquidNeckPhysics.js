/**
 * Liquid Glass "Opening on a neck" upward physics & continuous SVG contour builder.
 * Adapted from bilalgursen/liquid-glass (GOOEY + GlassPopup upward direction `dir = -1`)
 * for WebGL-free hardware-composited SVG <clipPath> + CSS backdrop-filter glass.
 */

export const NECK_GOOEY = {
  openSpeed: 11,
  openDamping: 1,
  closeSpeed: 26,
  detachAt: 0.1,
  attachOmega: 28,
  snapSpeed: 5.6,
  letGoOmega: 16,
  neckPull: 11,
  triggerSag: 5.5,
  recoilOmega: 11,
  recoilDamping: 0.72,
  kick: 1.4,
  itemsAt: 0.68,
  itemsGap: 0.055,
  itemsFade: 0.2,
  listOutDuration: 0.07
};

export const clamp = (v, min = 0, max = 1) => (v < min ? min : v > max ? max : v);
export const lerp = (a, b, t) => a + (b - a) * t;

export function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / Math.max(edge1 - edge0, 1e-6), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Analytic damped spring solver matching liquid-glass engine.ts stepSpring.
 * Mutates `spring.x` and `spring.v` and returns true while still moving.
 */
export function stepSpring(spring, target, { omega, zeta }, dt) {
  const d = spring.x - target;
  if (zeta > 0.9995) {
    const b = spring.v + omega * d;
    const e = Math.exp(-omega * dt);
    spring.x = target + (d + b * dt) * e;
    spring.v = (spring.v - omega * b * dt) * e;
  } else {
    const wd = omega * Math.sqrt(1 - zeta * zeta);
    const b = (spring.v + zeta * omega * d) / wd;
    const e = Math.exp(-omega * dt);
    const cos = Math.cos(wd * dt);
    const sin = Math.sin(wd * dt);
    spring.x = target + (d * cos + b * sin) * e;
    spring.v = (-zeta * omega * (d * cos + b * sin) + (-d * wd * sin + b * wd * cos)) * e;
  }
  if (Math.abs(spring.x - target) < 0.0005 && Math.abs(spring.v) < 0.001) {
    spring.x = target;
    spring.v = 0;
    return false;
  }
  return true;
}

export function roundedRectSubpath(x, y, w, h, r) {
  const rr = Math.min(Math.max(r, 0), w / 2, h / 2);
  const f = (n) => n.toFixed(2);
  return [
    `M ${f(x + rr)} ${f(y)}`,
    `L ${f(x + w - rr)} ${f(y)}`,
    `A ${f(rr)} ${f(rr)} 0 0 1 ${f(x + w)} ${f(y + rr)}`,
    `L ${f(x + w)} ${f(y + h - rr)}`,
    `A ${f(rr)} ${f(rr)} 0 0 1 ${f(x + w - rr)} ${f(y + h)}`,
    `L ${f(x + rr)} ${f(y + h)}`,
    `A ${f(rr)} ${f(rr)} 0 0 1 ${f(x)} ${f(y + h - rr)}`,
    `L ${f(x)} ${f(y + rr)}`,
    `A ${f(rr)} ${f(rr)} 0 0 1 ${f(x + rr)} ${f(y)}`,
    'Z'
  ].join(' ');
}

/**
 * Compute unified upward SVG contour (triggered capsule + stretched concave neck + menu panel)
 * along with per-frame menu list CSS clip/offset coordinates.
 */
export function buildUpwardNeckGeometry({
  pillWidth,
  pillHeight,
  pillRadius = 16,
  menuWidth,
  menuHeight,
  menuRadius = 18,
  gap = 12,
  pad = 18,
  openX = 0,
  bridgeX = 0,
  recoilX = 0
}) {
  const f = (n) => n.toFixed(2);
  const y = clamp(openX, -0.02, 1.06);
  const t = clamp(y, 0, 1);
  const b = clamp(bridgeX, 0, 1.05);

  const boxWidth = Math.max(pillWidth, menuWidth) + pad * 2;
  const boxHeight = menuHeight + gap + pillHeight + pad * 2;

  const aLeft = pad;
  const aBot = boxHeight - pad;
  const aTop = aBot - pillHeight;
  const aCx = aLeft + pillWidth / 2;

  const cLeft = pad;
  const cBot = aTop - gap;
  const cTop = cBot - menuHeight;
  const cCx = cLeft + menuWidth / 2;

  // Trigger pill capsule sags slightly upward while tethered by liquid surface tension
  const hold = b * smoothstep(0, 0.6, t);
  const tCx = aCx;
  const tCy = aTop + pillHeight / 2 - NECK_GOOEY.triggerSag * hold + 1.8 * recoilX;
  const tHx = Math.max(pillWidth / 2 - 1.5 * hold + 1.2 * recoilX, 12);
  const tHy = Math.max(pillHeight / 2 + 1.1 * hold - 1.0 * recoilX, 12);
  const tR = Math.min(pillRadius, tHx, tHy);
  const tL = tCx - tHx;
  const tRx = tCx + tHx;
  const tTop = tCy - tHy;
  const tBot = tCy + tHy;

  // Emerging menu panel swells upward (`dir = -1`) from trigger top
  const jolt = -4.5 * recoilX * smoothstep(0, 0.35, t);
  const nearY = lerp(aTop + 6, cBot + NECK_GOOEY.neckPull * b, smoothstep(0, 0.34, t)) + jolt;
  const farY = lerp(aTop + 1, cTop, y) + jolt * 0.45;
  const mCx = lerp(tCx, cCx, smoothstep(0, 0.72, t));
  const mW = lerp(Math.min(pillWidth * 0.72, menuWidth), menuWidth, smoothstep(0, 0.85, t)) * (1 - 0.014 * recoilX);
  const mHx = Math.max(mW / 2, 12);
  const mHy = Math.max((nearY - farY) / 2, 1);
  const mTop = farY;
  const mBot = Math.max(nearY, mTop + 2);
  const mL = mCx - mHx;
  const mRx = mCx + mHx;
  const mR = Math.min(lerp(menuRadius, menuRadius * 1.45, b), mHx, mHy);

  const gapDist = tTop - mBot;
  const maxNeckHalf = Math.max(4, Math.min(tHx - tR, mHx - mR, tHx * 0.56));
  const isBridged = t > 0.005 && ((gapDist <= 0 && mBot >= tTop) || (gapDist <= gap + 2 && b > 0.14));

  let path = '';
  let joined = false;

  if (!isBridged || t <= 0.005) {
    joined = false;
    const menuSub = t > 0.01 ? `${roundedRectSubpath(mL, mTop, mRx - mL, mBot - mTop, mR)} ` : '';
    path = `${menuSub}${roundedRectSubpath(tL, tTop, tRx - tL, tBot - tTop, tR)}`.trim();
  } else if (gapDist <= 0.25) {
    // Cohesive dome emerging out of top edge of trigger pill before neck gap opens
    joined = true;
    const flare = clamp(Math.min(12, Math.max(2, tTop - mTop) * 0.45), 3, 12);
    const lMenuY = Math.min(mBot - Math.min(mR, 6), tTop - 1);
    const rMenuY = Math.min(mBot - Math.min(mR, 6), tTop - 1);
    const lEndX = mL <= tL + tR + 2 ? tL : clamp(mL - flare, tL + tR, tCx - 4);
    const lEndY = mL <= tL + tR + 2 ? tTop + tR : tTop;
    const rEndX = mRx >= tRx - tR - 2 ? tRx : clamp(mRx + flare, tCx + 4, tRx - tR);
    const rEndY = mRx >= tRx - tR - 2 ? tTop + tR : tTop;

    const topRightTrigger =
      mRx >= tRx - tR - 2
        ? []
        : [`L ${f(tRx - tR)} ${f(tTop)}`, `A ${f(tR)} ${f(tR)} 0 0 1 ${f(tRx)} ${f(tTop + tR)}`];
    const topLeftTrigger =
      mL <= tL + tR + 2
        ? []
        : [`A ${f(tR)} ${f(tR)} 0 0 1 ${f(tL + tR)} ${f(tTop)}`, `L ${f(lEndX)} ${f(lEndY)}`];

    path = [
      `M ${f(mL + mR)} ${f(mTop)}`,
      `L ${f(mRx - mR)} ${f(mTop)}`,
      `A ${f(mR)} ${f(mR)} 0 0 1 ${f(mRx)} ${f(mTop + mR)}`,
      `L ${f(mRx)} ${f(rMenuY)}`,
      `C ${f(mRx)} ${f(lerp(rMenuY, rEndY, 0.7))}, ${f(lerp(mRx, rEndX, 0.55))} ${f(rEndY)}, ${f(rEndX)} ${f(rEndY)}`,
      ...topRightTrigger,
      `L ${f(tRx)} ${f(tBot - tR)}`,
      `A ${f(tR)} ${f(tR)} 0 0 1 ${f(tRx - tR)} ${f(tBot)}`,
      `L ${f(tL + tR)} ${f(tBot)}`,
      `A ${f(tR)} ${f(tR)} 0 0 1 ${f(tL)} ${f(tBot - tR)}`,
      `L ${f(tL)} ${f(tTop + tR)}`,
      ...topLeftTrigger,
      `C ${f(lerp(lEndX, mL, 0.45))} ${f(lEndY)}, ${f(mL)} ${f(lerp(lEndY, lMenuY, 0.3))}, ${f(mL)} ${f(lMenuY)}`,
      `L ${f(mL)} ${f(mTop + mR)}`,
      `A ${f(mR)} ${f(mR)} 0 0 1 ${f(mL + mR)} ${f(mTop)}`,
      'Z'
    ].join(' ');
  } else {
    // Stretched hourglass concave liquid neck bridging menu above and trigger below
    joined = true;
    const neckCx = lerp(tCx, mCx, 0.35);
    const stretchThin = smoothstep(0, gap + 2, gapDist);
    const neckHalf = lerp(Math.max(3, pillWidth * 0.045), Math.max(8, maxNeckHalf * 0.85), b) * (1 - 0.32 * stretchThin);
    const flare = clamp(Math.min(maxNeckHalf - neckHalf, 10 + 10 * b), 2, 22);
    const waistY = (mBot + tTop) / 2;

    const mNeckL = clamp(neckCx - neckHalf - flare, mL + mR, mCx - 2);
    const mNeckR = clamp(neckCx + neckHalf + flare, mCx + 2, mRx - mR);
    const tNeckL = clamp(neckCx - neckHalf - flare, tL + tR, tCx - 2);
    const tNeckR = clamp(neckCx + neckHalf + flare, tCx + 2, tRx - tR);

    const wL = neckCx - neckHalf;
    const wR = neckCx + neckHalf;

    path = [
      `M ${f(mL + mR)} ${f(mTop)}`,
      `L ${f(mRx - mR)} ${f(mTop)}`,
      `A ${f(mR)} ${f(mR)} 0 0 1 ${f(mRx)} ${f(mTop + mR)}`,
      `L ${f(mRx)} ${f(mBot - mR)}`,
      `A ${f(mR)} ${f(mR)} 0 0 1 ${f(mRx - mR)} ${f(mBot)}`,
      `L ${f(mNeckR)} ${f(mBot)}`,
      `C ${f(lerp(mNeckR, wR, 0.55))} ${f(mBot)}, ${f(wR)} ${f(lerp(mBot, waistY, 0.45))}, ${f(wR)} ${f(waistY)}`,
      `C ${f(wR)} ${f(lerp(waistY, tTop, 0.55))}, ${f(lerp(wR, tNeckR, 0.45))} ${f(tTop)}, ${f(tNeckR)} ${f(tTop)}`,
      `L ${f(tRx - tR)} ${f(tTop)}`,
      `A ${f(tR)} ${f(tR)} 0 0 1 ${f(tRx)} ${f(tTop + tR)}`,
      `L ${f(tRx)} ${f(tBot - tR)}`,
      `A ${f(tR)} ${f(tR)} 0 0 1 ${f(tRx - tR)} ${f(tBot)}`,
      `L ${f(tL + tR)} ${f(tBot)}`,
      `A ${f(tR)} ${f(tR)} 0 0 1 ${f(tL)} ${f(tBot - tR)}`,
      `L ${f(tL)} ${f(tTop + tR)}`,
      `A ${f(tR)} ${f(tR)} 0 0 1 ${f(tL + tR)} ${f(tTop)}`,
      `L ${f(tNeckL)} ${f(tTop)}`,
      `C ${f(lerp(tNeckL, wL, 0.55))} ${f(tTop)}, ${f(wL)} ${f(lerp(tTop, waistY, 0.45))}, ${f(wL)} ${f(waistY)}`,
      `C ${f(wL)} ${f(lerp(waistY, mBot, 0.55))}, ${f(lerp(wL, mNeckL, 0.45))} ${f(mBot)}, ${f(mNeckL)} ${f(mBot)}`,
      `L ${f(mL + mR)} ${f(mBot)}`,
      `A ${f(mR)} ${f(mR)} 0 0 1 ${f(mL)} ${f(mBot - mR)}`,
      `L ${f(mL)} ${f(mTop + mR)}`,
      `A ${f(mR)} ${f(mR)} 0 0 1 ${f(mL + mR)} ${f(mTop)}`,
      'Z'
    ].join(' ');
  }

  return {
    boxWidth,
    boxHeight,
    path,
    joined,
    trigger: { left: tL, top: tTop, width: tRx - tL, height: tBot - tTop, offsetY: tCy - (aTop + pillHeight / 2) },
    menu: { left: mL, top: mTop, width: mRx - mL, height: mBot - mTop, radius: mR, restLeft: cLeft, restTop: cTop }
  };
}
