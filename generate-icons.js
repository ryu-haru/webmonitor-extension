// Generates minimal PNG icon files for the Chrome extension
// Uses pure Node.js Buffer without external dependencies
const fs = require('fs');
const zlib = require('zlib');
const path = require('path');

function crc32(buf) {
  let crc = 0xffffffff;
  const table = [];
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let j = 0; j < 8; j++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[i] = c;
  }
  for (let i = 0; i < buf.length; i++) crc = table[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const typeB = Buffer.from(type, 'ascii');
  const crcData = Buffer.concat([typeB, data]);
  const crcB = Buffer.alloc(4);
  crcB.writeUInt32BE(crc32(crcData));
  return Buffer.concat([len, typeB, data, crcB]);
}

function createIcon(size, r, g, b) {
  // IHDR
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;  // bit depth
  ihdr[9] = 2;  // color type RGB
  ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;

  // Raw image data: rows of [filter_byte, r, g, b, r, g, b, ...]
  const rowSize = 1 + size * 3;
  const raw = Buffer.alloc(size * rowSize);
  for (let y = 0; y < size; y++) {
    raw[y * rowSize] = 0; // filter type None
    for (let x = 0; x < size; x++) {
      // Add a rounded look by making corners transparent-ish (darker)
      const cx = x - size / 2 + 0.5;
      const cy = y - size / 2 + 0.5;
      const dist = Math.sqrt(cx * cx + cy * cy);
      const inCircle = dist <= size / 2 - 1;
      const pr = inCircle ? r : Math.round(r * 0.3);
      const pg = inCircle ? g : Math.round(g * 0.3);
      const pb = inCircle ? b : Math.round(b * 0.3);
      const offset = y * rowSize + 1 + x * 3;
      raw[offset] = pr;
      raw[offset + 1] = pg;
      raw[offset + 2] = pb;
    }
  }

  const compressed = zlib.deflateSync(raw);
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    sig,
    chunk('IHDR', ihdr),
    chunk('IDAT', compressed),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

fs.mkdirSync(path.join(__dirname, 'icons'), { recursive: true });

// Purple color matching the extension UI (#7c6af7)
const r = 0x7c, g = 0x6a, b = 0xf7;
[16, 48, 128].forEach(size => {
  const png = createIcon(size, r, g, b);
  fs.writeFileSync(path.join(__dirname, 'icons', `icon${size}.png`), png);
  console.log(`Created icon${size}.png (${png.length} bytes)`);
});

console.log('Icons generated successfully!');
