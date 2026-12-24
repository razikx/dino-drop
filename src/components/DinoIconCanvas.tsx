import { useEffect, useRef } from 'react';
import type { DinoFaceState, SpecialKind } from '../game/config';
import { drawDinoIcon } from '../game/renderer';

interface DinoIconCanvasProps {
  tier: number;
  size: number;
  face?: DinoFaceState;
  silhouette?: boolean;
  special?: SpecialKind;
  className?: string;
}

export function DinoIconCanvas({
  tier,
  size,
  face = 'idle',
  silhouette = false,
  special = 'none',
  className,
}: DinoIconCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);

    // Leave generous 20% margin so crowns, crests, plates & golden 2x badges never clip
    const radius = size * 0.36;
    drawDinoIcon(ctx, tier, size / 2, size * 0.54, radius, { face, silhouette, special });
  }, [tier, size, face, silhouette, special]);

  return (
    <canvas
      ref={canvasRef}
      width={size}
      height={size}
      style={{ width: size, height: size, display: 'block', pointerEvents: 'none' }}
      className={className}
      aria-hidden="true"
    />
  );
}
