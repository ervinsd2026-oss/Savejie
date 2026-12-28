const UNKNOWN_SIZE = value => value === 0n || value === (1n << BigInt(7 * 8)) - 1n;

function readBox(bytes, view, offset, limit) {
  if (offset + 8 > limit) return null;
  let size = view.getUint32(offset);
  const type = String.fromCharCode(bytes[offset+4],bytes[offset+5],bytes[offset+6],bytes[offset+7]);
  let header = 8;
  if (size === 1) {
    if (offset + 16 > limit) return null;
    const large = view.getBigUint64(offset + 8);
    if (large > BigInt(Number.MAX_SAFE_INTEGER)) return null;
    size = Number(large);
    header = 16;
  } else if (size === 0) size = limit - offset;
  if (size < header || offset + size > limit) return null;
  return { type, start: offset, dataStart: offset + header, end: offset + size };
}

function mp4Duration(buffer) {
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);
  let moov = null;
  for (let offset = 0; offset + 8 <= bytes.length;) {
    const box = readBox(bytes, view, offset, bytes.length);
    if (!box) break;
    if (box.type === "moov") { moov = box; break; }
    offset = box.end;
  }
  if (!moov) return null;
  let mvhd = null;
  for (let offset = moov.dataStart; offset + 8 <= moov.end;) {
    const box = readBox(bytes, view, offset, moov.end);
    if (!box) break;
    if (box.type === "mvhd") { mvhd = box; break; }
    offset = box.end;
  }
  if (!mvhd || mvhd.dataStart + 20 > mvhd.end) return null;
  const version = bytes[mvhd.dataStart];
  const timescaleOffset = version === 1 ? mvhd.dataStart + 20 : mvhd.dataStart + 12;
  const durationOffset = version === 1 ? mvhd.dataStart + 24 : mvhd.dataStart + 16;
  if (version > 1 || durationOffset + (version === 1 ? 8 : 4) > mvhd.end) return null;
  const timescale = view.getUint32(timescaleOffset);
  const duration = version === 1 ? Number(view.getBigUint64(durationOffset)) : view.getUint32(durationOffset);
  if (!timescale || !Number.isFinite(duration) || duration <= 0) return null;
  return duration / timescale;
}

function readVint(bytes, offset, keepMarker = false) {
  if (offset >= bytes.length) return null;
  const first = bytes[offset];
  let mask = 0x80, length = 1;
  while (length <= 8 && !(first & mask)) { mask >>= 1; length++; }
  if (length > 8 || offset + length > bytes.length) return null;
  let value = BigInt(keepMarker ? first : first & (mask - 1));
  for (let i = 1; i < length; i++) value = (value << 8n) | BigInt(bytes[offset+i]);
  return { length, value };
}

function ebmlElements(bytes, start, end) {
  const elements = [];
  let offset = start;
  while (offset < end) {
    const id = readVint(bytes, offset, true);
    if (!id) break;
    const size = readVint(bytes, offset + id.length, false);
    if (!size) break;
    const dataStart = offset + id.length + size.length;
    const unknown = size.value === (1n << BigInt(7 * size.length)) - 1n;
    const numericSize = unknown ? end - dataStart : Number(size.value);
    if (!Number.isSafeInteger(numericSize) || numericSize < 0 || dataStart + numericSize > end) break;
    const element = { id: Number(id.value), dataStart, end: dataStart + numericSize };
    elements.push(element);
    offset = element.end;
    if (unknown) break;
  }
  return elements;
}

function webmDuration(buffer) {
  const bytes = new Uint8Array(buffer);
  const segment = ebmlElements(bytes, 0, bytes.length).find(element => element.id === 0x18538067);
  if (!segment) return null;
  const info = ebmlElements(bytes, segment.dataStart, segment.end).find(element => element.id === 0x1549a966);
  if (!info) return null;
  const children = ebmlElements(bytes, info.dataStart, info.end);
  const scaleElement = children.find(element => element.id === 0x2ad7b1);
  const durationElement = children.find(element => element.id === 0x4489);
  let timecodeScale = 1000000;
  if (scaleElement) {
    const length = scaleElement.end - scaleElement.dataStart;
    if (length < 1 || length > 8) return null;
    timecodeScale = 0;
    for (let i = scaleElement.dataStart; i < scaleElement.end; i++) timecodeScale = timecodeScale * 256 + bytes[i];
  }
  if (!durationElement || !timecodeScale) return null;
  const length = durationElement.end - durationElement.dataStart;
  const view = new DataView(buffer);
  const duration = length === 4 ? view.getFloat32(durationElement.dataStart, false) : length === 8 ? view.getFloat64(durationElement.dataStart, false) : NaN;
  if (!Number.isFinite(duration) || duration <= 0) return null;
  return duration * timecodeScale / 1e9;
}

export function getVideoDurationSeconds(buffer, mimeType) {
  const mime = String(mimeType || "").split(";")[0].trim().toLowerCase();
  if (mime === "video/mp4" || mime === "video/quicktime") return mp4Duration(buffer);
  if (mime === "video/webm") return webmDuration(buffer);
  return null;
}

export async function validateVideoDuration(file, maxSeconds = 60) {
  const duration = getVideoDurationSeconds(await file.arrayBuffer(), file.type);
  if (!Number.isFinite(duration) || duration <= 0) {
    return { ok: false, error: "Nevar droši pārbaudīt video ilgumu. Lūdzu, eksportē video MP4 vai WEBM formātā un mēģini vēlreiz." };
  }
  if (duration > maxSeconds + 0.05) {
    return { ok: false, error: "Video nedrīkst būt garāks par 60 sekundēm." };
  }
  return { ok: true, duration };
}
