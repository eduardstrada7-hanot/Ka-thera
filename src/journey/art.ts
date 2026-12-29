import { CanvasTexture, SRGBColorSpace, DataTexture, LinearFilter, LinearMipmapLinearFilter } from "three";
import { height, width, paintLandscape } from "./landscape";
import TerrainWorker from "./terrain.worker?worker&inline";
import { care, pad } from "./story";

function surface(w: number, h: number) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  return canvas.getContext("2d")!;
}

export function lettering(lines: string[], index: number) {
  const c = surface(1536, 932);
  const { width, height } = c.canvas;
  c.fillStyle = "white";
  c.textAlign = "center";
  c.font = "700 95px Orbitron";
  c.letterSpacing = "5px";
  const scale = Math.min(1, (width * 0.83) / Math.max(...lines.map((s) => c.measureText(s).width)));
  c.save();
  c.scale(scale, 1);
  lines.forEach((s, i) =>
    c.fillText(s, (width * 0.5) / scale, height * 0.54 + (i - (lines.length - 1) * 0.5) * 118),
  );
  c.restore();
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
  const tex = new CanvasTexture(c.canvas);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

// Request one panel at a time so a navigation change can reprioritize the queue.
// The worker is inlined so downloaded previews also work without a web server.
export function prepareLandscapes(
  next: () => number | undefined,
  accept: (index: number, texture: DataTexture) => void,
) {
  let worker: Worker | undefined;
  let task = 0;
  let index: number | undefined;
  function dispose() {
    worker?.terminate();
    worker = undefined;
    cancelAnimationFrame(task);
  }
  function receive(buffer: ArrayBuffer) {
    if (index === undefined) return;
    const tex = new DataTexture(new Uint8Array(buffer), width, height);
    tex.flipY = true;
    tex.magFilter = LinearFilter;
    tex.minFilter = LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    tex.needsUpdate = true;
    accept(index, tex);
    request();
  }
  function request() {
    index = next();
    if (index === undefined) return dispose();
    if (worker) return worker.postMessage(index);
    // Local file viewers may restrict workers or lack OffscreenCanvas.
    task = requestAnimationFrame(() => {
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const pixels = paintLandscape(index!, canvas.getContext("2d", { willReadFrequently: true })!);
      receive(pixels.buffer);
    });
  }
  if (typeof OffscreenCanvas !== "undefined" && typeof Worker !== "undefined") {
    try {
      worker = new TerrainWorker();
      worker.onmessage = ({ data }: MessageEvent<ArrayBuffer>) => receive(data);
      worker.onerror = (event) => {
        event.preventDefault();
        dispose();
        request();
      };
    } catch {
      // Use the same canvas fallback when a security policy blocks construction.
    }
  }
  request();
  return dispose;
}
