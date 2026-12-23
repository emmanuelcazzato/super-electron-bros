// Outil de fabrication (non livré) : un champ de distance devient un maillage.
const nrm = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); }, SORTIE = [];
let FIN = 1;
function sculpt(name, lo, hi, h, f, peint) {
    h *= FIN;
    const N = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / h) + 1), [nx, ny, nz] = N, D = new Float32Array(nx * ny * nz).fill(9), id = (i, j, k) => i + nx * (j + ny * k), B = 5, R = h * B * .5 * 1.95;
    for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) { const d = f(lo[0] + (i + B / 2) * h, lo[1] + (j + B / 2) * h, lo[2] + (k + B / 2) * h), far = Math.abs(d) > R; for (let c = k; c < Math.min(k + B, nz); c++) for (let b = j; b < Math.min(j + B, ny); b++) for (let a = i; a < Math.min(i + B, nx); a++) D[id(a, b, c)] = far ? d : f(lo[0] + a * h, lo[1] + b * h, lo[2] + c * h); }
    const P = new Int32Array(nx * ny * nz).fill(-1), vs = [], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const q = [], o = id(i, j, k); let m = 0; for (let c = 0; c < 8; c++) { q[c] = D[o + (c & 1) + (c & 2 ? nx : 0) + (c & 4 ? nx * ny : 0)]; if (q[c] < 0) m |= 1 << c; } if (!m || m === 255) continue; let x = 0, y = 0, z = 0, n = 0; for (const [a, b] of E) if (q[a] < 0 !== q[b] < 0) { const t = q[a] / (q[a] - q[b]); x += (a & 1) + ((b & 1) - (a & 1)) * t; y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; n++; }
      const p = [lo[0] + (i + x / n) * h, lo[1] + (j + y / n) * h, lo[2] + (k + z / n) * h], e = h * .6; let g = nrm([f(p[0] + e, p[1], p[2]) - f(p[0] - e, p[1], p[2]), f(p[0], p[1] + e, p[2]) - f(p[0], p[1] - e, p[2]), f(p[0], p[1], p[2] + e) - f(p[0], p[1], p[2] - e)]); P[o] = vs.length; vs.push([p, peint ? peint(p[0], p[1], p[2], g) : [1, 1, 1], g]); }
    const qi = [], quad = (a, b, c, d, fl) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; qi.push(...(fl ? [a, c, b, a, d, c] : [a, b, c, a, c, d])); };
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const o = id(i, j, k), a = D[o] < 0; if (a !== D[o + 1] < 0) quad(P[o], P[o - nx], P[o - nx - nx * ny], P[o - nx * ny], !a); if (a !== D[o + nx] < 0) quad(P[o], P[o - nx * ny], P[o - nx * ny - 1], P[o - 1], !a); if (a !== D[o + nx * ny] < 0) quad(P[o], P[o - 1], P[o - 1 - nx], P[o - nx], !a); }
    SORTIE.push({ n: name, vs, qi }); }


