/**
 * Landmark normalisation and drawing constants.
 *
 * IMPORTANT: normaliseHandLandmarks must produce identical output to
 * backend/ml/normalisation.py. If you change one, change both.
 */

// ── Normalisation ──────────────────────────────────────────────────

/**
 * Normalise 21 hand landmarks (63 floats) for classification.
 *
 * 1. Centre on wrist (landmark 0 becomes origin)
 * 2. Scale by bounding-box diagonal (removes size variance)
 */
export function normaliseHandLandmarks(landmarks: number[]): number[] {
  if (landmarks.length !== 63) {
    throw new Error(`Expected 63 landmark values, got ${landmarks.length}`);
  }

  // Reshape to 21×3
  const coords: [number, number, number][] = [];
  for (let i = 0; i < 21; i++) {
    coords.push([landmarks[i * 3], landmarks[i * 3 + 1], landmarks[i * 3 + 2]]);
  }

  // Centre on wrist (landmark 0)
  const [wx, wy, wz] = coords[0];
  for (let i = 0; i < 21; i++) {
    coords[i][0] -= wx;
    coords[i][1] -= wy;
    coords[i][2] -= wz;
  }

  // Bounding box diagonal
  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
  for (const [x, y, z] of coords) {
    minX = Math.min(minX, x); minY = Math.min(minY, y); minZ = Math.min(minZ, z);
    maxX = Math.max(maxX, x); maxY = Math.max(maxY, y); maxZ = Math.max(maxZ, z);
  }
  const bboxDiag = Math.sqrt(
    (maxX - minX) ** 2 + (maxY - minY) ** 2 + (maxZ - minZ) ** 2,
  );

  // Scale by diagonal
  if (bboxDiag > 0) {
    for (let i = 0; i < 21; i++) {
      coords[i][0] /= bboxDiag;
      coords[i][1] /= bboxDiag;
      coords[i][2] /= bboxDiag;
    }
  }

  // Flatten back
  const result: number[] = [];
  for (const [x, y, z] of coords) {
    result.push(x, y, z);
  }
  return result;
}

// ── Word mode: combine hand + pose landmarks ──────────────────────

/**
 * Combine left hand, pose, and right hand world landmarks into a single
 * 225-float vector matching the training data order:
 *   left_hand (21×3=63) + pose (33×3=99) + right_hand (21×3=63) = 225
 *
 * Missing landmarks (e.g. no left hand) are filled with zeros.
 */
export function combineHolisticLandmarks(
  leftHandFlat: number[] | null,
  poseLandmarksFlat: number[] | null,
  rightHandFlat: number[] | null,
): number[] {
  const result = new Array(225).fill(0);

  // Left hand: indices 0-62 (21 landmarks × 3)
  if (leftHandFlat && leftHandFlat.length === 63) {
    for (let i = 0; i < 63; i++) result[i] = leftHandFlat[i];
  }

  // Pose: indices 63-161 (33 landmarks × 3)
  if (poseLandmarksFlat && poseLandmarksFlat.length === 99) {
    for (let i = 0; i < 99; i++) result[63 + i] = poseLandmarksFlat[i];
  }

  // Right hand: indices 162-224 (21 landmarks × 3)
  if (rightHandFlat && rightHandFlat.length === 63) {
    for (let i = 0; i < 63; i++) result[162 + i] = rightHandFlat[i];
  }

  return result;
}

// ── Drawing constants ──────────────────────────────────────────────

/** Finger-specific landmark colours (per spec: thumb=red, index=orange, etc.) */
export const FINGER_COLORS: Record<string, string> = {
  wrist: "#FFFFFF",
  thumb: "#F87171",    // red
  index: "#FB923C",    // orange
  middle: "#FBBF24",   // yellow
  ring: "#34D399",     // green
  pinky: "#60A5FA",    // blue
};

/** Maps each landmark index (0-20) to its finger group for colouring. */
export const LANDMARK_FINGER: string[] = [
  "wrist",                          // 0
  "thumb", "thumb", "thumb", "thumb",  // 1-4
  "index", "index", "index", "index",  // 5-8
  "middle", "middle", "middle", "middle", // 9-12
  "ring", "ring", "ring", "ring",      // 13-16
  "pinky", "pinky", "pinky", "pinky",  // 17-20
];

/** Connections between landmarks for drawing lines (MediaPipe hand topology). */
export const HAND_CONNECTIONS: [number, number][] = [
  // Thumb
  [0, 1], [1, 2], [2, 3], [3, 4],
  // Index
  [0, 5], [5, 6], [6, 7], [7, 8],
  // Middle
  [0, 9], [9, 10], [10, 11], [11, 12],
  // Ring
  [0, 13], [13, 14], [14, 15], [15, 16],
  // Pinky
  [0, 17], [17, 18], [18, 19], [19, 20],
  // Palm
  [5, 9], [9, 13], [13, 17],
];

/** Radius of landmark dots in pixels. */
export const LANDMARK_RADIUS = 5;

/** Width of connection lines in pixels. */
export const CONNECTION_WIDTH = 2;
