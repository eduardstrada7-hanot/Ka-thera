import { height, paintLandscape, width } from "./landscape";

self.onmessage = ({ data: index }: MessageEvent<number>) => {
  const canvas = new OffscreenCanvas(width, height);
  const pixels = paintLandscape(index, canvas.getContext("2d", { willReadFrequently: true })!);
  self.postMessage(pixels.buffer, { transfer: [pixels.buffer] });
};
