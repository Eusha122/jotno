/** Small synchronous SHA-256, so the browser, the server and scripts verify the same audit chain. */
const K = /* @__PURE__ */ (() => {
  const k: number[] = []; let n = 2;
  while (k.length < 64) {
    let prime = true;
    for (let i = 2; i * i <= n; i++) if (n % i === 0) { prime = false; break; }
    if (prime) { const c = Math.cbrt(n); k.push(((c - Math.floor(c)) * 2 ** 32) | 0); }
    n++;
  }
  return k;
})();
export function sha256(input: string): string {
  const bytes = new TextEncoder().encode(input);
  const len = bytes.length, total = ((len + 8) >> 6) + 1;
  const w = new Uint32Array(total * 16);
  for (let i = 0; i < len; i++) w[i >> 2] |= bytes[i] << (24 - (i % 4) * 8);
  w[len >> 2] |= 0x80 << (24 - (len % 4) * 8);
  w[total * 16 - 1] = len * 8; w[total * 16 - 2] = Math.floor(len / 0x20000000);
  const h = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19].map((x) => x | 0);
  const m = new Int32Array(64), r = (x: number, n: number) => (x >>> n) | (x << (32 - n));
  for (let b = 0; b < total; b++) {
    for (let i = 0; i < 64; i++) {
      if (i < 16) m[i] = w[b * 16 + i];
      else {
        const a = m[i - 15], c = m[i - 2];
        m[i] = (m[i - 16] + (r(a, 7) ^ r(a, 18) ^ (a >>> 3)) + m[i - 7] + (r(c, 17) ^ r(c, 19) ^ (c >>> 10))) | 0;
      }
    }
    let [a, bb, c, d, e, f, g, hh] = h;
    for (let i = 0; i < 64; i++) {
      const t1 = (hh + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + m[i]) | 0;
      const t2 = ((r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & bb) ^ (a & c) ^ (bb & c))) | 0;
      hh = g; g = f; f = e; e = (d + t1) | 0; d = c; c = bb; bb = a; a = (t1 + t2) | 0;
    }
    [a, bb, c, d, e, f, g, hh].forEach((v, i) => { h[i] = (h[i] + v) | 0; });
  }
  return h.map((x) => (x >>> 0).toString(16).padStart(8, "0")).join("");
}
