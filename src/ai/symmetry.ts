/**
 * The 192 rearrangements of the 4x4x4 cells that turn every winning line into
 * a winning line. Beyond rotations and reflections, they include swapping the
 * inner and outer coordinates, which exchanges the centre with the corners.
 */
export const CUBE4_SYMMETRIES: readonly Uint8Array[] = buildSymmetries();

function buildSymmetries(): Uint8Array[] {
  const axisOrders = [
    [0, 1, 2],
    [0, 2, 1],
    [1, 0, 2],
    [1, 2, 0],
    [2, 0, 1],
    [2, 1, 0],
  ];
  const valueOrders = [
    [0, 1, 2, 3],
    [1, 0, 3, 2],
    [0, 2, 1, 3],
    [1, 3, 0, 2],
  ];
  const symmetries: Uint8Array[] = [];
  for (const axes of axisOrders) {
    for (const values of valueOrders) {
      for (let mirrored = 0; mirrored < 8; mirrored++) {
        symmetries.push(
          Uint8Array.from({ length: 64 }, (_, cell) => {
            const from = [cell & 3, (cell >> 2) & 3, cell >> 4];
            const [x, y, z] = axes.map((axis, i) => {
              const value = values[from[axis]];
              return (mirrored >> i) & 1 ? 3 - value : value;
            });
            return x + y * 4 + z * 16;
          }),
        );
      }
    }
  }
  return symmetries;
}
