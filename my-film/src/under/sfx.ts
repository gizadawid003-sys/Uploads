import { AWAY, BOW, CAMERA, CLOSE, COLD, FOUND, GRAB, HANG, HELP, LOWER, NEVER, NG, OFF, PAY, RIBBON, SNAP, TAPE, TAPEON, TORCH, TOUCH, TRAP, TUG2, WIDE } from "./timeline";
export const SFX_LIST: [number, string, number][] = [
  [0, "fur", 1.0], [0.12, "grab", 0.8], [GRAB, "drag", 1.2], [GRAB + 0.02, "gasp", 0.35], [TUG2, "drag", 1.0], [TUG2, "grab", 0.8],
  [TRAP + 0.06, "ratchet", 0.8], [TRAP + 0.6, "fur", 0.8], [SNAP, "snap", 2.0], [SNAP + 0.2, "drag", 0.5],
  [BOW, "birds", 0.4], [RIBBON, "pop", 1.0], [RIBBON + 0.05, "ding", 0.7], [RIBBON + 0.75, "huh", 0.9],
  [TORCH + 0.05, "drop", 0.8], [TORCH + 0.35, "click", 1.4], [FOUND + 0.3, "blink", 0.8], [FOUND + 0.56, "blink", 0.7], [AWAY + 0.05, "shy", 0.5], [AWAY + 0.2, "fur", 0.5],
  [TAPE + 0.06, "rip", 1.0], [TAPE + 0.42, "rip", 1.0], [TAPE + 0.78, "rip", 1.0], [TAPE + 1.14, "rip", 1.0], [TAPE + 1.48, "pat", 0.7], [HELP, "fur", 0.8], [HELP + 0.4, "boop", 1.2], [HELP + 0.56, "drag", 0.7],
  [CAMERA + 0.05, "beep", 0.8], [CAMERA + 0.62, "tap", 1.4], [TAPEON, "glitch", 0.9], [TAPEON, "hiss", 0.6],
  [TAPEON + 0.12, "clothlong", 1.0], [TAPEON + 0.72, "squeak", 0.5], [TAPEON + 0.85, "chatter", 0.8], [TAPEON + 1.35, "creep", 1.1], [TAPEON + 2.5, "cloth", 0.7], [TAPEON + 2.85, "clothlong", 0.9],
  [TAPEON + 3.6, "cloth", 0.7], [TAPEON + 4.14, "pat", 1.3], [TAPEON + 4.41, "pat", 1.3], [TAPEON + 4.6, "squeak", 0.7],
  ...[0, 1, 2].flatMap((i): [number, string, number][] => [[NEVER + i * NG - 0.02, "rew", 0.5], [NEVER + i * NG, "glitch", 0.45], [NEVER + i * NG + 0.1, "cloth", 0.5], [NEVER + i * NG + 0.45, "pat", 0.9]]),
  [COLD, "click", 0.9], [COLD + 0.95, "sniff", 0.7],
  [PAY, "click", 1.2], [LOWER + 0.05, "clothlong", 0.8], [LOWER + 0.8, "fur", 0.6], [LOWER + 0.9, "cloth", 0.7], [HANG + 0.1, "cloth", 0.3],
  [CLOSE + 0.1, "fur", 0.6], [TOUCH, "touch", 0.9], [TOUCH + 0.3, "fur", 0.5], [WIDE + 0.15, "purr", 0.9], [OFF, "click", 1.8],
];
