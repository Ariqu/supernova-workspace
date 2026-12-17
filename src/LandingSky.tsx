import { useEffect, useRef } from "react";

// The horizon sits just above the product window. Render only on resize.
function paint(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d", { alpha: false });
  const w = canvas.clientWidth,
    h = canvas.clientHeight;
  if (!ctx || !w || !h) return;
  const d = Math.min(window.devicePixelRatio || 1, 2, 2800 / w);
  canvas.width = Math.round(w * d);
  canvas.height = Math.round(h * d);
  ctx.scale(d, d);
  const cx = w / 2,
    cy =
      h - parseFloat(getComputedStyle(canvas).getPropertyValue("--sky-tail"));
  const radius = Math.max(625, w * 1.24);
  let seed = 3814;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const field = Float32Array.from({ length: 256 * 256 }, random);
  function noise(x: number, y: number) {
    const i = Math.floor(x),
      j = Math.floor(y);
    const a = x - i,
      b = y - j,
      ax = a * a * (3 - 2 * a),
      by = b * b * (3 - 2 * b);
    const left = i & 255,
      right = (i + 1) & 255,
      up = (j & 255) << 8,
      down = ((j + 1) & 255) << 8;
    return (
      (field[up + left] * (1 - ax) + field[up + right] * ax) * (1 - by) +
      (field[down + left] * (1 - ax) + field[down + right] * ax) * by
    );
  }
  // Draw low frequency light separately from the crisp rim and points of light.
  const layer = document.createElement("canvas");
  const step = Math.max(1, w / 960);
  layer.width = Math.ceil(w / step);
  layer.height = Math.ceil(h / step);
  const air = layer.getContext("2d");
  if (!air) return;
  const pixels = air.createImageData(layer.width, layer.height);
  const data = pixels.data;
  const falloff = Math.min(1.3, cy / 480);
  const horizon = (x: number) =>
    cy + radius - Math.sqrt(radius * radius - (x - cx) * (x - cx));
  for (let i = 0; i < layer.width; i++) {
    const x = i * step,
      edge = horizon(x),
      u = (x - cx) / w,
      near = Math.exp(-9 * u * u);
    for (let j = 0; j < layer.height; j++) {
      const y = j * step,
        above = (edge - y) / falloff;
      const z = (j * layer.width + i) * 4;
      const grain = (random() - 0.5) * 3;
      let r = 5,
        g = 6,
        b = 11;
      if (above > 0) {
        const t = x / 140,
          k = (above + u * 100) / 66;
        const fog =
          noise(t, k) * 0.54 +
          noise(t * 2.7, k * 2.7) * 0.25 +
          noise(t * 6, k * 6) * 0.14 +
          noise(t * 13, k * 13) * 0.07;
        const cloud = Math.max(0, fog - 0.28);
        const light = Math.exp(-above / 106) * (0.48 + 0.62 * near);
        const haze = light * (0.57 + cloud * 1.35);
        const band = Math.exp(-above / 25) * (0.5 + near * 0.5);
        const far = Math.exp(-above / 246);
        const blue = Math.max(0, u * 1.65);
        r += far * 10 + haze * (80 - blue * 43) + band * 72;
        g += far * 9 + haze * (56 + blue * 22) + band * 70;
        b += far * 26 + haze * 169 + band * 97;
      } else {
        const lower = Math.exp(above / 55) * (0.42 + 0.65 * near);
        const glow = Math.exp(above / 11);
        r += lower * 34 + glow * 65;
        g += lower * 23 + glow * 50;
        b += lower * 80 + glow * 88;
      }
      data[z] = r + grain;
      data[z + 1] = g + grain;
      data[z + 2] = b + grain;
      data[z + 3] = 255;
    }
  }
  air.putImageData(pixels, 0, 0);
  ctx.drawImage(layer, 0, 0, w, h);
  ctx.globalCompositeOperation = "lighter";
  function halo(x: number, y: number, rx: number, ry: number, color: string) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(rx, ry);
    const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
  for (let i = 0; i < (w * cy) / 595; i++) {
    const x = random() * w,
      y = random() * (cy + 120);
    if (y >= horizon(x) - 3) continue;
    const opacity =
      (0.11 + random() ** 3 * 0.71) *
      (Math.abs(x - cx) < Math.min(300, w * 0.38) ? 0.46 : 1);
    const r = 0.2 + random() ** 6 * 0.84;
    ctx.fillStyle = "rgba(215,218,250," + opacity + ")";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    if (r > 0.9 && opacity > 0.46) halo(x, y, 4, 4, "#9f9fff3b");
  }
  for (const [a, b, size] of [
    [0.073, 0.63, 4],
    [0.188, 0.38, 3],
    [0.279, 0.8, 2],
    [0.847, 0.55, 4],
    [0.905, 0.28, 2.5],
    [0.744, 0.26, 2],
  ]) {
    const x = w * a,
      y = cy * b;
    halo(x, y, 9, 9, "#a397ff55");
    halo(x, y, 1, size * 1.6, "#d4cfff");
    halo(x, y, size, 1, "#e1e4ff");
  }
  ctx.beginPath();
  ctx.arc(cx, cy + radius, radius, Math.PI, 2 * Math.PI);
  for (const [width, color] of [
    [10, "#6e75ff29"],
    [4, "#9094ff57"],
    [1.4, "#d2dbffcc"],
  ] as const) {
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.stroke();
  }
  halo(cx, cy, Math.min(w * 0.45, 560), 81, "#8b7ef787");
  halo(cx, cy, Math.min(w * 0.34, 390), 29, "#ecadfdba");
  halo(cx, cy, Math.min(w * 0.24, 235), 9, "#ffefdf");
  halo(cx, cy, Math.min(w * 0.4, 450), 1.5, "#f8e6ff");
  halo(cx, cy, 58, 27, "#ffd9fcbd");
  halo(cx, cy, 2, 50, "#f7d8ff6b");
}

export function LandingSky() {
  const sky = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = sky.current;
    let frame = 0;
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => paint(canvas));
    });
    observer.observe(canvas);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);
  return <canvas ref={sky} className="landing-sky" aria-hidden="true" />;
}
