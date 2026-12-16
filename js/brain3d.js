/* ============================================================
   ARKHÉ – Cérebro 3D do hero (Three.js r128, WebGL)
   - Malha procedural gerada em Web Worker (não trava a página)
   - Vidro azul translúcido, pulsos de luz, partículas e órbitas
   - Se o WebGL falhar, a imagem original continua visível
   ============================================================ */
(function () {
  'use strict';

  /* ---------- 1. Gerador da malha (roda no worker) ---------- */
  function makeBrainBuilder() {
    // ruído de Perlin 3D (determinístico)
    var perm = new Uint8Array(512), seed = 1337, i, j, t;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    var p = []; for (i = 0; i < 256; i++) p.push(i);
    for (i = 255; i > 0; i--) { j = (rnd() * (i + 1)) | 0; t = p[i]; p[i] = p[j]; p[j] = t; }
    for (i = 0; i < 512; i++) perm[i] = p[i & 255];
    function fade(x) { return x * x * x * (x * (x * 6 - 15) + 10); }
    function grad(h, x, y, z) {
      h &= 15; var u = h < 8 ? x : y, v = h < 4 ? y : (h === 12 || h === 14 ? x : z);
      return ((h & 1) ? -u : u) + ((h & 2) ? -v : v);
    }
    function noise(x, y, z) {
      var X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z);
      x -= X; y -= Y; z -= Z; X &= 255; Y &= 255; Z &= 255;
      var u = fade(x), v = fade(y), w = fade(z);
      var A = perm[X] + Y, AA = perm[A] + Z, AB = perm[A + 1] + Z, B = perm[X + 1] + Y, BA = perm[B] + Z, BB = perm[B + 1] + Z;
      function l(a, b, c) { return a + c * (b - a); }
      return l(l(l(grad(perm[AA], x, y, z), grad(perm[BA], x - 1, y, z), u),
                 l(grad(perm[AB], x, y - 1, z), grad(perm[BB], x - 1, y - 1, z), u), v),
               l(l(grad(perm[AA + 1], x, y, z - 1), grad(perm[BA + 1], x - 1, y, z - 1), u),
                 l(grad(perm[AB + 1], x, y - 1, z - 1), grad(perm[BB + 1], x - 1, y - 1, z - 1), u), v), w);
    }

    // SDF (negativo = dentro). Eixos: x lateral, y cima, z frente.
    function sdE(px, py, pz, cx, cy, cz, rx, ry, rz) {
      var qx = (px - cx) / rx, qy = (py - cy) / ry, qz = (pz - cz) / rz;
      var k0 = Math.sqrt(qx * qx + qy * qy + qz * qz);
      var k1 = Math.sqrt(qx * qx / (rx * rx) + qy * qy / (ry * ry) + qz * qz / (rz * rz));
      return k1 > 1e-6 ? k0 * (k0 - 1) / k1 : -Math.min(rx, ry, rz);
    }
    function smin(a, b, k) { var h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; }
    function smax(a, b, k) { return -smin(-a, -b, k); }
    function clamp(x, a, b) { return x < a ? a : (x > b ? b : x); }
    function sstep(a, b, x) { var t2 = clamp((x - a) / (b - a), 0, 1); return t2 * t2 * (3 - 2 * t2); }

    var SA = [0, -0.42, -0.32], SB = [0, -0.92, -0.48];
    function sdStem(px, py, pz) {
      var pax = px - SA[0], pay = py - SA[1], paz = pz - SA[2];
      var bax = SB[0] - SA[0], bay = SB[1] - SA[1], baz = SB[2] - SA[2];
      var h = clamp((pax * bax + pay * bay + paz * baz) / (bax * bax + bay * bay + baz * baz), 0, 1);
      var dx = pax - bax * h, dy = pay - bay * h, dz = paz - baz * h;
      return Math.sqrt(dx * dx + dy * dy + dz * dz) - (0.115 - 0.03 * h);
    }
    function cereb(px, py, pz) { return sdE(px, py, pz, 0, -0.50, -0.66, 0.48, 0.27, 0.31); }

    function base(px, py, pz) {
      var ax = Math.abs(px);
      var d = sdE(ax, py, pz, 0.31, 0.10, 0.02, 0.50, 0.66, 1.0);       // hemisférios (espelhados)
      d = smax(d, -(py + 0.40), 0.10);                                    // base achatada
      d = smin(d, sdE(ax, py, pz, 0.52, -0.31, 0.16, 0.25, 0.25, 0.56), 0.10); // lobo temporal
      d = smin(d, cereb(px, py, pz), 0.07);                               // cerebelo
      d = smin(d, sdStem(px, py, pz), 0.10);                              // tronco
      return d;
    }

    function grooves(px, py, pz) {
      var ax = Math.abs(px);
      var wx = noise(ax * 2.0 + 9.1, py * 2.0, pz * 2.0), wy = noise(ax * 2.0, py * 2.0 + 5.7, pz * 2.0), wz = noise(ax * 2.0 + 2.3, py * 2.0, pz * 2.0 + 8.8);
      var n1 = noise(ax * 4.1 + 1.7 + 0.55 * wx, py * 4.1 + 0.55 * wy, pz * 3.4 + 0.55 * wz);
      var g1 = Math.exp(-(n1 / 0.10) * (n1 / 0.10));
      var n2 = noise(ax * 8.6 + 4.1 + 0.3 * wy, py * 8.6 + 3.1 + 0.3 * wz, pz * 7.2 + 0.3 * wx);
      var g2 = Math.exp(-(n2 / 0.13) * (n2 / 0.13)) * (1 - g1);
      // sulco lateral (Sylvius)
      var ys = -0.10 + (0.45 - pz) * 0.30 + 0.05 * noise(pz * 2.2, py, ax * 2);
      var gs = Math.exp(-Math.pow((py - ys) / 0.032, 2)) * sstep(0.40, 0.58, ax);
      // sulco central
      var zc = 0.12 - 0.34 * py + 0.07 * noise(ax * 2.5, py * 2.5, 7.3);
      var gc = Math.exp(-Math.pow((pz - zc) / 0.026, 2)) * sstep(0.05, 0.30, py) * sstep(0.95, 0.5, ax + 0.0) ;
      return [g1, g2, gs, gc];
    }

    function sdf(px, py, pz) {
      var b = base(px, py, pz);
      if (b > 0.1 || b < -0.1) return b;
      var c = cereb(px, py, pz);
      var wc = clamp(1 - c / 0.05, 0, 1) * clamp((-0.30 - py) / 0.06, 0, 1);
      var f = 0;
      if (wc < 1) {
        var g = grooves(px, py, pz);
        f = Math.min(0.075, 0.042 * g[0] + 0.017 * g[1] + 0.07 * g[2] + 0.05 * g[3]) * sstep(-0.62, -0.44, py) * (1 - wc);
      }
      if (wc > 0) {
        var s = Math.sin(py * 92 + 2.2 * noise(px * 3, py * 2, pz * 3));
        f += wc * 0.024 * Math.pow(Math.max(0, s), 6);
      }
      return b + f;
    }

    // Surface Nets
    var CORN = [[0,0,0],[1,0,0],[0,1,0],[1,1,0],[0,0,1],[1,0,1],[0,1,1],[1,1,1]];
    var EDG = [[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];

    return function build(cell) {
      var x0 = -0.92, y0 = -1.06, z0 = -1.20;
      var nx = Math.ceil(1.84 / cell), ny = Math.ceil(1.90 / cell), nz = Math.ceil(2.42 / cell);
      var sx = nx + 1, sy = ny + 1, sz = nz + 1, sxy = sx * sy;
      var V = new Float32Array(sx * sy * sz);
      var B = 4, half = B * cell * 0.87 + 0.14;
      var bi, bj, bk, ii, jj, kk, i0, j0, k0, i1, j1, k1, val;
      for (bk = 0; bk < sz; bk += B) for (bj = 0; bj < sy; bj += B) for (bi = 0; bi < sx; bi += B) {
        i1 = Math.min(bi + B, sx); j1 = Math.min(bj + B, sy); k1 = Math.min(bk + B, sz);
        val = base(x0 + (bi + B / 2) * cell, y0 + (bj + B / 2) * cell, z0 + (bk + B / 2) * cell);
        if (val > half || val < -half) {
          for (kk = bk; kk < k1; kk++) for (jj = bj; jj < j1; jj++) for (ii = bi; ii < i1; ii++) V[ii + sx * jj + sxy * kk] = val;
        } else {
          for (kk = bk; kk < k1; kk++) for (jj = bj; jj < j1; jj++) for (ii = bi; ii < i1; ii++)
            V[ii + sx * jj + sxy * kk] = sdf(x0 + ii * cell, y0 + jj * cell, z0 + kk * cell);
        }
      }
      var cellIdx = new Int32Array(nx * ny * nz).fill(-1);
      var pos = [], g8 = new Float32Array(8), n, mask, e, a, b2, tt, ax2, ay2, az2, ci, cj, ck, c8;
      for (ck = 0; ck < nz; ck++) for (cj = 0; cj < ny; cj++) for (ci = 0; ci < nx; ci++) {
        mask = 0;
        for (c8 = 0; c8 < 8; c8++) {
          g8[c8] = V[(ci + CORN[c8][0]) + sx * (cj + CORN[c8][1]) + sxy * (ck + CORN[c8][2])];
          if (g8[c8] < 0) mask |= (1 << c8);
        }
        if (mask === 0 || mask === 255) continue;
        n = 0; ax2 = ay2 = az2 = 0;
        for (e = 0; e < 12; e++) {
          a = EDG[e][0]; b2 = EDG[e][1];
          if ((g8[a] < 0) !== (g8[b2] < 0)) {
            tt = g8[a] / (g8[a] - g8[b2]);
            ax2 += CORN[a][0] + tt * (CORN[b2][0] - CORN[a][0]);
            ay2 += CORN[a][1] + tt * (CORN[b2][1] - CORN[a][1]);
            az2 += CORN[a][2] + tt * (CORN[b2][2] - CORN[a][2]);
            n++;
          }
        }
        cellIdx[ci + nx * (cj + ny * ck)] = pos.length / 3;
        pos.push(x0 + (ci + ax2 / n) * cell, y0 + (cj + ay2 / n) * cell, z0 + (ck + az2 / n) * cell);
      }
      function ID(i2, j2, k2) { return cellIdx[i2 + nx * (j2 + ny * k2)]; }
      var idx = [];
      function quad(v0, v1, v2, v3, flip) {
        if (flip) { idx.push(v0, v2, v1, v0, v3, v2); } else { idx.push(v0, v1, v2, v0, v2, v3); }
      }
      var s0, s1;
      for (ck = 1; ck < nz; ck++) for (cj = 1; cj < ny; cj++) for (ci = 1; ci < nx; ci++) {
        s0 = V[ci + sx * cj + sxy * ck] < 0;
        s1 = V[(ci + 1) + sx * cj + sxy * ck] < 0;
        if (s0 !== s1) quad(ID(ci, cj, ck), ID(ci, cj - 1, ck), ID(ci, cj - 1, ck - 1), ID(ci, cj, ck - 1), s0);
        s1 = V[ci + sx * (cj + 1) + sxy * ck] < 0;
        if (s0 !== s1) quad(ID(ci, cj, ck), ID(ci, cj, ck - 1), ID(ci - 1, cj, ck - 1), ID(ci - 1, cj, ck), s0);
        s1 = V[ci + sx * cj + sxy * (ck + 1)] < 0;
        if (s0 !== s1) quad(ID(ci, cj, ck), ID(ci - 1, cj, ck), ID(ci - 1, cj - 1, ck), ID(ci, cj - 1, ck), s0);
      }
      var nv = pos.length / 3, P = new Float32Array(pos), I = new Uint32Array(idx);
      // orientação: volume assinado
      var vol = 0, q, ia, ib, ic;
      for (q = 0; q < I.length; q += 3) {
        ia = I[q] * 3; ib = I[q + 1] * 3; ic = I[q + 2] * 3;
        vol += P[ia] * (P[ib + 1] * P[ic + 2] - P[ib + 2] * P[ic + 1]) - P[ia + 1] * (P[ib] * P[ic + 2] - P[ib + 2] * P[ic]) + P[ia + 2] * (P[ib] * P[ic + 1] - P[ib + 1] * P[ic]);
      }
      if (vol < 0) { for (q = 0; q < I.length; q += 3) { t = I[q + 1]; I[q + 1] = I[q + 2]; I[q + 2] = t; } }
      // normais
      var N = new Float32Array(nv * 3), ux, uy, uz, wx, wy, wz, nxx, nyy, nzz;
      for (q = 0; q < I.length; q += 3) {
        ia = I[q] * 3; ib = I[q + 1] * 3; ic = I[q + 2] * 3;
        ux = P[ib] - P[ia]; uy = P[ib + 1] - P[ia + 1]; uz = P[ib + 2] - P[ia + 2];
        wx = P[ic] - P[ia]; wy = P[ic + 1] - P[ia + 1]; wz = P[ic + 2] - P[ia + 2];
        nxx = uy * wz - uz * wy; nyy = uz * wx - ux * wz; nzz = ux * wy - uy * wx;
        N[ia] += nxx; N[ia + 1] += nyy; N[ia + 2] += nzz;
        N[ib] += nxx; N[ib + 1] += nyy; N[ib + 2] += nzz;
        N[ic] += nxx; N[ic + 1] += nyy; N[ic + 2] += nzz;
      }
      var Gv = new Float32Array(nv), l, g;
      for (q = 0; q < nv; q++) {
        l = Math.sqrt(N[q * 3] * N[q * 3] + N[q * 3 + 1] * N[q * 3 + 1] + N[q * 3 + 2] * N[q * 3 + 2]) || 1;
        N[q * 3] /= l; N[q * 3 + 1] /= l; N[q * 3 + 2] /= l;
        g = grooves(P[q * 3], P[q * 3 + 1], P[q * 3 + 2]);
        Gv[q] = Math.min(1, g[0] + 0.45 * g[1] + g[2] + g[3]);
      }
      return { pos: P, nrm: N, grv: Gv, idx: I };
    };
  }

  /* ---------- 2. Cena ---------- */
  var container = document.getElementById('heroBrain');
  if (!container || typeof THREE === 'undefined') return;

  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var narrow = window.matchMedia && window.matchMedia('(max-width: 900px)').matches;
  var isMobile = narrow || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: !isMobile, powerPreference: 'high-performance' });
  } catch (err) { return; } // sem WebGL: fica a imagem original
  renderer.setClearColor(0x000000, 0);
  renderer.outputEncoding = THREE.LinearEncoding;
  var canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  var stage = document.createElement('div');          // palco maior que a caixa, para as órbitas não serem cortadas
  stage.className = 'hero-3d-stage';
  stage.appendChild(canvas);
  container.appendChild(stage);

  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
  var root = new THREE.Group();      // flutuação + inclinação
  var spin = new THREE.Group();      // rotação 360°
  root.add(spin);
  scene.add(root);
  spin.scale.setScalar(narrow ? 1.18 : 1.32);   // cérebro maior que o raio das órbitas ao redor

  var uniforms = { uTime: { value: 0 }, uCam: { value: 6 } };

  var VERT = [
    'attribute float aG;',
    'varying vec3 vN; varying vec3 vV; varying vec3 vO; varying float vG;',
    'void main(){',
    '  vec4 mv = modelViewMatrix * vec4(position, 1.0);',
    '  vN = normalize(normalMatrix * normal);',
    '  vV = -mv.xyz; vO = position; vG = aG;',
    '  gl_Position = projectionMatrix * mv;',
    '}'
  ].join('\n');

  var FRAG = [
    'uniform float uTime; uniform float uBack; uniform float uCam;',
    'varying vec3 vN; varying vec3 vV; varying vec3 vO; varying float vG;',
    'float ring(float d, float r, float w){ float x = (d - r) / w; return exp(-x * x); }',
    'float pulses(vec3 p){',
    '  float t = uTime, a = 0.0, ph, r;',
    '  ph = fract(t * 0.13);        r = ph * 1.6; a += ring(distance(p, vec3( 0.42, 0.52, 0.62)), r, 0.11) * (1.0 - ph) * (1.0 - ph);',
    '  ph = fract(t * 0.13 + 0.37); r = ph * 1.6; a += ring(distance(p, vec3(-0.48, 0.38,-0.42)), r, 0.11) * (1.0 - ph) * (1.0 - ph);',
    '  ph = fract(t * 0.13 + 0.71); r = ph * 1.6; a += ring(distance(p, vec3( 0.10, 0.12,-0.80)), r, 0.11) * (1.0 - ph) * (1.0 - ph);',
    '  float zc = mix(1.15, -1.15, fract(t * 0.085 + 0.25));',
    '  a += exp(-pow((p.z - zc) / 0.12, 2.0)) * 0.22;',
    '  return a;',
    '}',
    'void main(){',
    '  vec3 N = normalize(vN); if (uBack > 0.5) N = -N;',
    '  vec3 V = normalize(vV);',
    '  float ndv = clamp(dot(N, V), 0.0, 1.0);',
    '  float fres = pow(1.0 - ndv, 3.0);',
    '  vec3 L1 = normalize(vec3(-0.45, 0.85, 0.55));',
    '  vec3 L2 = normalize(vec3( 0.85,-0.25, 0.35));',
    '  float diff = max(dot(N, L1) * 0.5 + 0.5, 0.0);',
    '  float spec = pow(max(dot(N, normalize(L1 + V)), 0.0), 70.0);',
    '  float spec2 = pow(max(dot(N, normalize(L2 + V)), 0.0), 36.0);',
    '  float pl = pulses(vO);',
    '  float groove = vG;',
    '  vec3 deep = vec3(0.02, 0.14, 0.40), mid = vec3(0.10, 0.52, 0.90), ice = vec3(0.62, 0.90, 1.0);',
    '  vec3 orange = vec3(1.0, 0.52, 0.16);',
    '  float rel = (length(vV) - uCam) / 1.1;',
    '  float far = 1.0 - 0.5 * smoothstep(-0.15, 0.75, rel);',
    '  vec3 col; float alpha;',
    '  if (uBack > 0.5) {',
    '    col = mix(deep, mid, diff) * 0.6;',
    '    col += ice * 0.2 * pl * (0.3 + groove);',
    '    alpha = (0.10 + 0.06 * diff + 0.25 * pl * (0.2 + groove)) * far;',
    '  } else {',
    '    vec3 body = mix(deep, mid, pow(diff, 1.3));',
    '    col = body * (1.0 - 0.62 * groove);',
    '    col += mid * 0.35 * fres + ice * (0.30 * fres + 0.95 * spec * (1.0 - 0.6 * groove));',
    '    col += orange * (0.8 * spec2 + 0.55 * fres * max(dot(N, L2), 0.0) + 0.22 * groove * max(dot(N, L2), 0.0));',
    '    col += mix(ice, vec3(1.0), 0.35) * pl * (0.3 + 2.1 * groove);',
    '    alpha = (0.34 + 0.20 * diff + 0.42 * fres + 0.55 * spec + 0.25 * spec2 + 0.40 * pl * (0.2 + 1.3 * groove)) * far;',
    '  }',
    '  gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));',
    '}'
  ].join('\n');

  function glassMat(back) {
    return new THREE.ShaderMaterial({
      uniforms: { uTime: uniforms.uTime, uCam: uniforms.uCam, uBack: { value: back ? 1 : 0 } },
      vertexShader: VERT, fragmentShader: FRAG,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      side: back ? THREE.BackSide : THREE.FrontSide
    });
  }

  /* partículas */
  var pCount = isMobile ? 130 : 260, pg = new THREE.BufferGeometry();
  (function () {
    var P = new Float32Array(pCount * 3), S = new Float32Array(pCount), PH = new Float32Array(pCount), C = new Float32Array(pCount * 3), i, r, th, ph, k;
    for (i = 0; i < pCount; i++) {
      r = 1.45 + Math.pow(Math.random(), 0.8) * 1.0; th = Math.random() * Math.PI * 2; ph = Math.acos(2 * Math.random() - 1);
      P[i * 3] = r * Math.sin(ph) * Math.cos(th); P[i * 3 + 1] = r * Math.cos(ph) * 0.8; P[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
      S[i] = 0.7 + Math.random() * 1.9; PH[i] = Math.random();
      k = Math.random() < 0.1;
      C[i * 3] = k ? 1.0 : 0.55; C[i * 3 + 1] = k ? 0.6 : 0.82; C[i * 3 + 2] = k ? 0.25 : 1.0;
    }
    pg.setAttribute('position', new THREE.BufferAttribute(P, 3));
    pg.setAttribute('aSize', new THREE.BufferAttribute(S, 1));
    pg.setAttribute('aPh', new THREE.BufferAttribute(PH, 1));
    pg.setAttribute('aCol', new THREE.BufferAttribute(C, 3));
  })();
  var PUNI = { uTime: uniforms.uTime, uPR: { value: 1 } };
  var PVERT = [
    'attribute float aSize; attribute float aPh; attribute vec3 aCol;',
    'uniform float uTime; uniform float uPR; varying float vA; varying vec3 vC;',
    'void main(){',
    '  vA = 0.3 + 0.7 * (0.5 + 0.5 * sin(uTime * (0.5 + aPh) + aPh * 24.0));',
    '  vC = aCol;',
    '  vec4 mv = modelViewMatrix * vec4(position, 1.0);',
    '  gl_PointSize = aSize * uPR * (11.0 / -mv.z);',
    '  gl_Position = projectionMatrix * mv;',
    '}'
  ].join('\n');
  var PFRAG = [
    'varying float vA; varying vec3 vC;',
    'void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, d); gl_FragColor = vec4(vC, a * a * vA * 0.85); }'
  ].join('\n');
  var particles = new THREE.Points(pg, new THREE.ShaderMaterial({
    uniforms: PUNI, vertexShader: PVERT, fragmentShader: PFRAG,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
  }));
  root.add(particles);

  /* órbitas */
  function orbit(radius, color, opacity, rx, rz) {
    var pts = [], n = 180, i;
    for (i = 0; i < n; i++) { var a = i / n * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a) * radius, 0, Math.sin(a) * radius)); }
    var g = new THREE.BufferGeometry().setFromPoints(pts);
    var line = new THREE.LineLoop(g, new THREE.LineBasicMaterial({ color: color, transparent: true, opacity: opacity, depthWrite: false, blending: THREE.AdditiveBlending }));
    var bg = new THREE.BufferGeometry();
    bg.setAttribute('position', new THREE.BufferAttribute(new Float32Array([radius, 0, 0]), 3));
    bg.setAttribute('aSize', new THREE.BufferAttribute(new Float32Array([5]), 1));
    bg.setAttribute('aPh', new THREE.BufferAttribute(new Float32Array([0.2]), 1));
    bg.setAttribute('aCol', new THREE.BufferAttribute(new Float32Array([color === 0xff8a2a ? 1 : 0.6, color === 0xff8a2a ? 0.62 : 0.86, color === 0xff8a2a ? 0.25 : 1]), 3));
    var bead = new THREE.Points(bg, particles.material);
    var grp = new THREE.Group(); grp.add(line); grp.add(bead);
    grp.rotation.x = rx; grp.rotation.z = rz;
    var holder = new THREE.Group(); holder.add(grp);
    holder.userData.bead = bead;
    return holder;
  }
  var orbA = orbit(1.62, 0x4fb4e8, 0.42, 1.05, 0.30);
  var orbB = orbit(1.40, 0xff8a2a, 0.62, 1.9, -0.55);
  if (narrow) { orbA.scale.setScalar(0.8); orbB.scale.setScalar(0.8); particles.scale.setScalar(0.78); }
  root.add(orbA); root.add(orbB);

  /* ---------- 3. Malha vinda do worker ---------- */
  var brainMeshes = [];
  function onMesh(m) {
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(m.pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(m.nrm, 3));
    g.setAttribute('aG', new THREE.BufferAttribute(m.grv, 1));
    g.setIndex(new THREE.BufferAttribute(m.idx, 1));
    g.computeBoundingBox();
    var c = new THREE.Vector3(); g.boundingBox.getCenter(c);
    g.translate(-c.x, -c.y, -c.z);
    var back = new THREE.Mesh(g, glassMat(true)), front = new THREE.Mesh(g, glassMat(false));
    back.renderOrder = 1; front.renderOrder = 2;
    back.frustumCulled = front.frustumCulled = false;
    spin.add(back); spin.add(front);
    brainMeshes.push(back, front);
    ready = true;
    resize();
    renderFrame(0);
    container.classList.add('is-3d');
    if (container.parentElement) container.parentElement.classList.add('has-brain');
    setTimeout(function () { container.classList.add('is-3d-done'); }, 1000);
    start();
  }

  var cell = isMobile ? 0.021 : 0.0145, builder = makeBrainBuilder, worker = null;
  try {
    var src = 'var make=' + makeBrainBuilder.toString() + ';var b=make();self.onmessage=function(e){var r=b(e.data);self.postMessage(r,[r.pos.buffer,r.nrm.buffer,r.grv.buffer,r.idx.buffer]);};';
    var url = URL.createObjectURL(new Blob([src], { type: 'application/javascript' }));
    worker = new Worker(url);
    worker.onmessage = function (e) { onMesh(e.data); worker.terminate(); URL.revokeObjectURL(url); };
    worker.onerror = function () { worker = null; setTimeout(function () { onMesh(makeBrainBuilder()(cell)); }, 0); };
    worker.postMessage(cell);
  } catch (err) {
    setTimeout(function () { onMesh(makeBrainBuilder()(cell)); }, 0);
  }

  /* ---------- 4. Tamanho, interação e loop ---------- */
  var ready = false, visible = true, W = 0, H = 0;
  var yaw = -Math.PI / 2 + 0.55, yawVel = 0, drag = false, lastX = 0, targetPX = 0, targetPY = 0, curPX = 0, curPY = 0;
  var AUTO = Math.PI * 2 / 28; // uma volta a cada 28 s

  function resize() {
    var r = stage.getBoundingClientRect();
    var w = Math.max(2, Math.round(r.width)), h = Math.max(2, Math.round(r.height));
    if (w === W && h === H) return;
    W = w; H = h;
    var pr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2);
    renderer.setPixelRatio(pr);
    renderer.setSize(W, H, false);
    PUNI.uPR.value = pr;
    camera.aspect = W / H;
    // enquadra o raio das órbitas (~1.95) com folga
    var fit = narrow ? 1.7 : 1.85, half = Math.tan(camera.fov * Math.PI / 360);
    var dist = Math.max(fit / half, fit / (half * camera.aspect));
    camera.position.set(0, 0, dist); uniforms.uCam.value = dist;
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    if (!running) renderFrame(0);
  }
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(stage); else window.addEventListener('resize', resize);

  var hero = document.getElementById('hero') || container;
  if (!reduced) {
    hero.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch') return;
      var r = hero.getBoundingClientRect();
      targetPX = ((e.clientX - r.left) / r.width - 0.5) * 2;
      targetPY = ((e.clientY - r.top) / r.height - 0.5) * 2;
    });
    hero.addEventListener('pointerleave', function () { targetPX = 0; targetPY = 0; });
    container.style.touchAction = 'pan-y';
    container.addEventListener('pointerdown', function (e) { drag = true; lastX = e.clientX; yawVel = 0; try { container.setPointerCapture(e.pointerId); } catch (x) {} });
    window.addEventListener('pointermove', function (e) { if (!drag) return; var dx = e.clientX - lastX; lastX = e.clientX; yaw += dx * 0.009; yawVel = dx * 0.009 * 60; });
    window.addEventListener('pointerup', function () { drag = false; });
    window.addEventListener('pointercancel', function () { drag = false; });
  }

  var running = false, rafId = 0, last = 0, clock = 0;
  if (window.__arkheBrainDebug) window.__arkheBrainDebug.api = { set: function (y, t) { yaw = y; clock = t || 0; renderFrame(0); } };
  function renderFrame(dt) {
    clock += dt;
    uniforms.uTime.value = clock;
    if (!reduced) {
      if (!drag) { yaw += (AUTO + yawVel) * dt; yawVel *= Math.pow(0.04, dt); }
    }
    curPX += (targetPX - curPX) * Math.min(1, dt * 3.5);
    curPY += (targetPY - curPY) * Math.min(1, dt * 3.5);
    spin.rotation.y = yaw + curPX * 0.35;
    root.rotation.x = 0.16 + curPY * 0.14;
    root.rotation.z = Math.sin(clock * 0.45) * 0.03;
    root.position.y = Math.sin(clock * 0.8) * 0.07;
    particles.rotation.y = clock * 0.025; particles.rotation.x = Math.sin(clock * 0.07) * 0.1;
    orbA.rotation.y = clock * 0.10; orbB.rotation.y = -clock * 0.13;
    orbA.userData.bead.rotation.y = clock * 0.55; orbB.userData.bead.rotation.y = -clock * 0.7;
    renderer.render(scene, camera);
  }
  function loop(now) {
    if (!running) return;
    rafId = requestAnimationFrame(loop);
    var dt = Math.min((now - last) / 1000, 0.05); last = now;
    renderFrame(dt);
  }
  function start() { if (running || reduced || !ready || !visible || document.hidden) return; running = true; last = performance.now(); rafId = requestAnimationFrame(loop); }
  function stop() { running = false; cancelAnimationFrame(rafId); }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (en) { visible = en[0].isIntersecting; visible ? start() : stop(); }, { rootMargin: '80px' }).observe(container);
  }
  document.addEventListener('visibilitychange', function () { document.hidden ? stop() : start(); });
  canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); stop(); container.classList.remove('is-3d', 'is-3d-done'); if (container.parentElement) container.parentElement.classList.remove('has-brain'); });
  canvas.addEventListener('webglcontextrestored', function () { container.classList.add('is-3d', 'is-3d-done'); if (container.parentElement) container.parentElement.classList.add('has-brain'); start(); });
})();
