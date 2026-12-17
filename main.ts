import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
let name = '';
for (const f of readdirSync(inDir)) if (f.endsWith('.in')) { name = f; break; }
const b = readFileSync(inDir + '/' + name);
const n = b.length;
// class table: digit 0-9, letter 10-35 (both cases), space -2, newline -3, else -1
const T = new Int8Array(256).fill(-1);
for (let i = 0; i < 10; i++) T[48 + i] = i;
for (let i = 0; i < 26; i++) { T[65 + i] = 10 + i; T[97 + i] = 10 + i; }
T[32] = -2; T[10] = -3;
let cap = n > 262144 ? n : 262144;
let out = Buffer.allocUnsafe(cap);
let o = 0;
let i = 0;
while (i < n) {
  let pos = 0;          // stripped length so far
  let rem = 0;          // mod-97 accumulator over body (chars from pos 4)
  let bad = 0;
  let c0 = 88, c1 = 88; // 'X','X'
  let f0 = 0, f1 = 0, f2 = 0, f3 = 0; // first four values, folded at end
  while (i < n) {
    const ch = b[i++];
    const v = T[ch];
    if (v === -3) break;
    if (v === -2) continue;
    if (pos > 3) {
      if (v < 0) { bad = 1; const nl = b.indexOf(10, i); i = nl < 0 ? n : nl + 1; break; }
      if (v < 10) rem = rem * 10 + v; else rem = rem * 100 + v;
      if (rem > 1e13) rem %= 97;
      if (++pos > 34) { bad = 1; const nl = b.indexOf(10, i); i = nl < 0 ? n : nl + 1; break; }
      continue;
    }
    if (pos === 0) { if (v >= 10) c0 = ch & 95; else bad = 1; f0 = v; }
    else if (pos === 1) {
      if (v >= 10 && !bad) c1 = ch & 95; else { bad = 1; c0 = 88; c1 = 88; }
      f1 = v;
    }
    else if (pos === 2) { if (v < 0 || v > 9) bad = 1; f2 = v; }
    else { if (v < 0 || v > 9) bad = 1; f3 = v; }
    pos++;
    if (bad && pos > 2) { const nl = b.indexOf(10, i); i = nl < 0 ? n : nl + 1; break; }
  }
  if (pos < 2) { c0 = 88; c1 = 88; }
  let valid = 0;
  if (!bad && pos >= 15 && pos <= 34) {
    rem = ((rem % 97) * 1000000 + f0 * 10000 + f1 * 100 + f2 * 10 + f3) % 97;
    valid = rem === 1 ? 1 : 0;
  }
  if (o + 11 > cap) {
    const bigger = Buffer.allocUnsafe(cap * 2);
    out.copy(bigger, 0, 0, o);
    out = bigger; cap *= 2;
  }
  out[o++] = c0; out[o++] = c1; out[o++] = 32;
  if (valid) {
    out[o++] = 86; out[o++] = 65; out[o++] = 76; out[o++] = 73; out[o++] = 68; out[o++] = 10;
  } else {
    out[o++] = 73; out[o++] = 78; out[o++] = 86; out[o++] = 65; out[o++] = 76; out[o++] = 73; out[o++] = 68; out[o++] = 10;
  }
}
writeFileSync(outDir + '/' + name.slice(0, -3) + '.out', out.subarray(0, o));
