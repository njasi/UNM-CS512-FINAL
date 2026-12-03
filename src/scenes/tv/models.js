// From HW6 models.js: the three models the TVs use, with export added

export function createTvScreen(widthRes, heightRes, screenWidth, screenHeight, curvatureRadius) {
  const positions = [], normals = [], tangents = [], texCoords = [], indices = [];
  
  // Angular spread of the screen based on its physical size and curvature radius
  const maxAngleX = screenWidth / curvatureRadius;
  const maxAngleY = screenHeight / curvatureRadius;

  for (let yIndex = 0; yIndex <= heightRes; yIndex++) {
    for (let xIndex = 0; xIndex <= widthRes; xIndex++) {
      const u = xIndex / widthRes;
      const v = yIndex / heightRes;

      // Map UV to angles centered at 0
      const theta = (u - 0.5) * maxAngleX; // horizontal angle
      const phi = (v - 0.5) * maxAngleY;   // vertical angle

      // Spherical patch equations (curves edge-to-edge with no flat margins)
      const x = curvatureRadius * Math.sin(theta);
      const y = curvatureRadius * Math.sin(phi);
      const z = curvatureRadius * (Math.cos(theta) * Math.cos(phi) - 1);

      positions.push(x, y, z);
      texCoords.push(u, v);

      // Normals pointing outward from the curvature center
      const nx = Math.sin(theta);
      const ny = Math.sin(phi);
      const nz = Math.cos(theta) * Math.cos(phi);
      normals.push(nx, ny, nz);

      // Tangent vector along the U direction
      const tx = Math.cos(theta);
      const ty = 0;
      const tz = -Math.sin(theta);
      const tLen = Math.sqrt(tx * tx + tz * tz);
      tangents.push(tx / tLen, ty / tLen, tz / tLen);
    }
  }

  for (let yIndex = 0; yIndex < heightRes; yIndex++) {
    for (let xIndex = 0; xIndex < widthRes; xIndex++) {
      const a = yIndex * (widthRes + 1) + xIndex;
      const b = a + widthRes + 1;
      indices.push(a, a + 1, b,    b, a + 1, b + 1);
    }
  }

  return {
    positions: new Float32Array(positions),
    normals: new Float32Array(normals),
    tangents: new Float32Array(tangents),
    texCoords: new Float32Array(texCoords),
    indices: new Uint16Array(indices)
  };
}

export function createOpenCube() {
  const positions = new Float32Array([
     1, -1, -1,  -1, -1, -1,  -1,  1, -1,   1,  1, -1,   // back
    -1,  1,  1,   1,  1,  1,   1,  1, -1,  -1,  1, -1,   // top
    -1, -1, -1,   1, -1, -1,   1, -1,  1,  -1, -1,  1,   // bottom
     1, -1,  1,   1, -1, -1,   1,  1, -1,   1,  1,  1,   // right
    -1, -1, -1,  -1, -1,  1,  -1,  1,  1,  -1,  1, -1    // left
  ]);
  const faceNormals = [[0, 0, -1], [0, 1, 0], [0, -1, 0], [1, 0, 0], [-1, 0, 0]];
  const normals = new Float32Array(faceNormals.flatMap(n => [...n, ...n, ...n, ...n]));

  // Tangent; bitangent = cross(N, T)
  const faceTangents = [[-1, 0, 0], [1, 0, 0], [1, 0, 0], [0, 0, -1], [0, 0, 1]];
  const tangents = new Float32Array(faceTangents.flatMap(t => [...t, ...t, ...t, ...t]));

  const texCoords = new Float32Array(faceNormals.flatMap(() => [0, 0, 1, 0, 1, 1, 0, 1]));

  const indices = new Uint16Array([
     0,  1,  2,   0,  2,  3,   // back
     4,  5,  6,   4,  6,  7,   // top
     8,  9, 10,   8, 10, 11,   // bottom
    12, 13, 14,  12, 14, 15,   // right
    16, 17, 18,  16, 18, 19    // left
  ]);
  return { positions, normals, tangents, texCoords, indices };
}

export function createPlane() {
  const positions = new Float32Array([
    -0.5, -0.5, 0,   0.5, -0.5, 0,   0.5, 0.5, 0,   -0.5, 0.5, 0
  ]);
  const normals = new Float32Array([0, 0, 1,  0, 0, 1,  0, 0, 1,  0, 0, 1]);
  const tangents = new Float32Array([1, 0, 0,  1, 0, 0,  1, 0, 0,  1, 0, 0]);
  const texCoords = new Float32Array([0, 0,  1, 0,  1, 1,  0, 1]);
  const indices = new Uint16Array([0, 1, 2,  0, 2, 3]);
  return { positions, normals, tangents, texCoords, indices };
}

