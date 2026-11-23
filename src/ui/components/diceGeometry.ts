type Vector = readonly [number, number, number];

export const DICE_TUMBLE_MS = 540;
export const DICE_LANDING_PROGRESS = 0.72;
export const DEFAULT_DICE_FACE = 6;

export const PIP_LAYOUTS: Record<number, ReadonlyArray<readonly [number, number]>> = {
  1: [[1, 1]],
  2: [[0, 0], [2, 2]],
  3: [[0, 0], [1, 1], [2, 2]],
  4: [[0, 0], [0, 2], [2, 0], [2, 2]],
  5: [[0, 0], [0, 2], [1, 1], [2, 0], [2, 2]],
  6: [[0, 0], [0, 2], [1, 0], [1, 2], [2, 0], [2, 2]],
};

const HALF_TURN = Math.PI;
const QUARTER_TURN = HALF_TURN / 2;
const FULL_TURN = 2 * HALF_TURN;
const CAMERA_DISTANCE = 6;
const FACE_ORIENTATIONS: Record<number, readonly [number, number]> = {
  1: [0, 0],
  2: [QUARTER_TURN, 0],
  3: [0, QUARTER_TURN],
  4: [0, -QUARTER_TURN],
  5: [-QUARTER_TURN, 0],
  6: [HALF_TURN, 0],
};

function rotation(pitch: number, yaw: number, roll = 0) {
  const sinX = Math.sin(pitch);
  const cosX = Math.cos(pitch);
  const sinY = Math.sin(yaw);
  const cosY = Math.cos(yaw);
  const sinZ = Math.sin(roll);
  const cosZ = Math.cos(roll);

  return ([x, y, z]: Vector): Vector => {
    const rotatedY = y * cosX - z * sinX;
    const pitchZ = y * sinX + z * cosX;
    const rotatedX = x * cosY + pitchZ * sinY;
    return [
      rotatedX * cosZ - rotatedY * sinZ,
      rotatedX * sinZ + rotatedY * cosZ,
      pitchZ * cosY - x * sinY,
    ];
  };
}

// Orient each numbered face so that turning it toward the camera also brings
// its pip layout upright. Opposite faces add up to seven.
const faces = Object.entries(FACE_ORIENTATIONS).map(([value, [pitch, yaw]]) => {
  const number = Number(value);
  const placeOnCube = rotation(-pitch, -yaw);
  return {
    number,
    normal: placeOnCube([0, 0, 1]),
    corners: ([[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]] as Vector[]).map(placeOnCube),
    pips: PIP_LAYOUTS[number].map(([row, col]) =>
      Array.from({ length: 12 }, (_, index) => {
        const angle = index * FULL_TURN / 12;
        return placeOnCube([
          (col - 1) * (16 / 30) + Math.cos(angle) * 0.16,
          (row - 1) * (16 / 30) + Math.sin(angle) * 0.16,
          1,
        ]);
      })
    ),
  };
});

export function getDiceRollFrame(previous: number, result: number, progress: number) {
  const [startPitch, startYaw] = FACE_ORIENTATIONS[previous];
  const [endPitch, endYaw] = FACE_ORIENTATIONS[result];
  // Lift briefly before the spin, then ease toward the exact face orientation.
  const spinTime = Math.min(1, Math.max(0, (progress - 0.055) / 0.945));
  const rotationProgress = 1 - (1 - spinTime) ** 2.6;
  const rotate = rotation(
    startPitch + (endPitch + 3 * FULL_TURN - startPitch) * rotationProgress,
    startYaw + (endYaw - FULL_TURN - startYaw) * rotationProgress,
    FULL_TURN * rotationProgress,
  );
  const lift = progress < DICE_LANDING_PROGRESS
    ? 0.62 * Math.sin(Math.PI * progress / DICE_LANDING_PROGRESS)
    : 0.13 * Math.sin(Math.PI * (progress - DICE_LANDING_PROGRESS) / (1 - DICE_LANDING_PROGRESS));
  const drift = progress < 1 ? 0.28 * Math.sin(Math.PI * progress) : 0;

  const project = (point: Vector): string => {
    const [x, y, z] = rotate(point);
    // An upright front face projects to [0, 60] at both ends of the roll.
    const scale = 30 * (CAMERA_DISTANCE - 1) / (CAMERA_DISTANCE - z);
    return `${(30 + (x - drift) * scale).toFixed(2)},${(30 + (y - lift) * scale).toFixed(2)}`;
  };

  return {
    lift,
    drift,
    faces: faces.flatMap(({ number, normal, corners, pips }) => {
      const [x, y, z] = rotate(normal);
      // A face is visible when its normal points toward the camera.
      if (z * CAMERA_DISTANCE <= 1) return [];
      return [{
        number,
        points: corners.map(project).join(' '),
        pips: pips.map((pip) => pip.map(project).join(' ')),
        shade: -0.35 * x - 0.45 * y + 0.82 * z - 0.82,
      }];
    }),
  };
}
