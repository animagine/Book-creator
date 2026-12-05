/**
 * The page-turn shader. Each page is a flat strip hinged at the spine (x = 0). Instead of
 * simulating paper, every vertex is placed on a circular arc: the page leaves the spine at
 * `uAngle` and bends by `uCurl` radians across its width. Closed-form maths, so it's cheap
 * enough to run on any phone GPU.
 */

export const pageVertexShader = /* glsl */ `
  uniform float uAngle;  // 0 = flat on the right, PI = flat on the left
  uniform float uCurl;   // extra bend across the page, in radians
  uniform float uWidth;  // page width in scene units
  uniform float uLift;   // stacking offset so pages don't z-fight

  varying vec2 vUv;
  varying float vShade;

  void main() {
    vUv = uv;
    float s = position.x;                 // distance from the spine, 0..uWidth
    float k = uCurl / uWidth;             // curvature
    float a = uAngle + k * s;             // local angle at this vertex
    vec3 p = vec3(0.0, position.y, uLift);

    if (abs(k) < 1e-4) {
      p.x = cos(uAngle) * s;
      p.z += sin(uAngle) * s;
    } else {
      // Integral of (cos a, sin a) along the arc.
      p.x = (sin(a) - sin(uAngle)) / k;
      p.z += (cos(uAngle) - cos(a)) / k;
    }

    // Light from above: pages facing the camera are bright, tilted ones darker.
    vShade = 0.72 + 0.28 * abs(cos(a));
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

export const pageFragmentShader = /* glsl */ `
  uniform sampler2D uFront;
  uniform sampler2D uBack;

  varying vec2 vUv;
  varying float vShade;

  void main() {
    // The back of a leaf is seen mirrored, so flip its horizontal texture coordinate.
    vec4 color = gl_FrontFacing
      ? texture2D(uFront, vUv)
      : texture2D(uBack, vec2(1.0 - vUv.x, vUv.y));
    // Soft shadow along the spine so the two open pages read as a gutter, not one sheet.
    float gutter = mix(0.82, 1.0, smoothstep(0.0, 0.07, vUv.x));
    gl_FragColor = vec4(color.rgb * vShade * gutter, 1.0);
    #include <colorspace_fragment>
  }
`;
