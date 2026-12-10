'use client';

import { useEffect, useRef } from 'react';
import { colorModeChangeEvent } from '@/utils/colorMode';
import { paletteChangeEvent } from '@/utils/palettes';

const maxCanvasPixels = 2_000_000;
const maxCanvasDimension = 4096;

function seededRandom() {
  let seed = 71423;
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

type Point = [number, number];
type Fiber = {
  points: Point[];
  x: number;
  y: number;
  rotation: number;
  pale: boolean;
  opacity: number;
  lineWidth: number;
  dash: number[];
};

function strokeFiber(context: CanvasRenderingContext2D, points: Point[]) {
  context.beginPath();
  context.moveTo(...points[0]);
  if (points.length === 4) {
    context.bezierCurveTo(...points[1], ...points[2], ...points[3]);
  } else {
    context.quadraticCurveTo(...points[1], ...points[2]);
  }
  context.stroke();
}

function drawGrain(canvas: HTMLCanvasElement, width: number, height: number) {
  const context = canvas.getContext('2d');
  if (!context) return;
  canvas.width = width;
  canvas.height = height;
  const random = seededRandom();
  const grain = context.createImageData(width, height);
  const data = grain.data;
  const strength = Float32Array.from({ length: width }, (_, x) => 0.4 + Math.pow(Math.abs((x / width) * 2 - 1), 1.5) * 0.6);

  // The translucent grain can sit over every palette without being redrawn.
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (random() <= 0.72) continue;
      const offset = (y * width + x) * 4;
      const variation = (random() - 0.68) * 17 * strength[x];
      if (variation > 0) {
        data[offset] = 255;
        data[offset + 1] = 255;
        data[offset + 2] = 255;
      }
      data[offset + 3] = Math.abs(variation);
    }
  }
  context.putImageData(grain, 0, 0);
}

function prepareFibers(canvas: HTMLCanvasElement, width: number, height: number, pixelWidth: number, pixelHeight: number) {
  const context = canvas.getContext('2d');
  if (!context) return;
  canvas.width = pixelWidth;
  canvas.height = pixelHeight;
  context.scale(pixelWidth / width, pixelHeight / height);
  context.lineCap = 'round';
  const random = seededRandom();

  const strengthAt = (x: number) => 0.72 + Math.pow(Math.abs((x / width) * 2 - 1), 1.5) * 0.28;
  const mobile = width < 640;

  // Batch ink flecks by opacity so recoloring takes only a few fills.
  const flecks = Array.from({ length: 18 }, () => new Path2D());
  for (let i = 0; i < (width * height) / 2400; i++) {
    const x = random() * width;
    const y = random() * height;
    const opacity = (0.045 + random() * 0.13) * strengthAt(x);
    const radiusX = 0.25 + random() * 0.65;
    const radiusY = 0.2 + random() * 0.4;
    const rotation = random() * Math.PI;
    const path = flecks[Math.round(opacity * 100) - 1];
    path.moveTo(x + radiusX * Math.cos(rotation), y + radiusX * Math.sin(rotation));
    path.ellipse(x, y, radiusX, radiusY, rotation, 0, Math.PI * 2);
  }

  const fiberCount = Math.round((width * height) / (mobile ? 6200 : 5200));
  const clusters = Array.from({ length: mobile ? 3 : 7 }, () => ({
    x: random() * width,
    y: random() * height,
  }));
  const fibers: Fiber[] = [];
  for (let i = 0; i < fiberCount; i++) {
    const cluster = clusters[Math.floor(random() * clusters.length)];
    const clustered = random() < 0.22;
    const spread = mobile ? 140 : 260;
    const x = clustered ? cluster.x + (random() - 0.5) * spread : random() * width;
    const y = clustered ? cluster.y + (random() - 0.5) * spread : random() * height;
    const lengthChoice = random();
    const length =
      (lengthChoice < 0.22 ? 25 + random() * 55 : lengthChoice < 0.8 ? 85 + random() * 125 : 210 + random() * 120) *
      (mobile ? 0.65 : 1);
    const bend = (random() - 0.5) * length * 1.5;
    const endBend = (random() - 0.5) * length * 0.6;
    const pale = random() < 0.76;
    const strength = strengthAt(Math.max(0, Math.min(width, x)));
    const lineWidth = pale ? 0.65 + random() * 0.8 : 0.35 + random() * 0.45;

    const rotation = random() * Math.PI * 2;
    const dash = random() < 0.14 ? [length * 0.4, 5 + random() * 12, length * 0.3] : [];
    const points: Point[] =
      random() < 0.65
        ? [
            [0, 0],
            [length * 0.15, bend * 0.85],
            [length * 0.65, bend],
            [length, endBend],
          ]
        : [
            [0, 0],
            [length * 0.23, bend],
            [length * 0.66, -bend * 0.55],
            [length, endBend],
          ];
    const fiber: Fiber = {
      points,
      x,
      y,
      rotation,
      pale,
      opacity: pale ? (0.55 + random() * 0.4) * strength : (0.045 + random() * 0.055) * strength,
      lineWidth,
      dash,
    };
    fibers.push(fiber);

    if (random() < 0.14) {
      fibers.push({
        ...fiber,
        points: [
          [length * 0.12, 1.5],
          [length * 0.4, bend * 0.45 + 3],
          [length * 0.7, endBend + 2],
        ],
        opacity: fiber.opacity * (pale ? 0.7 : 0.45),
        lineWidth: lineWidth * 0.65,
        dash: [],
      });
    }
  }
  return () => {
    const styles = getComputedStyle(document.documentElement);
    const accent = styles.getPropertyValue('--paper-palette-accent').trim();
    const paleFiber = styles.getPropertyValue('--paper-fiber').trim() || '#ffffff';
    context.clearRect(0, 0, width, height);
    context.fillStyle = accent;
    for (const [index, path] of flecks.entries()) {
      context.globalAlpha = (index + 1) / 100;
      context.fill(path);
    }
    for (const fiber of fibers) {
      context.save();
      context.translate(fiber.x, fiber.y);
      context.rotate(fiber.rotation);
      context.setLineDash(fiber.dash);
      context.strokeStyle = fiber.pale ? paleFiber : accent;
      context.globalAlpha = fiber.opacity;
      context.lineWidth = fiber.lineWidth;
      strokeFiber(context, fiber.points);
      context.restore();
    }
  };
}

export default function PaperBackground() {
  const grainRef = useRef<HTMLCanvasElement>(null);
  const fiberCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const grain = grainRef.current;
    const fiberCanvas = fiberCanvasRef.current;
    if (!grain || !fiberCanvas) return;
    let renderFibers: ReturnType<typeof prepareFibers>;
    let hasGrain = false;

    const prepare = () => {
      const width = Math.max(1, window.innerWidth);
      const height = Math.max(1, window.innerHeight);
      const ratio = Math.min(
        window.devicePixelRatio || 1,
        1.5,
        Math.sqrt(maxCanvasPixels / (width * height)),
        maxCanvasDimension / Math.max(width, height),
      );
      const pixelWidth = Math.max(1, Math.floor(width * ratio));
      const pixelHeight = Math.max(1, Math.floor(height * ratio));

      if (!hasGrain || grain.width !== pixelWidth || grain.height !== pixelHeight) {
        drawGrain(grain, pixelWidth, pixelHeight);
        hasGrain = true;
      }
      renderFibers = prepareFibers(fiberCanvas, width, height, pixelWidth, pixelHeight);
      renderFibers?.();
    };
    const recolor = () => renderFibers?.();
    let resizeTimer: ReturnType<typeof setTimeout>;
    const resize = () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(prepare, 120);
    };
    let scheme = document.documentElement.dataset.colorScheme;
    const recolorOnSchemeChange = () => {
      const nextScheme = document.documentElement.dataset.colorScheme;
      if (nextScheme === scheme) return;
      scheme = nextScheme;
      recolor();
    };

    prepare();
    window.addEventListener('resize', resize);
    window.addEventListener(paletteChangeEvent, recolor);
    window.addEventListener(colorModeChangeEvent, recolorOnSchemeChange);
    return () => {
      clearTimeout(resizeTimer);
      window.removeEventListener('resize', resize);
      window.removeEventListener(paletteChangeEvent, recolor);
      window.removeEventListener(colorModeChangeEvent, recolorOnSchemeChange);
    };
  }, []);

  return (
    <div className="paper-background" aria-hidden="true">
      <canvas ref={grainRef} className="absolute inset-0 h-full w-full" />
      <canvas ref={fiberCanvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
