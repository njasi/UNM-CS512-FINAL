// The lights: a little white ambient light, and the spotlights.
// Used by the engine lights (dancer, floor) and by the TV pass, so everything is lit the same.
import { rotateY, transformPoint } from "../transforms";

export const FLOOR_Y = -4.4;          // the floor: the cylinder dancer's feet are about this far below its torso
const FEET = [0, FLOOR_Y, 0];
const HEAD = [0, 2.5, 0];             // the cylinder dancer's head, standing still

export const AMBIENT = 0.5;           // ambient light intensity (white); each material's ka is multiplied by it (0.2 x 0.5 = 0.1)

// The floor lights (red, green, blue) sit on this matrix: every frame their positions and targets are
// multiplied by it, so changing it moves them. Animate it in update() in ../index.js.
// It starts as a 20 degree turn about the y axis (the dancer's vertical axis), counterclockwise seen from
// above; rotateY is HW6's, from ../transforms.js.
export const FLOOR_LIGHTS = { matrix: rotateY(20 * Math.PI / 180) };

// A point on the floor `distance` past the feet, seen from a light at `position`. Aiming the floor lights
// past the feet spreads their pools out (less overlap) and tips their cones up onto the head.
function pastFeet(position, distance) {
  const dx = FEET[0] - position[0], dz = FEET[2] - position[2];
  const length = Math.hypot(dx, dz);
  return [FEET[0] + distance * dx / length, FLOOR_Y, FEET[2] + distance * dz / length];
}
const AIM_PAST = 2.5;   // how far past the feet the floor lights aim

// Each spotlight: where it is, what it points at, its color, intensity (brightness; 1 = the color as is),
// cutoff (radians from the middle of the cone to its edge) and softness (how much of the cone, from the
// edge in, fades out: 0 = hard edge, 1 = fades all the way from the middle).
// floor: true puts it on FLOOR_LIGHTS.matrix.
export const SPOTLIGHTS = [
  // three point lighting, pure red, green and blue, high up and aimed a little past the feet,
  // so where they overlap on the floor they add up to white
  { position: [-10.8, 10, 10.8], floor: true, target: pastFeet([-10.8, 10, 10.8], AIM_PAST), color: [1, 0, 0], intensity: 2.5, cutoff: 0.3, softness: 0.3 },   // key (front left)
  { position: [10.8, 10, 10.8],  floor: true, target: pastFeet([10.8, 10, 10.8], AIM_PAST),  color: [0, 1, 0], intensity: 2.5, cutoff: 0.3, softness: 0.3 },   // fill (front right)
  { position: [0, 14, -7.2],     floor: true, target: pastFeet([0, 14, -7.2], AIM_PAST),     color: [0, 0, 1], intensity: 2.5, cutoff: 0.3, softness: 0.3 },   // back (behind, higher)

  // white, on the floor at the front of the platform (the side toward the screen), pointing up at the head;
  // narrow and soft
  { position: [0, FLOOR_Y + 0.1, 8], target: HEAD, color: [1, 1, 1], intensity: 0.75, cutoff: 0.3, softness: 1 },
];

// Where a spotlight is this frame: the floor lights through FLOOR_LIGHTS.matrix, the others where they are
export function spotPosition(spot) {
  return spot.floor ? transformPoint(FLOOR_LIGHTS.matrix, spot.position) : spot.position;
}

// What a spotlight points at this frame, the same way
export function spotTarget(spot) {
  return spot.floor ? transformPoint(FLOOR_LIGHTS.matrix, spot.target) : spot.target;
}
