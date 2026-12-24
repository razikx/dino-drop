import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  DANGER_LINE_Y,
  DROP_SPAWN_Y,
  FRAME_THICKNESS,
  PLAYFIELD_HEIGHT,
  PLAYFIELD_OFFSET_X,
  PLAYFIELD_OFFSET_Y,
  PLAYFIELD_WIDTH,
  PTERODACTYL_Y,
  getBiomeConfig,
  getPieceRadius,
  getTierConfig,
  type DinoFaceState,
  type RenderState,
  type SpecialKind,
} from './config';

export interface DrawDinoOptions {
  face?: DinoFaceState;
  silhouette?: boolean;
  timeMs?: number;
  scaleX?: number;
  scaleY?: number;
  angle?: number;
  special?: SpecialKind;
  reducedMotion?: boolean;
}

// Safari 13+ safe rounded rect path using quadratic curves
function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function drawStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  spikes: number,
  outerR: number,
  innerR: number,
): void {
  let rot = -Math.PI / 2;
  const step = Math.PI / spikes;
  ctx.beginPath();
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const x = cx + Math.cos(rot) * r;
    const y = cy + Math.sin(rot) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
    rot += step;
  }
  ctx.closePath();
}

const RAINBOW_WEDGES = ['#FDA4AF', '#FDBA74', '#FDE047', '#86EFAC', '#93C5FD', '#D8B4FE'] as const;

function drawRainbowWildcardEgg(
  ctx: CanvasRenderingContext2D,
  r: number,
  timeMs: number,
  reducedMotion: boolean,
): void {
  const lw = Math.max(2, r * 0.085);
  const rot = reducedMotion ? 0 : (timeMs * 0.0009) % (Math.PI * 2);

  // Soft iridescent outer ring
  ctx.beginPath();
  ctx.arc(0, 0, r + 2.5, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(192, 132, 252, 0.55)';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Clipped rotating 6-wedge pastel rainbow shell (Safari 13+ arc slices)
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r - lw * 0.4, 0, Math.PI * 2);
  ctx.clip();

  const wedgeAngle = (Math.PI * 2) / RAINBOW_WEDGES.length;
  for (let i = 0; i < RAINBOW_WEDGES.length; i++) {
    const a0 = rot + i * wedgeAngle;
    const a1 = a0 + wedgeAngle + 0.02;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, r + 2, a0, a1);
    ctx.closePath();
    ctx.fillStyle = RAINBOW_WEDGES[i];
    ctx.fill();
  }

  // Crisp top-left specular crescent
  ctx.beginPath();
  ctx.ellipse(-r * 0.32, -r * 0.38, r * 0.34, r * 0.16, -0.5, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.fill();
  ctx.restore();

  // Inner white rim + outer violet contour
  ctx.beginPath();
  ctx.arc(0, 0, r - lw * 0.9, 0, Math.PI * 2);
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, r - lw * 0.35, 0, Math.PI * 2);
  ctx.strokeStyle = '#7C3AED';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Center star emblem
  drawStar(ctx, 0, 0, 5, r * 0.48, r * 0.22);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#581C87';
  ctx.lineWidth = Math.max(1.5, r * 0.075);
  ctx.stroke();

  // 3 tiny 4-point white sparkles orbiting outside the rim
  for (let i = 0; i < 3; i++) {
    const a = rot * 1.3 + (i * Math.PI * 2) / 3 - 0.6;
    const sx = Math.cos(a) * (r + 4.5);
    const sy = Math.sin(a) * (r + 4.5);
    drawStar(ctx, sx, sy, 4, Math.max(3, r * 0.17), Math.max(1.2, r * 0.06));
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
  }
}

function drawGoldenBadge(ctx: CanvasRenderingContext2D, r: number): void {
  const pillW = Math.max(20, r * 0.85);
  const pillH = Math.max(14, r * 0.56);
  const bx = r * 0.58 - pillW * 0.5;
  const by = -r * 0.72 - pillH * 0.5;

  drawRoundedRectPath(ctx, bx, by, pillW, pillH, pillH * 0.5);
  ctx.fillStyle = '#FACC15';
  ctx.fill();
  ctx.strokeStyle = '#FFFBEB';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#78350F';
  ctx.font = `800 ${Math.max(9, Math.round(pillH * 0.72))}px ui-rounded, "SF Pro Rounded", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('2×', bx + pillW / 2, by + pillH / 2 + 0.5);
}

// Shared chibi dino renderer used by Canvas playfield, HUD Next Nest, Evolution Ring & Sticker Book
export function drawDinoIcon(
  ctx: CanvasRenderingContext2D,
  tier: number,
  cx: number,
  cy: number,
  r: number,
  opts: DrawDinoOptions = {},
): void {
  const face: DinoFaceState = opts.face ?? 'idle';
  const silhouette = opts.silhouette ?? false;
  const timeMs = opts.timeMs ?? 0;
  const scaleX = opts.scaleX ?? 1;
  const scaleY = opts.scaleY ?? 1;
  const angle = opts.angle ?? 0;
  const special: SpecialKind = opts.special ?? 'none';
  const reducedMotion = opts.reducedMotion ?? false;

  if (special === 'rainbow' && !silhouette) {
    ctx.save();
    ctx.translate(cx, cy);
    if (scaleX !== 1 || scaleY !== 1) ctx.scale(scaleX, scaleY);
    drawRainbowWildcardEgg(ctx, r, timeMs, reducedMotion);
    ctx.restore();
    return;
  }

  const cfg = getTierConfig(tier);
  const lw = Math.max(2, r * 0.065);

  ctx.save();
  ctx.translate(cx, cy);
  if (angle !== 0) ctx.rotate(angle);
  if (scaleX !== 1 || scaleY !== 1) ctx.scale(scaleX, scaleY);

  if (silhouette) {
    ctx.fillStyle = 'rgba(63, 98, 18, 0.24)';
    ctx.strokeStyle = 'rgba(63, 98, 18, 0.34)';
    ctx.lineWidth = Math.max(1.5, lw * 0.8);
    drawTierOuterFeatures(ctx, tier, r, true);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.94, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (special === 'golden') {
    const pulse = reducedMotion ? 1 : 1 + Math.sin(timeMs * 0.008) * 0.06;
    ctx.beginPath();
    ctx.arc(0, 0, (r + 4) * pulse, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(254, 240, 138, 0.45)';
    ctx.fill();
  }

  drawTierOuterFeatures(ctx, tier, r, false);

  ctx.beginPath();
  ctx.arc(0, 0, r - lw * 0.4, 0, Math.PI * 2);
  ctx.fillStyle = cfg.primaryColor;
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r - lw * 0.5, 0, Math.PI * 2);
  ctx.clip();

  ctx.beginPath();
  ctx.ellipse(0, r * 0.58, r * 0.72, r * 0.46, 0, 0, Math.PI * 2);
  ctx.fillStyle = cfg.bellyColor;
  ctx.globalAlpha = 0.78;
  ctx.fill();
  ctx.globalAlpha = 1;

  drawTierInteriorFeatures(ctx, tier, r, lw);

  if (special === 'golden') {
    ctx.fillStyle = 'rgba(250, 204, 21, 0.32)';
    ctx.fillRect(-r, -r, r * 2, r * 2);

    // Animated diagonal specular shimmer band every 1.8s
    const sweepT = reducedMotion ? 0.35 : (timeMs % 1800) / 1800;
    const bandX = -r * 1.8 + sweepT * r * 3.6;
    ctx.save();
    ctx.rotate(-0.45);
    ctx.fillStyle = 'rgba(254, 249, 195, 0.58)';
    ctx.fillRect(bandX, -r * 1.4, r * 0.42, r * 2.8);
    ctx.restore();
  }

  ctx.beginPath();
  ctx.ellipse(-r * 0.34, -r * 0.42, r * 0.32, r * 0.16, -0.45, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
  ctx.fill();
  ctx.restore();

  ctx.beginPath();
  ctx.arc(0, 0, r - lw * 0.4, 0, Math.PI * 2);
  ctx.strokeStyle = special === 'golden' ? '#FACC15' : cfg.outlineColor;
  ctx.lineWidth = special === 'golden' ? Math.max(3, lw * 1.2) : lw;
  ctx.stroke();

  drawTierFrontFeatures(ctx, tier, r, lw);

  // Expressive face (for all tiers; egg gets tiny cute eyes too so every orb feels alive)
  drawDinoFace(ctx, tier, r, face, timeMs);

  ctx.restore();

  // Draw upright 2x badge at top-right edge for Golden Eggs
  if (special === 'golden') {
    ctx.save();
    ctx.translate(cx, cy);
    if (scaleX !== 1 || scaleY !== 1) ctx.scale(scaleX, scaleY);
    drawGoldenBadge(ctx, r);
    ctx.restore();
  }
}

function drawTierOuterFeatures(
  ctx: CanvasRenderingContext2D,
  tier: number,
  r: number,
  silhouette: boolean,
): void {
  const cfg = getTierConfig(tier);
  const stroke = silhouette ? 'rgba(63, 98, 18, 0.34)' : cfg.outlineColor;
  const fill = silhouette ? 'rgba(63, 98, 18, 0.24)' : cfg.accentColor;
  ctx.lineWidth = Math.max(1.8, r * 0.055);
  ctx.strokeStyle = stroke;
  ctx.fillStyle = fill;

  if (tier === 2) {
    // Baby Compy head tuft
    ctx.beginPath();
    ctx.moveTo(-r * 0.14, -r * 0.88);
    ctx.quadraticCurveTo(0, -r * 1.18, r * 0.16, -r * 0.88);
    ctx.closePath();
    ctx.fillStyle = silhouette ? fill : cfg.primaryColor;
    ctx.fill();
    ctx.stroke();
  } else if (tier === 3) {
    // Baby Pterodactyl tucked wings + mini crest
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(sx * r * 0.88, r * 0.05, r * 0.2, r * 0.38, sx * 0.22, 0, Math.PI * 2);
      ctx.fillStyle = silhouette ? fill : cfg.primaryColor;
      ctx.fill();
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(-r * 0.18, -r * 0.85);
    ctx.lineTo(0, -r * 1.14);
    ctx.lineTo(r * 0.18, -r * 0.85);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (tier === 4) {
    // Velociraptor cheeky feather tuft
    ctx.beginPath();
    ctx.moveTo(-r * 0.18, -r * 0.88);
    ctx.lineTo(-r * 0.06, -r * 1.12);
    ctx.lineTo(r * 0.05, -r * 0.96);
    ctx.lineTo(r * 0.18, -r * 1.1);
    ctx.lineTo(r * 0.22, -r * 0.86);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (tier === 5) {
    // Dilophosaurus scalloped neon-lime ear frills
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(sx * r * 0.84, -r * 0.04, r * 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (tier === 6) {
    // Ankylosaurus 5 rounded armor studs along top arc
    ctx.fillStyle = silhouette ? fill : (cfg.secondaryAccent ?? '#FEF3C7');
    for (let i = -2; i <= 2; i++) {
      const a = -Math.PI / 2 + i * 0.34;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * r * 0.92, Math.sin(a) * r * 0.92, r * 0.14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (tier === 7) {
    // Stegosaurus 5 pink diamond back plates
    for (let i = -2; i <= 2; i++) {
      const a = -Math.PI / 2 + i * 0.38;
      ctx.save();
      ctx.translate(Math.cos(a) * r * 0.94, Math.sin(a) * r * 0.94);
      ctx.rotate(a + Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.17);
      ctx.lineTo(r * 0.13, 0);
      ctx.lineTo(0, r * 0.12);
      ctx.lineTo(-r * 0.13, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  } else if (tier === 8) {
    // Parasaurolophus swooping horn crest curving top-right
    ctx.beginPath();
    ctx.moveTo(-r * 0.15, -r * 0.85);
    ctx.quadraticCurveTo(r * 0.55, -r * 1.18, r * 0.82, -r * 0.58);
    ctx.quadraticCurveTo(r * 0.45, -r * 0.65, r * 0.15, -r * 0.82);
    ctx.closePath();
    ctx.fillStyle = silhouette ? fill : cfg.primaryColor;
    ctx.fill();
    ctx.stroke();
  } else if (tier === 9) {
    // Triceratops scalloped golden neck frill
    ctx.beginPath();
    for (let i = -3; i <= 3; i++) {
      const a = -Math.PI / 2 + i * 0.32;
      ctx.moveTo(Math.cos(a) * r * 0.92, Math.sin(a) * r * 0.92);
      ctx.arc(Math.cos(a) * r * 0.92, Math.sin(a) * r * 0.92, r * 0.16, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.stroke();
  } else if (tier === 10) {
    // Brachiosaurus playful curled head bump at top
    ctx.beginPath();
    ctx.arc(0, -r * 0.92, r * 0.16, 0, Math.PI * 2);
    ctx.fillStyle = silhouette ? fill : cfg.primaryColor;
    ctx.fill();
    ctx.stroke();
  } else if (tier === 11 && silhouette) {
    // Crown silhouette for locked King T-Rex
    ctx.beginPath();
    ctx.moveTo(-r * 0.36, -r * 0.86);
    ctx.lineTo(-r * 0.42, -r * 1.14);
    ctx.lineTo(-r * 0.15, -r * 0.98);
    ctx.lineTo(0, -r * 1.2);
    ctx.lineTo(r * 0.15, -r * 0.98);
    ctx.lineTo(r * 0.42, -r * 1.14);
    ctx.lineTo(r * 0.36, -r * 0.86);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}

function drawTierInteriorFeatures(
  ctx: CanvasRenderingContext2D,
  tier: number,
  r: number,
  lw: number,
): void {
  const cfg = getTierConfig(tier);

  if (tier === 1) {
    // Speckled Egg: teal organic spots + tiny zigzag crack top-right
    ctx.fillStyle = cfg.accentColor;
    const spots: [number, number, number][] = [
      [-0.45, -0.25, 0.18],
      [0.42, 0.28, 0.16],
      [-0.22, 0.46, 0.13],
      [0.12, -0.52, 0.12],
    ];
    for (const [sx, sy, sr] of spots) {
      ctx.beginPath();
      ctx.arc(sx * r, sy * r, sr * r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.moveTo(r * 0.22, -r * 0.85);
    ctx.lineTo(r * 0.34, -r * 0.56);
    ctx.lineTo(r * 0.22, -r * 0.42);
    ctx.lineTo(r * 0.42, -r * 0.24);
    ctx.strokeStyle = cfg.outlineColor;
    ctx.lineWidth = Math.max(1.5, lw * 0.7);
    ctx.stroke();
  } else if (tier === 2) {
    // Baby Compy: jagged cream eggshell diaper at bottom
    ctx.beginPath();
    ctx.moveTo(-r, r * 0.42);
    ctx.lineTo(-r * 0.62, r * 0.25);
    ctx.lineTo(-r * 0.28, r * 0.46);
    ctx.lineTo(0, r * 0.24);
    ctx.lineTo(r * 0.3, r * 0.46);
    ctx.lineTo(r * 0.64, r * 0.26);
    ctx.lineTo(r, r * 0.42);
    ctx.lineTo(r, r);
    ctx.lineTo(-r, r);
    ctx.closePath();
    ctx.fillStyle = cfg.accentColor;
    ctx.fill();
    ctx.strokeStyle = '#8D7B68';
    ctx.lineWidth = Math.max(1.4, lw * 0.65);
    ctx.stroke();
  } else if (tier === 4) {
    // Velociraptor: 3 curved dark tiger stripes along top
    ctx.strokeStyle = cfg.accentColor;
    ctx.lineWidth = Math.max(2.5, r * 0.11);
    ctx.lineCap = 'round';
    for (const sx of [-0.36, 0, 0.36]) {
      ctx.beginPath();
      ctx.moveTo(sx * r, -r * 0.95);
      ctx.quadraticCurveTo(sx * r * 0.85, -r * 0.6, sx * r * 0.7, -r * 0.46);
      ctx.stroke();
    }
  } else if (tier === 6) {
    // Ankylosaurus: cute stubby club tail curled lower-right
    ctx.beginPath();
    ctx.arc(r * 0.56, r * 0.54, r * 0.18, 0, Math.PI * 2);
    ctx.fillStyle = cfg.accentColor;
    ctx.fill();
    ctx.strokeStyle = cfg.outlineColor;
    ctx.lineWidth = Math.max(1.5, lw * 0.7);
    ctx.stroke();
  } else if (tier === 10) {
    // Brachiosaurus: lighter emerald leaf-spots + curled neck arc
    ctx.fillStyle = cfg.accentColor;
    for (const [sx, sy, sr] of [
      [-0.55, -0.35, 0.11],
      [0.56, -0.25, 0.1],
      [-0.48, 0.38, 0.12],
      [0.52, 0.42, 0.09],
    ]) {
      ctx.beginPath();
      ctx.arc(sx * r, sy * r, sr * r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.8, -Math.PI * 0.8, Math.PI * 0.35);
    ctx.strokeStyle = 'rgba(6, 78, 59, 0.22)';
    ctx.lineWidth = Math.max(2, r * 0.07);
    ctx.stroke();
  }
}

function drawTierFrontFeatures(
  ctx: CanvasRenderingContext2D,
  tier: number,
  r: number,
  lw: number,
): void {
  const cfg = getTierConfig(tier);

  if (tier === 3) {
    // Tiny yellow beak
    ctx.beginPath();
    ctx.moveTo(-r * 0.14, r * 0.02);
    ctx.lineTo(r * 0.14, r * 0.02);
    ctx.lineTo(0, r * 0.2);
    ctx.closePath();
    ctx.fillStyle = cfg.accentColor;
    ctx.fill();
    ctx.strokeStyle = cfg.outlineColor;
    ctx.lineWidth = Math.max(1.4, lw * 0.6);
    ctx.stroke();
  } else if (tier === 9) {
    // Triceratops: 3 chubby ivory horns
    ctx.fillStyle = cfg.secondaryAccent ?? '#FFFBEB';
    ctx.strokeStyle = cfg.outlineColor;
    ctx.lineWidth = Math.max(1.6, lw * 0.7);
    // Two brow horns
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(sx * r * 0.22, -r * 0.44);
      ctx.lineTo(sx * r * 0.44, -r * 0.74);
      ctx.lineTo(sx * r * 0.42, -r * 0.36);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    // Cute nose horn
    ctx.beginPath();
    ctx.moveTo(-r * 0.09, -r * 0.12);
    ctx.lineTo(0, -r * 0.34);
    ctx.lineTo(r * 0.09, -r * 0.12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (tier === 11) {
    // King T-Rex: tiny arms tucked at chest + tilted golden crown with turquoise gem
    ctx.strokeStyle = cfg.outlineColor;
    ctx.lineWidth = Math.max(2, r * 0.05);
    ctx.lineCap = 'round';
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(sx * r * 0.34, r * 0.48, r * 0.12, sx > 0 ? Math.PI * 0.2 : 0, sx > 0 ? Math.PI : Math.PI * 0.8);
      ctx.stroke();
    }

    // Golden 3-point crown perched on top
    ctx.save();
    ctx.translate(0, -r * 0.84);
    ctx.rotate(-0.08);
    const cw = r * 0.72;
    const ch = r * 0.4;
    ctx.beginPath();
    ctx.moveTo(-cw * 0.5, 0);
    ctx.lineTo(-cw * 0.58, -ch * 0.8);
    ctx.lineTo(-cw * 0.2, -ch * 0.36);
    ctx.lineTo(0, -ch * 1.05);
    ctx.lineTo(cw * 0.2, -ch * 0.36);
    ctx.lineTo(cw * 0.58, -ch * 0.8);
    ctx.lineTo(cw * 0.5, 0);
    ctx.closePath();
    ctx.fillStyle = cfg.accentColor;
    ctx.fill();
    ctx.strokeStyle = '#92400E';
    ctx.lineWidth = Math.max(2, lw * 0.75);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, -ch * 0.34, r * 0.08, 0, Math.PI * 2);
    ctx.fillStyle = cfg.secondaryAccent ?? '#38BDF8';
    ctx.fill();
    ctx.strokeStyle = '#0369A1';
    ctx.lineWidth = Math.max(1.2, lw * 0.45);
    ctx.stroke();
    ctx.restore();
  }
}

function drawDinoFace(
  ctx: CanvasRenderingContext2D,
  tier: number,
  r: number,
  face: DinoFaceState,
  timeMs: number,
): void {
  const eyeDx = r * 0.27;
  const eyeY = -r * 0.06;
  const eyeR = Math.max(2.2, r * (face === 'dropping' ? 0.145 : 0.125));

  ctx.fillStyle = 'rgba(255, 105, 135, 0.4)';
  for (const sx of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(sx * r * 0.44, r * 0.1, r * 0.13, r * 0.075, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = '#1C1917';
  ctx.fillStyle = '#1C1917';
  ctx.lineWidth = Math.max(1.8, r * 0.065);
  ctx.lineCap = 'round';

  for (const sx of [-1, 1]) {
    const ex = sx * eyeDx;
    if (face === 'blink') {
      ctx.beginPath();
      ctx.arc(ex, eyeY, eyeR * 0.9, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    } else if (face === 'happy_merge' || (face === 'sticker_boop' && tier !== 11)) {
      ctx.beginPath();
      ctx.arc(ex, eyeY + eyeR * 0.2, eyeR * 0.95, 1.15 * Math.PI, 1.85 * Math.PI);
      ctx.stroke();
    } else {
      const pupilY = face === 'nervous' ? eyeY - eyeR * 0.28 : eyeY;
      ctx.beginPath();
      ctx.arc(ex, pupilY, eyeR, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex - eyeR * 0.32, pupilY - eyeR * 0.32, eyeR * 0.34, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1C1917';

      if (face === 'nervous') {
        ctx.beginPath();
        ctx.moveTo(ex - sx * eyeR, eyeY - eyeR * 1.45);
        ctx.lineTo(ex + sx * eyeR * 0.9, eyeY - eyeR * 1.1);
        ctx.stroke();
      }
    }
  }

  // Mouth (skip on tier 3 beak in idle/blink so beak stays clean)
  const mouthY = r * 0.16;
  if (face === 'dropping') {
    ctx.beginPath();
    ctx.ellipse(0, mouthY + r * 0.03, r * 0.13, r * 0.16, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#7F1D1D';
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, mouthY + r * 0.11, r * 0.08, r * 0.06, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#FDA4AF';
    ctx.fill();
  } else if (face === 'nervous') {
    ctx.beginPath();
    ctx.moveTo(-r * 0.18, mouthY + r * 0.04);
    ctx.quadraticCurveTo(-r * 0.09, mouthY - r * 0.04, 0, mouthY + r * 0.04);
    ctx.quadraticCurveTo(r * 0.09, mouthY + r * 0.12, r * 0.18, mouthY + r * 0.04);
    ctx.stroke();

    // Bobbing sky-blue sweat drop at temple
    const bob = Math.sin(timeMs * 0.012) * r * 0.06;
    const dx = r * 0.54;
    const dy = -r * 0.34 + bob;
    ctx.beginPath();
    ctx.moveTo(dx, dy - r * 0.13);
    ctx.quadraticCurveTo(dx + r * 0.1, dy, dx, dy + r * 0.08);
    ctx.quadraticCurveTo(dx - r * 0.1, dy, dx, dy - r * 0.13);
    ctx.fillStyle = '#38BDF8';
    ctx.fill();
  } else if (face === 'happy_merge' || face === 'sticker_boop' || tier === 11) {
    // Cheerful open grin
    ctx.beginPath();
    ctx.arc(0, mouthY - r * 0.02, r * 0.22, 0.08 * Math.PI, 0.92 * Math.PI);
    ctx.closePath();
    ctx.fillStyle = '#7F1D1D';
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, mouthY + r * 0.12, r * 0.11, r * 0.06, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#FDA4AF';
    ctx.fill();
    if (tier === 11 || tier === 4) {
      ctx.fillStyle = '#FFFFFF';
      for (const sx of [-0.11, 0.05]) {
        ctx.beginPath();
        ctx.moveTo(sx * r, mouthY);
        ctx.lineTo((sx + 0.07) * r, mouthY);
        ctx.lineTo((sx + 0.035) * r, mouthY + r * 0.08);
        ctx.closePath();
        ctx.fill();
      }
    }
  } else if (tier !== 3) {
    // Gentle curved smile
    ctx.beginPath();
    ctx.arc(0, mouthY - r * 0.03, r * 0.16, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    if (tier === 4) {
      // Velociraptor tiny fang nubs
      ctx.fillStyle = '#FFFFFF';
      for (const sx of [-0.1, 0.06]) {
        ctx.beginPath();
        ctx.moveTo(sx * r, mouthY + r * 0.06);
        ctx.lineTo((sx + 0.05) * r, mouthY + r * 0.06);
        ctx.lineTo((sx + 0.025) * r, mouthY + r * 0.14);
        ctx.closePath();
        ctx.fill();
      }
    }
  }
}

export class CanvasRenderer {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private cssW = CANVAS_WIDTH;
  private cssH = CANVAS_HEIGHT;
  private dpr = 1;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = context;
    this.resize(CANVAS_WIDTH, CANVAS_HEIGHT);
  }

  resize(cssWidth: number, cssHeight: number): void {
    this.cssW = Math.max(1, cssWidth);
    this.cssH = Math.max(1, cssHeight);
    this.dpr = Math.min(typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1, 2);
    this.canvas.width = Math.round(this.cssW * this.dpr);
    this.canvas.height = Math.round(this.cssH * this.dpr);
  }

  render(state: RenderState): void {
    const ctx = this.ctx;
    const scaleX = this.cssW / CANVAS_WIDTH;
    const scaleY = this.cssH / CANVAS_HEIGHT;
    ctx.setTransform(scaleX * this.dpr, 0, 0, scaleY * this.dpr, 0, 0);
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    this.drawVolcanoSmokes(state);

    ctx.save();
    ctx.translate(state.shakeOffsetX, state.shakeOffsetY);

    this.drawCraterInterior(state);
    this.drawAmbientParticles(state);

    if (state.showActiveDino) {
      this.drawGuideLine(state);
    }

    this.drawDangerVine(state);

    ctx.save();
    ctx.translate(PLAYFIELD_OFFSET_X, PLAYFIELD_OFFSET_Y);

    for (const dino of state.dinos) {
      drawDinoIcon(ctx, dino.tier, dino.x, dino.y, dino.radius, {
        face: dino.face,
        timeMs: state.timeMs,
        scaleX: dino.scaleX,
        scaleY: dino.scaleY,
        angle: dino.angle,
        special: dino.special,
        reducedMotion: state.reducedMotion,
      });
    }

    // Tiny Meteor targeting dim + golden target rings
    if (state.inputMode === 'TARGETING_METEOR') {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.32)';
      ctx.fillRect(0, 0, PLAYFIELD_WIDTH, PLAYFIELD_HEIGHT);

      const pulse = 1 + Math.sin(state.timeMs * 0.012) * 0.1;
      for (const dino of state.dinos) {
        if (!dino.isMeteorTarget) continue;
        drawDinoIcon(ctx, dino.tier, dino.x, dino.y, dino.radius, {
          face: dino.face,
          timeMs: state.timeMs,
          scaleX: dino.scaleX,
          scaleY: dino.scaleY,
          angle: dino.angle,
          special: dino.special,
          reducedMotion: state.reducedMotion,
        });
        ctx.beginPath();
        ctx.arc(dino.x, dino.y, (dino.radius + 7) * pulse, 0, Math.PI * 2);
        ctx.strokeStyle = '#FACC15';
        ctx.lineWidth = 4;
        ctx.stroke();
      }
    }

    this.drawShockwaves(state);
    this.drawParticles(state);
    this.drawMeteorStrikes(state);
    this.drawRescueBirds(state);
    this.drawFloatingTexts(state);
    this.drawDangerCountdownBadge(state);
    ctx.restore();

    this.drawBiomeFrame(state);

    if (
      state.biome === 'volcano' &&
      state.tremorTelegraphProgress > 0 &&
      state.phase === 'PLAYING'
    ) {
      this.drawTremorCallout(state);
    }

    this.drawCarrierPterodactyl(state);

    if (state.supernovaFlashAlpha > 0) {
      ctx.fillStyle = `rgba(255, 250, 210, ${state.supernovaFlashAlpha * 0.55})`;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    }

    ctx.restore();
  }

  private drawVolcanoSmokes(state: RenderState): void {
    const ctx = this.ctx;
    for (const s of state.volcanoSmokes) {
      const alpha = Math.max(0, 1 - s.life / s.maxLife) * 0.7;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = s.color;
      ctx.fill();
      ctx.restore();
    }
  }

  private drawCraterInterior(state: RenderState): void {
    const ctx = this.ctx;
    const x = PLAYFIELD_OFFSET_X;
    const y = PLAYFIELD_OFFSET_Y;
    const biomeCfg = getBiomeConfig(state.biome);

    ctx.fillStyle = biomeCfg.palette.tankBackdrop;
    ctx.fillRect(x, y, PLAYFIELD_WIDTH, PLAYFIELD_HEIGHT);

    // Subtle vertical aim tint strips
    ctx.strokeStyle =
      state.biome === 'glacier'
        ? 'rgba(56, 189, 248, 0.14)'
        : state.biome === 'swamp'
          ? 'rgba(101, 163, 13, 0.12)'
          : state.biome === 'volcano'
            ? 'rgba(234, 88, 12, 0.12)'
            : 'rgba(180, 145, 95, 0.12)';
    ctx.lineWidth = 1;
    for (let gx = 60; gx < PLAYFIELD_WIDTH; gx += 60) {
      ctx.beginPath();
      ctx.moveTo(x + gx, y);
      ctx.lineTo(x + gx, y + PLAYFIELD_HEIGHT);
      ctx.stroke();
    }

    // Biome-specific floor strip accent
    if (state.biome === 'glacier') {
      ctx.fillStyle = 'rgba(224, 242, 254, 0.65)';
      ctx.fillRect(x, y + PLAYFIELD_HEIGHT - 10, PLAYFIELD_WIDTH, 10);
    } else if (state.biome === 'swamp') {
      ctx.fillStyle = 'rgba(132, 204, 22, 0.25)';
      ctx.fillRect(x, y + PLAYFIELD_HEIGHT - 10, PLAYFIELD_WIDTH, 10);
    } else if (state.biome === 'volcano') {
      const floorGrad = ctx.createLinearGradient(0, y + PLAYFIELD_HEIGHT - 22, 0, y + PLAYFIELD_HEIGHT);
      floorGrad.addColorStop(0, 'rgba(234, 88, 12, 0)');
      floorGrad.addColorStop(1, 'rgba(234, 88, 12, 0.24)');
      ctx.fillStyle = floorGrad;
      ctx.fillRect(x, y + PLAYFIELD_HEIGHT - 22, PLAYFIELD_WIDTH, 22);
    }

    const grad = ctx.createLinearGradient(0, y, 0, y + 26);
    grad.addColorStop(0, state.dangerActive ? 'rgba(239, 68, 68, 0.18)' : 'rgba(120, 53, 15, 0.08)');
    grad.addColorStop(1, 'rgba(255, 251, 235, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, PLAYFIELD_WIDTH, 26);
  }

  // Deterministic lightweight ambient particles (<= 20, skipped on sunny or prefers-reduced-motion)
  private drawAmbientParticles(state: RenderState): void {
    if (state.reducedMotion) return;
    const ambient = getBiomeConfig(state.biome).ambientKind;
    if (ambient === 'none') return;

    const ctx = this.ctx;
    const t = state.timeMs * 0.001;
    const x0 = PLAYFIELD_OFFSET_X;
    const y0 = PLAYFIELD_OFFSET_Y;

    ctx.save();
    if (ambient === 'snow') {
      for (let i = 0; i < 20; i++) {
        const seed = i * 37.3 + 11;
        const px = x0 + ((seed * 19 + Math.sin(t * 0.8 + i) * 18) % PLAYFIELD_WIDTH + PLAYFIELD_WIDTH) % PLAYFIELD_WIDTH;
        const py = y0 + ((seed * 23 + t * (22 + (i % 4) * 6)) % PLAYFIELD_HEIGHT);
        const r = 1.5 + (i % 3) * 0.7;
        ctx.globalAlpha = 0.45 + (i % 4) * 0.1;
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (ambient === 'fireflies') {
      for (let i = 0; i < 16; i++) {
        const seed = i * 53.7 + 7;
        const px = x0 + 20 + ((seed * 13 + Math.sin(t * 0.7 + i * 1.4) * 26) % (PLAYFIELD_WIDTH - 40) + (PLAYFIELD_WIDTH - 40)) % (PLAYFIELD_WIDTH - 40);
        const py = y0 + 40 + ((seed * 17 + Math.cos(t * 0.9 + i) * 20) % (PLAYFIELD_HEIGHT - 80) + (PLAYFIELD_HEIGHT - 80)) % (PLAYFIELD_HEIGHT - 80);
        const glow = 0.25 + 0.6 * (0.5 + 0.5 * Math.sin(t * 2.1 + i * 1.7));
        ctx.globalAlpha = glow * 0.45;
        ctx.fillStyle = '#ECFCCB';
        ctx.beginPath();
        ctx.arc(px, py, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = glow;
        ctx.fillStyle = '#BEF264';
        ctx.beginPath();
        ctx.arc(px, py, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (ambient === 'embers') {
      for (let i = 0; i < 18; i++) {
        const seed = i * 41.1 + 5;
        const progress = ((seed * 0.13 + t * (0.09 + (i % 3) * 0.03)) % 1 + 1) % 1;
        const px = x0 + 14 + ((seed * 29 + Math.sin(t * 1.4 + i) * 14) % (PLAYFIELD_WIDTH - 28) + (PLAYFIELD_WIDTH - 28)) % (PLAYFIELD_WIDTH - 28);
        const py = y0 + PLAYFIELD_HEIGHT - progress * PLAYFIELD_HEIGHT;
        const r = 1.5 + (i % 3) * 0.6;
        ctx.globalAlpha = (1 - progress) * 0.8;
        ctx.fillStyle = i % 2 === 0 ? '#FB923C' : '#FDE047';
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  private drawGuideLine(state: RenderState): void {
    const ctx = this.ctx;
    const gx = PLAYFIELD_OFFSET_X + state.aimX;
    const activeRadius = getPieceRadius({ tier: state.activeTier, special: state.activeSpecial });
    const startY = PLAYFIELD_OFFSET_Y + DROP_SPAWN_Y + activeRadius + 6;
    const endY = PLAYFIELD_OFFSET_Y + PLAYFIELD_HEIGHT - 8;

    ctx.save();
    for (let py = startY; py < endY; py += 12) {
      ctx.beginPath();
      ctx.arc(gx, py, 3, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.3)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawDangerVine(state: RenderState): void {
    const ctx = this.ctx;
    const y = PLAYFIELD_OFFSET_Y + DANGER_LINE_Y;
    const x1 = PLAYFIELD_OFFSET_X + 6;
    const x2 = PLAYFIELD_OFFSET_X + PLAYFIELD_WIDTH - 6;

    ctx.save();
    ctx.setLineDash([12, 8]);
    ctx.lineCap = 'round';

    if (state.dangerActive) {
      const pulse = 0.65 + 0.35 * Math.sin(state.timeMs * 0.025);
      ctx.shadowColor = 'rgba(239, 68, 68, 0.7)';
      ctx.shadowBlur = 10 * pulse;
      ctx.strokeStyle = '#EF4444';
      ctx.lineWidth = 4;
    } else {
      ctx.strokeStyle = 'rgba(34, 197, 94, 0.65)';
      ctx.lineWidth = 3;
    }

    ctx.beginPath();
    ctx.moveTo(x1, y);
    ctx.lineTo(x2, y);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = state.dangerActive ? '#EF4444' : '#22C55E';
    for (const lx of [x1 + 4, x2 - 4]) {
      ctx.beginPath();
      ctx.ellipse(lx, y, 6, 3.5, lx < CANVAS_WIDTH / 2 ? -0.4 : 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawBiomeFrame(state: RenderState): void {
    const ctx = this.ctx;
    const f = FRAME_THICKNESS;
    const topY = PLAYFIELD_OFFSET_Y;
    const boxH = PLAYFIELD_HEIGHT + f;

    if (state.biome === 'glacier') {
      // Frosted ice-crystal walls
      ctx.fillStyle = '#0284C7';
      ctx.fillRect(0, topY, f, boxH);
      ctx.fillRect(CANVAS_WIDTH - f, topY, f, boxH);
      ctx.fillRect(0, CANVAS_HEIGHT - f, CANVAS_WIDTH, f);

      ctx.fillStyle = '#7DD3FC';
      ctx.fillRect(3, topY + 2, f - 6, boxH - 4);
      ctx.fillRect(CANVAS_WIDTH - f + 3, topY + 2, f - 6, boxH - 4);
      ctx.fillRect(3, CANVAS_HEIGHT - f + 3, CANVAS_WIDTH - 6, f - 6);

      // Crystalline diagonal specular facets
      ctx.strokeStyle = '#E0F2FE';
      ctx.lineWidth = 2;
      for (let fy = topY + 34; fy < CANVAS_HEIGHT - f; fy += 64) {
        ctx.beginPath();
        ctx.moveTo(3, fy);
        ctx.lineTo(f - 3, fy - 14);
        ctx.moveTo(CANVAS_WIDTH - f + 3, fy);
        ctx.lineTo(CANVAS_WIDTH - 3, fy - 14);
        ctx.stroke();
      }
      ctx.strokeStyle = '#0C4A6E';
      ctx.lineWidth = 3;
      ctx.strokeRect(1.5, topY + 1.5, CANVAS_WIDTH - 3, boxH - 3);
      return;
    }

    if (state.biome === 'swamp') {
      // Mossy wood & vine tank frame
      ctx.fillStyle = '#365314';
      ctx.fillRect(0, topY, f, boxH);
      ctx.fillRect(CANVAS_WIDTH - f, topY, f, boxH);
      ctx.fillRect(0, CANVAS_HEIGHT - f, CANVAS_WIDTH, f);

      ctx.fillStyle = '#4D7C0F';
      ctx.fillRect(f - 6, topY, 6, PLAYFIELD_HEIGHT + 6);
      ctx.fillRect(CANVAS_WIDTH - f, topY, 6, PLAYFIELD_HEIGHT + 6);
      ctx.fillRect(f - 6, CANVAS_HEIGHT - f, PLAYFIELD_WIDTH + 12, 6);

      // Diagonal vine wraps
      ctx.strokeStyle = '#84CC16';
      ctx.lineWidth = 2.5;
      for (let vy = topY + 46; vy < CANVAS_HEIGHT - f; vy += 68) {
        ctx.beginPath();
        ctx.moveTo(2, vy);
        ctx.lineTo(f - 2, vy + 12);
        ctx.moveTo(CANVAS_WIDTH - f + 2, vy + 12);
        ctx.lineTo(CANVAS_WIDTH - 2, vy);
        ctx.stroke();
      }

      // Moss cushions on top rim corners
      ctx.fillStyle = '#65A30D';
      for (const mx of [9, CANVAS_WIDTH - 9]) {
        ctx.beginPath();
        ctx.ellipse(mx, topY + 3, 10, 6, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.strokeStyle = '#1A2E05';
      ctx.lineWidth = 3;
      ctx.strokeRect(1.5, topY + 1.5, CANVAS_WIDTH - 3, boxH - 3);
      return;
    }

    if (state.biome === 'volcano') {
      // Dark basalt walls + glowing magma cracks (intensify during 2.5s tremor telegraph)
      const tp = state.tremorTelegraphProgress;
      const pulse =
        tp > 0 ? (state.reducedMotion ? 0.85 : 0.55 + 0.45 * Math.sin(state.timeMs * 0.025)) : 0;

      ctx.fillStyle = '#292524';
      ctx.fillRect(0, topY, f, boxH);
      ctx.fillRect(CANVAS_WIDTH - f, topY, f, boxH);
      ctx.fillRect(0, CANVAS_HEIGHT - f, CANVAS_WIDTH, f);

      ctx.fillStyle = '#44403C';
      ctx.fillRect(2, topY + 2, 5, boxH - 4);
      ctx.fillRect(CANVAS_WIDTH - f + 2, topY + 2, 5, boxH - 4);
      ctx.fillRect(2, CANVAS_HEIGHT - f + 2, CANVAS_WIDTH - 4, 5);

      // Hairline magma cracks
      ctx.save();
      ctx.strokeStyle = tp > 0 && pulse > 0.7 ? '#FEF08A' : '#EA580C';
      ctx.lineWidth = tp > 0 ? 2.6 : 1.6;
      if (tp > 0) {
        ctx.shadowColor = 'rgba(251, 146, 60, 0.75)';
        ctx.shadowBlur = 8 + 8 * tp * pulse;
      }
      for (let cy = topY + 50; cy < CANVAS_HEIGHT - f - 10; cy += 74) {
        ctx.beginPath();
        ctx.moveTo(4, cy);
        ctx.lineTo(10, cy + 12);
        ctx.lineTo(6, cy + 24);
        ctx.moveTo(CANVAS_WIDTH - 4, cy + 10);
        ctx.lineTo(CANVAS_WIDTH - 10, cy + 22);
        ctx.lineTo(CANVAS_WIDTH - 6, cy + 32);
        ctx.stroke();
      }

      // Telegraph inner rim magma bloom
      if (tp > 0) {
        ctx.strokeStyle = `rgba(249, 115, 22, ${0.35 + 0.55 * tp * pulse})`;
        ctx.lineWidth = 4;
        ctx.strokeRect(
          PLAYFIELD_OFFSET_X - 1,
          PLAYFIELD_OFFSET_Y,
          PLAYFIELD_WIDTH + 2,
          PLAYFIELD_HEIGHT + 1,
        );
      }
      ctx.restore();

      ctx.strokeStyle = '#1C1917';
      ctx.lineWidth = 3;
      ctx.strokeRect(1.5, topY + 1.5, CANVAS_WIDTH - 3, boxH - 3);
      return;
    }

    // Default 'sunny': classic stone & bamboo crater frame
    ctx.fillStyle = '#64748B';
    ctx.fillRect(0, topY, f, boxH);
    ctx.fillRect(CANVAS_WIDTH - f, topY, f, boxH);
    ctx.fillRect(0, CANVAS_HEIGHT - f, CANVAS_WIDTH, f);

    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(2, topY + 2, 4, boxH - 4);
    ctx.fillRect(CANVAS_WIDTH - f + 2, topY + 2, 4, boxH - 4);
    ctx.fillRect(2, CANVAS_HEIGHT - f + 2, CANVAS_WIDTH - 4, 4);

    const b = 6;
    ctx.fillStyle = '#D97706';
    ctx.fillRect(f - b, topY, b, PLAYFIELD_HEIGHT + b);
    ctx.fillRect(CANVAS_WIDTH - f, topY, b, PLAYFIELD_HEIGHT + b);
    ctx.fillRect(f - b, CANVAS_HEIGHT - f, PLAYFIELD_WIDTH + b * 2, b);

    ctx.fillStyle = '#FBBF24';
    ctx.fillRect(f - b + 1, topY, 2, PLAYFIELD_HEIGHT);
    ctx.fillRect(CANVAS_WIDTH - f + 1, topY, 2, PLAYFIELD_HEIGHT);
    ctx.fillRect(f, CANVAS_HEIGHT - f + 1, PLAYFIELD_WIDTH, 2);

    ctx.fillStyle = '#92400E';
    for (let ny = topY + 60; ny < CANVAS_HEIGHT - f; ny += 72) {
      ctx.fillRect(f - b, ny, b, 3);
      ctx.fillRect(CANVAS_WIDTH - f, ny, b, 3);
    }
    for (let nx = f + 60; nx < CANVAS_WIDTH - f; nx += 72) {
      ctx.fillRect(nx, CANVAS_HEIGHT - f, 3, b);
    }

    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 3;
    ctx.strokeRect(1.5, topY + 1.5, CANVAS_WIDTH - 3, boxH - 3);
  }

  private drawTremorCallout(state: RenderState): void {
    const ctx = this.ctx;
    const pillW = 132;
    const pillH = 26;
    const px = CANVAS_WIDTH / 2 - pillW / 2;
    const py = PLAYFIELD_OFFSET_Y - 14;
    const scale = state.reducedMotion ? 1 : 1 + Math.sin(state.timeMs * 0.02) * 0.04;

    ctx.save();
    ctx.translate(CANVAS_WIDTH / 2, py + pillH / 2);
    ctx.scale(scale, scale);
    drawRoundedRectPath(ctx, -pillW / 2, -pillH / 2, pillW, pillH, 13);
    ctx.fillStyle = '#991B1B';
    ctx.fill();
    ctx.strokeStyle = '#F97316';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = '#FEF08A';
    ctx.font = '800 13px ui-rounded, "SF Pro Rounded", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🌋 TREMOR!', 0, 1);
    ctx.restore();
    void px;
  }

  private drawCarrierPterodactyl(state: RenderState): void {
    const ctx = this.ctx;
    const cx = PLAYFIELD_OFFSET_X + state.aimX;
    const swoopOffset =
      state.dropCooldownProgress < 1
        ? -Math.sin(state.dropCooldownProgress * Math.PI) * 14
        : 0;
    const py = PLAYFIELD_OFFSET_Y + PTERODACTYL_Y + swoopOffset;
    const tilt = Math.max(-0.18, Math.min(0.18, state.aimVelocityX * 0.018));
    const wingAngle = state.reducedMotion ? 0 : Math.sin(state.timeMs * 0.0157) * 0.14;

    if (state.showActiveDino) {
      const r = getPieceRadius({ tier: state.activeTier, special: state.activeSpecial });
      const dinoY = PLAYFIELD_OFFSET_Y + DROP_SPAWN_Y + swoopOffset * 0.4;
      drawDinoIcon(ctx, state.activeTier, cx, dinoY, r, {
        face: 'idle',
        timeMs: state.timeMs,
        special: state.activeSpecial,
        reducedMotion: state.reducedMotion,
      });
    }

    ctx.save();
    ctx.translate(cx, py);
    ctx.rotate(tilt);

    for (const sx of [-1, 1]) {
      ctx.save();
      ctx.rotate(sx * wingAngle);
      ctx.beginPath();
      ctx.moveTo(sx * 10, 0);
      ctx.quadraticCurveTo(sx * 36, -16, sx * 48, -2);
      ctx.quadraticCurveTo(sx * 30, 10, sx * 10, 8);
      ctx.closePath();
      ctx.fillStyle = '#6366F1';
      ctx.fill();
      ctx.strokeStyle = '#312E81';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();
    }

    ctx.beginPath();
    ctx.ellipse(0, 2, 18, 12, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#6366F1';
    ctx.fill();
    ctx.strokeStyle = '#312E81';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-6, -8);
    ctx.lineTo(0, -21);
    ctx.lineTo(8, -8);
    ctx.closePath();
    ctx.fillStyle = '#FB7185';
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#1C1917';
    ctx.beginPath();
    ctx.arc(-6, 0, 2.5, 0, Math.PI * 2);
    ctx.arc(6, 0, 2.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(-5, 5);
    ctx.lineTo(5, 5);
    ctx.lineTo(0, 13);
    ctx.closePath();
    ctx.fillStyle = '#FBBF24';
    ctx.fill();
    ctx.strokeStyle = '#92400E';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.restore();
  }

  private drawShockwaves(state: RenderState): void {
    const ctx = this.ctx;
    for (const sw of state.shockwaves) {
      const t = Math.min(1, sw.life / sw.maxLife);
      const r = sw.startR + (sw.endR - sw.startR) * t;
      ctx.save();
      ctx.globalAlpha = (1 - t) * 0.7;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, r, 0, Math.PI * 2);
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = 4 * (1 - t * 0.5);
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawParticles(state: RenderState): void {
    const ctx = this.ctx;
    for (const p of state.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.fillStyle = p.color;
      if (p.shape === 'star') {
        drawStar(ctx, 0, 0, 5, p.size, p.size * 0.45);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.65, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private drawMeteorStrikes(state: RenderState): void {
    const ctx = this.ctx;
    for (const m of state.meteorStrikes) {
      const t = Math.min(1, m.life / m.maxLife);
      const cx = m.startX + (m.targetX - m.startX) * t;
      const cy = m.startY + (m.targetY - m.startY) * t;

      ctx.save();
      const grad = ctx.createLinearGradient(m.startX, m.startY, cx, cy);
      grad.addColorStop(0, 'rgba(250, 204, 21, 0)');
      grad.addColorStop(1, 'rgba(249, 115, 22, 0.95)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 14 * (1 - t * 0.4);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(m.startX + (cx - m.startX) * 0.3, m.startY + (cy - m.startY) * 0.3);
      ctx.lineTo(cx, cy);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx, cy, 13, 0, Math.PI * 2);
      ctx.fillStyle = '#FACC15';
      ctx.fill();
      ctx.strokeStyle = '#9A3412';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawRescueBirds(state: RenderState): void {
    const ctx = this.ctx;
    for (const bird of state.rescueBirds) {
      const t = Math.min(1, bird.life / bird.maxLife);
      const x = bird.startX + (bird.endX - bird.startX) * t;
      const y = bird.y - Math.sin(t * Math.PI) * 55;

      if (bird.carriedTier !== null && t > 0.25) {
        drawDinoIcon(ctx, bird.carriedTier, x, y + 24, 15, { face: 'happy_merge' });
      }

      ctx.save();
      ctx.translate(x, y);
      const flap = Math.sin(state.timeMs * 0.025) * 8;
      ctx.fillStyle = '#6366F1';
      ctx.strokeStyle = '#312E81';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-22, -4 + flap);
      ctx.quadraticCurveTo(0, -14, 22, -4 + flap);
      ctx.lineTo(0, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawFloatingTexts(state: RenderState): void {
    const ctx = this.ctx;
    for (const ft of state.floatingTexts) {
      const t = Math.min(1, ft.life / ft.maxLife);
      const y = ft.y - t * 44;
      const alpha = t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3;
      const popScale = t < 0.18 ? 0.6 + (t / 0.18) * 0.55 : Math.max(1, 1.15 - (t - 0.18) * 0.4);

      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.translate(ft.x, y);
      ctx.scale(popScale, popScale);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      if (ft.isCombo && ft.subText) {
        ctx.save();
        ctx.rotate(-0.08);
        drawStar(ctx, 0, -2, 8, ft.isBanner ? 44 : 28, ft.isBanner ? 32 : 20);
        ctx.fillStyle = '#FACC15';
        ctx.fill();
        ctx.strokeStyle = '#92400E';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.restore();
      }

      ctx.font = ft.isBanner
        ? '800 22px ui-rounded, "SF Pro Rounded", sans-serif'
        : '800 20px ui-rounded, "SF Pro Rounded", sans-serif';
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#451A03';
      ctx.strokeText(ft.text, 0, 0);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, 0, 0);

      if (ft.subText) {
        ctx.font = '800 16px ui-rounded, "SF Pro Rounded", sans-serif';
        ctx.strokeText(ft.subText, 0, 22);
        ctx.fillStyle = '#FFFBEB';
        ctx.fillText(ft.subText, 0, 22);
      }
      ctx.restore();
    }
  }

  private drawDangerCountdownBadge(state: RenderState): void {
    if (!state.dangerActive || state.dangerSecondsLeft === null) return;
    if (state.dangerBadgeX === null || state.dangerBadgeY === null) return;

    const ctx = this.ctx;
    const pulse = 1 + Math.sin(state.timeMs * 0.02) * 0.08;
    ctx.save();
    ctx.translate(state.dangerBadgeX, state.dangerBadgeY);
    ctx.scale(pulse, pulse);

    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, Math.PI * 2);
    ctx.fillStyle = '#EF4444';
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3.5;
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 24px ui-rounded, "SF Pro Rounded", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(state.dangerSecondsLeft), 0, 1);
    ctx.restore();
  }
}
