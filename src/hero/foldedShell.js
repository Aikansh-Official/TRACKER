import { BufferGeometry, Color, Float32BufferAttribute, MathUtils } from 'three';

const turn = 2 * Math.PI;
const angularSteps = 96;
const crossSteps = 42;
const porcelain = new Color('#f6f3f6');
const blush = new Color('#f6acd4');
const interior = new Color('#ed378c');
const seamShadow = new Color('#a48ca9');

// Each fold is a closed volume. A rounded cross-section turns the porcelain
// exterior into the pink underside without a hard material seam.
export function foldedShell({ low, high, phase, lift, bulge }) {
  const positions = [];
  const colors = [];
  const indices = [];
  const color = new Color();

  for (let column = 0; column <= angularSteps; column += 1) {
    const azimuth = column / angularSteps * turn;
    const wave = 0.23 * Math.sin(azimuth + phase) + 0.10 * Math.sin(2 * azimuth - 0.7);
    const curl = Math.pow(0.5 + 0.5 * Math.cos(azimuth - lift), 3);
    const from = low + (wave - 0.10 * curl) * (low < -1 ? 0.32 : 1);
    const to = high + (wave + 0.29 * curl) * (high > 1 ? 0.49 : 1);

    for (let row = 0; row <= crossSteps; row += 1) {
      const angle = row / crossSteps * turn;
      const u = (1 - Math.cos(angle)) * 0.5;
      const surface = Math.sin(angle);
      const latitude = MathUtils.lerp(from, to, u);
      const outer = 1.30 + 0.045 * Math.sin(3 * azimuth + phase) + 0.12 * curl * u;
      const cushion = (surface >= 0 ? bulge + 0.10 * curl : 0.105) * surface;
      const radius = outer + cushion + 0.065 * Math.sin(azimuth + 1.6);
      const twist = azimuth + 0.19 * Math.sin(2 * latitude) + 0.13 * u;
      const width = radius * Math.cos(latitude);
      positions.push(
        width * Math.cos(twist),
        radius * 1.03 * Math.sin(latitude),
        width * Math.sin(twist)
      );

      const pink = MathUtils.smoothstep(-surface, -0.06, 0.58);
      color.copy(porcelain).lerp(blush, 0.92 * pink);
      color.lerp(interior, 0.75 * pink * (0.35 + 0.65 * curl));
      const tuck = (1 - MathUtils.smoothstep(surface, 0, 0.7)) * (1 - pink);
      color.lerp(seamShadow, tuck * (0.22 + 0.31 * u));
      colors.push(color.r, color.g, color.b);
    }
  }

  for (let column = 0; column < angularSteps; column += 1) {
    for (let row = 0; row < crossSteps; row += 1) {
      const current = column * (crossSteps + 1) + row;
      const next = current + crossSteps + 1;
      indices.push(current, current + 1, next, next, current + 1, next + 1);
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  // Both parameters wrap. Share normals across the duplicated seam vertices.
  const normal = geometry.getAttribute('normal');
  function join(a, b) {
    const x = normal.getX(a) + normal.getX(b);
    const y = normal.getY(a) + normal.getY(b);
    const z = normal.getZ(a) + normal.getZ(b);
    const length = Math.hypot(x, y, z) || 1;
    normal.setXYZ(a, x / length, y / length, z / length);
    normal.setXYZ(b, x / length, y / length, z / length);
  }
  for (let column = 0; column <= angularSteps; column += 1) {
    const start = column * (crossSteps + 1);
    join(start, start + crossSteps);
  }
  for (let row = 0; row <= crossSteps; row += 1) join(row, angularSteps * (crossSteps + 1) + row);

  return geometry;
}
