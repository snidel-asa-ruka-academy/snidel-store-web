/**
 * Spec-compliant QR Code encoder (ISO/IEC 18004), zero dependencies.
 * Byte mode, error correction level M, versions 1–6 (up to 106 bytes).
 */

const MAX_VERSION = 6;
const TOTAL_CODEWORDS = [0, 26, 44, 70, 100, 134, 172];
const EC_CODEWORDS_PER_BLOCK = [0, 10, 16, 26, 18, 24, 16];
const NUM_BLOCKS = [0, 1, 1, 1, 2, 2, 4];
// Alignment pattern centre coordinates per version (v1 has none).
const ALIGNMENT_CENTERS: number[][] = [[], [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34]];

const EXP = new Uint8Array(512);
const LOG = new Uint8Array(256);
{
  let x = 1;
  for (let i = 0; i < 255; i += 1) {
    EXP[i] = x;
    LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i += 1) EXP[i] = EXP[i - 255];
}

function gfMul(a: number, b: number): number {
  return a === 0 || b === 0 ? 0 : EXP[LOG[a] + LOG[b]];
}

/** Generator polynomial coefficients, highest degree first (monic). */
function generatorPoly(degree: number): Uint8Array {
  let gen = new Uint8Array([1]);
  for (let i = 0; i < degree; i += 1) {
    const next = new Uint8Array(gen.length + 1);
    const root = EXP[i];
    for (let j = 0; j < gen.length; j += 1) {
      next[j] ^= gen[j];
      next[j + 1] ^= gfMul(gen[j], root);
    }
    gen = next;
  }
  return gen;
}

function reedSolomon(data: Uint8Array, ecLength: number, gen: Uint8Array): Uint8Array {
  const rem = new Uint8Array(ecLength);
  for (const byte of data) {
    const factor = byte ^ rem[0];
    rem.copyWithin(0, 1);
    rem[ecLength - 1] = 0;
    for (let j = 0; j < ecLength; j += 1) rem[j] ^= gfMul(gen[j + 1], factor);
  }
  return rem;
}

function pickVersion(byteLength: number): number {
  for (let v = 1; v <= MAX_VERSION; v += 1) {
    const dataCodewords = TOTAL_CODEWORDS[v] - EC_CODEWORDS_PER_BLOCK[v] * NUM_BLOCKS[v];
    if (4 + 8 + byteLength * 8 <= dataCodewords * 8) return v;
  }
  throw new RangeError(`QR payload too long (${byteLength} bytes, max 106 for version 6-M)`);
}

function buildCodewords(bytes: Uint8Array, version: number): Uint8Array {
  const totalData = TOTAL_CODEWORDS[version] - EC_CODEWORDS_PER_BLOCK[version] * NUM_BLOCKS[version];
  const bits: number[] = [];
  const pushBits = (value: number, count: number) => {
    for (let i = count - 1; i >= 0; i -= 1) bits.push((value >>> i) & 1);
  };
  pushBits(0b0100, 4); // Byte mode
  pushBits(bytes.length, 8); // Char count (versions 1–9)
  for (const byte of bytes) pushBits(byte, 8);
  pushBits(0, Math.min(4, totalData * 8 - bits.length)); // Terminator
  while (bits.length % 8 !== 0) bits.push(0);
  for (let pad = 0xec; bits.length < totalData * 8; pad ^= 0xec ^ 0x11) pushBits(pad, 8);

  const data = new Uint8Array(totalData);
  for (let i = 0; i < data.length; i += 1) {
    let byte = 0;
    for (let j = 0; j < 8; j += 1) byte = (byte << 1) | bits[i * 8 + j];
    data[i] = byte;
  }

  const numBlocks = NUM_BLOCKS[version];
  const ecLength = EC_CODEWORDS_PER_BLOCK[version];
  const blockDataLength = totalData / numBlocks;
  const gen = generatorPoly(ecLength);
  const dataBlocks: Uint8Array[] = [];
  const ecBlocks: Uint8Array[] = [];
  for (let b = 0; b < numBlocks; b += 1) {
    const block = data.subarray(b * blockDataLength, (b + 1) * blockDataLength);
    dataBlocks.push(block);
    ecBlocks.push(reedSolomon(block, ecLength, gen));
  }

  const result = new Uint8Array(totalData + ecLength * numBlocks);
  let out = 0;
  for (let i = 0; i < blockDataLength; i += 1) {
    for (const block of dataBlocks) result[out++] = block[i];
  }
  for (let i = 0; i < ecLength; i += 1) {
    for (const block of ecBlocks) result[out++] = block[i];
  }
  return result;
}

function drawFunctionPatterns(modules: boolean[][], isFunction: boolean[][], version: number): void {
  const size = modules.length;
  const set = (row: number, col: number, dark: boolean) => {
    modules[row][col] = dark;
    isFunction[row][col] = true;
  };

  const drawFinder = (top: number, left: number) => {
    for (let dy = -1; dy <= 7; dy += 1) {
      for (let dx = -1; dx <= 7; dx += 1) {
        const row = top + dy;
        const col = left + dx;
        if (row < 0 || row >= size || col < 0 || col >= size) continue;
        const inRing = dy >= 0 && dy <= 6 && dx >= 0 && dx <= 6;
        const dark =
          inRing &&
          (dy === 0 || dy === 6 || dx === 0 || dx === 6 || (dy >= 2 && dy <= 4 && dx >= 2 && dx <= 4));
        set(row, col, dark);
      }
    }
  };
  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  for (let i = 8; i < size - 8; i += 1) {
    set(6, i, i % 2 === 0);
    set(i, 6, i % 2 === 0);
  }

  const centers = ALIGNMENT_CENTERS[version];
  for (const rowCenter of centers) {
    for (const colCenter of centers) {
      const nearFinder =
        (rowCenter <= 8 && colCenter <= 8) ||
        (rowCenter <= 8 && colCenter >= size - 9) ||
        (rowCenter >= size - 9 && colCenter <= 8);
      if (nearFinder) continue;
      for (let dy = -2; dy <= 2; dy += 1) {
        for (let dx = -2; dx <= 2; dx += 1) {
          const dark = Math.max(Math.abs(dy), Math.abs(dx)) !== 1;
          set(rowCenter + dy, colCenter + dx, dark);
        }
      }
    }
  }

  // Reserve format information areas (values written per mask later).
  for (let i = 0; i <= 8; i += 1) {
    if (!isFunction[8][i]) set(8, i, false);
    if (!isFunction[i][8]) set(i, 8, false);
  }
  for (let i = 0; i < 8; i += 1) set(8, size - 1 - i, false);
  for (let i = 0; i < 7; i += 1) set(size - 1 - i, 8, false);
  set(size - 8, 8, true); // Dark module
}

function drawFormatBits(modules: boolean[][], size: number, mask: number): void {
  const data = mask; // EC level M = 0b00
  let rem = data;
  for (let i = 0; i < 10; i += 1) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
  const bits = ((data << 10) | rem) ^ 0x5412;
  const getBit = (i: number) => ((bits >>> i) & 1) !== 0;

  for (let i = 0; i <= 5; i += 1) modules[i][8] = getBit(i);
  modules[7][8] = getBit(6);
  modules[8][8] = getBit(7);
  modules[8][7] = getBit(8);
  for (let i = 9; i < 15; i += 1) modules[8][14 - i] = getBit(i);
  for (let i = 0; i < 8; i += 1) modules[8][size - 1 - i] = getBit(i);
  for (let i = 8; i < 15; i += 1) modules[size - 15 + i][8] = getBit(i);
}

function drawCodewords(
  modules: boolean[][],
  isFunction: boolean[][],
  codewords: Uint8Array,
): void {
  const size = modules.length;
  let bitIndex = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < size; vert += 1) {
      const upward = ((right + 1) & 2) === 0;
      for (let j = 0; j < 2; j += 1) {
        const col = right - j;
        const row = upward ? size - 1 - vert : vert;
        if (isFunction[row][col] || bitIndex >= codewords.length * 8) continue;
        modules[row][col] = ((codewords[bitIndex >>> 3] >>> (7 - (bitIndex & 7))) & 1) !== 0;
        bitIndex += 1;
      }
    }
  }
}

function maskBit(mask: number, row: number, col: number): boolean {
  switch (mask) {
    case 0: return (row + col) % 2 === 0;
    case 1: return row % 2 === 0;
    case 2: return col % 3 === 0;
    case 3: return (row + col) % 3 === 0;
    case 4: return (Math.floor(row / 2) + Math.floor(col / 3)) % 2 === 0;
    case 5: return ((row * col) % 2) + ((row * col) % 3) === 0;
    case 6: return (((row * col) % 2) + ((row * col) % 3)) % 2 === 0;
    default: return (((row + col) % 2) + ((row * col) % 3)) % 2 === 0;
  }
}

function applyMask(modules: boolean[][], isFunction: boolean[][], mask: number): void {
  const size = modules.length;
  for (let row = 0; row < size; row += 1) {
    for (let col = 0; col < size; col += 1) {
      if (!isFunction[row][col] && maskBit(mask, row, col)) modules[row][col] = !modules[row][col];
    }
  }
}

const FINDER_LIKE = [true, false, true, true, true, false, true, false, false, false, false];
const FINDER_LIKE_REVERSED = [...FINDER_LIKE].reverse();

function linePenalty(line: boolean[]): number {
  let penalty = 0;
  let run = 1;
  for (let i = 1; i < line.length; i += 1) {
    if (line[i] === line[i - 1]) {
      run += 1;
    } else {
      if (run >= 5) penalty += 3 + (run - 5);
      run = 1;
    }
  }
  if (run >= 5) penalty += 3 + (run - 5);
  for (let i = 0; i + 11 <= line.length; i += 1) {
    let forward = true;
    let backward = true;
    for (let j = 0; j < 11; j += 1) {
      if (line[i + j] !== FINDER_LIKE[j]) forward = false;
      if (line[i + j] !== FINDER_LIKE_REVERSED[j]) backward = false;
    }
    if (forward || backward) penalty += 40;
  }
  return penalty;
}

function penaltyScore(modules: boolean[][]): number {
  const size = modules.length;
  let penalty = 0;
  for (let row = 0; row < size; row += 1) penalty += linePenalty(modules[row]);
  const column: boolean[] = new Array(size);
  for (let col = 0; col < size; col += 1) {
    for (let row = 0; row < size; row += 1) column[row] = modules[row][col];
    penalty += linePenalty(column);
  }
  let dark = 0;
  for (let row = 0; row < size; row += 1) {
    for (let col = 0; col < size; col += 1) {
      if (modules[row][col]) dark += 1;
      if (row + 1 < size && col + 1 < size) {
        const value = modules[row][col];
        if (
          value === modules[row][col + 1] &&
          value === modules[row + 1][col] &&
          value === modules[row + 1][col + 1]
        ) {
          penalty += 3;
        }
      }
    }
  }
  const total = size * size;
  penalty += Math.floor(Math.abs(dark * 20 - total * 10) / total) * 10;
  return penalty;
}

/** Encode text as a QR Code matrix (`true` = dark module). Deterministic. */
export function encodeQrMatrix(text: string): boolean[][] {
  const bytes = new TextEncoder().encode(text);
  const version = pickVersion(bytes.length);
  const size = 17 + version * 4;
  const modules: boolean[][] = Array.from({ length: size }, () => new Array<boolean>(size).fill(false));
  const isFunction: boolean[][] = Array.from({ length: size }, () => new Array<boolean>(size).fill(false));

  drawFunctionPatterns(modules, isFunction, version);
  drawCodewords(modules, isFunction, buildCodewords(bytes, version));

  let best: boolean[][] | null = null;
  let bestPenalty = Infinity;
  for (let mask = 0; mask < 8; mask += 1) {
    const candidate = modules.map((row) => row.slice());
    applyMask(candidate, isFunction, mask);
    drawFormatBits(candidate, size, mask);
    const score = penaltyScore(candidate);
    if (score < bestPenalty) {
      bestPenalty = score;
      best = candidate;
    }
  }
  return best as boolean[][];
}
