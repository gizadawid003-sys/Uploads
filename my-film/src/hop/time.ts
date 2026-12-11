import { useCurrentFrame, useVideoConfig } from "remotion";

// The whole timeline is authored in 30 fps "beats" (see timeline.ts).
// The video renders at 60 fps: this converts the real frame into a
// fractional timeline frame, so every animation gets twice the samples.
export const BASE_FPS = 30;

export const useT = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (frame * BASE_FPS) / fps;
};

// Convert a timeline frame to a real video frame (for <Sequence from>).
export const toReal = (t: number, fps: number) => Math.round((t * fps) / BASE_FPS);
