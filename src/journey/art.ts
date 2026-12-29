import { CanvasTexture, SRGBColorSpace } from "three";
import { care, pad } from "./story";

export function randomSource(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function surface(w: number, h: number) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  return canvas.getContext("2d")!;
}

export function lettering(lines: string[], index?: number) {
  const heading = index === undefined;
  const c = surface(1536, heading ? 1024 : 932);
  const { width, height } = c.canvas;
  c.fillStyle = "white";
  c.textAlign = heading ? "left" : "center";
  c.font = heading ? "700 276px Orbitron" : "700 95px Orbitron";
  c.letterSpacing = heading ? "-9px" : "5px";
  const scale = Math.min(
    1,
    (width * (heading ? 0.98 : 0.83)) / Math.max(...lines.map((s) => c.measureText(s).width)),
  );
  c.save();
  c.scale(scale, 1);
  lines.forEach((s, i) =>
    c.fillText(
      s,
      heading ? 10 : (width * 0.5) / scale,
      heading ? 294 + i * 310 : height * 0.54 + (i - (lines.length - 1) * 0.5) * 118,
    ),
  );
  c.restore();
  if (!heading) {
    c.font = '400 23px "Space Mono"';
    c.fillText(pad(index + 1) + "   /   " + pad(care.length), width / 2, 128);
    c.beginPath();
    c.arc(width / 2, height - 128, 43, 0, 2 * Math.PI);
    c.strokeStyle = "#ffffffcc";
    c.lineWidth = 2;
    c.moveTo(754, height - 114);
    c.lineTo(782, height - 142);
    c.moveTo(755, height - 142);
    c.lineTo(782, height - 142);
    c.lineTo(782, height - 115);
    c.stroke();
  }
  const tex = new CanvasTexture(c.canvas);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

// Seeded miniature worlds. Each terrain uses midpoint displacement with progressively
// finer ridgelines. The water samples the finished scene one scanline at a time.
export function landscape(index: number) {
  const w = 990,
    h = 600;
  const c = surface(w, h);
  const rnd = randomSource(432 + index);
  const { color, second } = care[index];
  const sky = c.createLinearGradient(0, 0, 0, h * 0.77);
  sky.addColorStop(0, "#03071e");
  sky.addColorStop(0.34, second + "c9");
  sky.addColorStop(0.78, color);
  sky.addColorStop(1, "#fff3cd");
  c.fillStyle = "#090b22";
  c.fillRect(0, 0, w, h);
  c.fillStyle = sky;
  c.fillRect(0, 0, w, h);
  function halo(x: number, y: number, r: number, col: string) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, col);
    g.addColorStop(1, col.slice(0, 7) + "00");
    c.fillStyle = g;
    c.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  c.globalCompositeOperation = "screen";
  for (let j = 0; j < 1600; j++) {
    const x = rnd() * w,
      y = 320 - x * 0.32 + 68 * Math.sin(x * 0.008 + index) + (rnd() + rnd() - 1) * 180;
    halo(x, y, 2 + rnd() ** 3 * 61, (j % 2 ? color : second) + "18");
  }
  for (let j = 0; j < 1350; j++) {
    const x = rnd() * w,
      y = rnd() * h * 0.62;
    c.fillStyle = "rgba(255,255,255," + rnd() * 0.82 + ")";
    c.fillRect(x, y, rnd() * 2, 1.4);
    if (j % 37 === 0) halo(x, y, 9, "#ffffff8a");
  }
  c.globalCompositeOperation = "source-over";
  const x = [0.72, 0.34, 0.56, 0.73, 0.49, 0.28, 0.66, 0.4][index] * w;
  const y = [184, 303, 148, 212, 322, 206, 269, 155][index];
  const radius = [115, 209, 61, 156, 184, 97, 172, 87][index];
  halo(x, y, radius * 2.2, color);
  halo(x, y, radius * 1.38, "#fffceb");
  const planet = c.createLinearGradient(x - radius, y - radius, x + radius * 0.7, y + radius);
  planet.addColorStop(0, index % 3 === 0 ? "#10102c" : "#fffcea");
  planet.addColorStop(0.74, index % 3 === 0 ? "#171836" : color);
  planet.addColorStop(1, second + "99");
  c.beginPath();
  c.arc(x, y, radius, 0, 2 * Math.PI);
  c.fillStyle = planet;
  c.fill();
  c.strokeStyle = "#fffaff";
  c.lineWidth = 1.7;
  c.stroke();
  if (index % 2 === 0) {
    for (let j = 0; j < 22; j++) {
      c.beginPath();
      c.ellipse(x, y, radius * (1.4 + j * 0.023), radius * 0.22, -0.37, 0, Math.PI);
      c.strokeStyle = "#fffefe44";
      c.lineWidth = rnd() * 1.5;
      c.stroke();
    }
  }
  const horizon = [440, 510, 430, 482, 451, 427, 470, 441][index];
  for (let k = 0; k < 8; k++) {
    const ridge: number[] = [];
    function displace(l: number, r: number, a: number, b: number, rough: number) {
      if (r - l <= 1) {
        ridge[l] = a;
        return;
      }
      const mid = (l + r) >> 1,
        m = (a + b) / 2 + rough * (rnd() - 0.5);
      displace(l, mid, a, m, rough * 0.59);
      displace(mid, r, m, b, rough * 0.59);
    }
    displace(0, w, 0, 0, 230 - k * 15);
    const far = horizon - 130 + k * 20;
    const slope = index % 3 === 2 ? 0.42 : 0.18;
    for (let i = 0; i < w; i++) {
      const yy = far + ridge[i] - slope * Math.abs(i - w * 0.5) + 26 * Math.sin(i * 0.008 + index + k);
      c.fillStyle = "rgba(3,6,27," + (0.24 + k * 0.083) + ")";
      c.fillRect(i, yy, 1, h);
      if (k > 4 && index % 2) {
        const r = rnd() * 13 * (k - 4);
        c.beginPath();
        c.moveTo(i, yy - r);
        c.lineTo(i - r * 0.14, yy + 7);
        c.lineTo(i + r * 0.14, yy + 7);
        c.fillStyle = "#070b23aa";
        c.fill();
      }
    }
    halo(x, far + 8, 210, color + "45");
  }
  for (let j = 0; j < h - horizon; j++) {
    const dx = (rnd() - 0.5) * (9 + j * 0.57);
    c.drawImage(c.canvas, 0, horizon - j * 2 - 1, w, 1, dx - 40, horizon + j, w + 80, 1);
    c.fillStyle = "rgba(0,5,27," + (0.1 + rnd() * 0.37) + ")";
    c.fillRect(0, horizon + j, w, 1);
    if (rnd() > 0.33) {
      c.fillStyle = color + "8c";
      c.fillRect(x + (rnd() - 0.5) * (70 + j), horizon + j, 2 + rnd() * 36, 1);
    }
  }
  const pixels = c.getImageData(0, 0, w, h);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const grain = (rnd() - 0.5) * 15;
    for (let j = 0; j < 3; j++) pixels.data[i + j] += grain;
  }
  c.putImageData(pixels, 0, 0);
  return new CanvasTexture(c.canvas);
}
