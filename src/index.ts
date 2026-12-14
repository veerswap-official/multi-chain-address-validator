import { sha256 } from '@noble/hashes/sha2.js';
import { base58, base58check, base32nopad, base64, bech32, bech32m } from '@scure/base';
import { isValidClassicAddress, xAddressToClassicAddress } from 'ripple-address-codec';

export type AddressFamily =
  | 'evm' | 'btc' | 'bch' | 'ltc' | 'doge' | 'dash' | 'zec'
  | 'sol' | 'near' | 'tron' | 'ton' | 'xrp' | 'stellar'
  | 'sui' | 'aptos' | 'movement' | 'cardano' | 'starknet' | 'aleo';

const check58 = base58check(sha256);

function hasVersion(address: string, versions: readonly number[][], size = 20): boolean {
  const bytes = check58.decode(address);
  return versions.some(v => bytes.length === v.length + size && v.every((b, i) => bytes[i] === b));
}

function segwit(address: string, prefix: string): boolean {
  let decoded;
  let modern = false;
  try {
    decoded = bech32.decode(address as `${string}1${string}`);
  } catch {
    decoded = bech32m.decode(address as `${string}1${string}`);
    modern = true;
  }
  const version = decoded.words[0];
  const bytes = bech32.fromWords(decoded.words.slice(1));
  return decoded.prefix === prefix && (version === 0 ? !modern && [20, 32].includes(bytes.length) : version === 1 && modern && bytes.length === 32);
}

function crc16(bytes: Uint8Array): number {
  let crc = 0;
  for (const byte of bytes) {
    crc ^= byte << 8;
    for (let i = 0; i < 8; i++) crc = ((crc << 1) ^ ((crc & 0x8000) ? 0x1021 : 0)) & 0xffff;
  }
  return crc;
}

function isStellarAddress(address: string): boolean {
  const bytes = base32nopad.decode(address);
  const crc = crc16(bytes.slice(0, -2));
  return bytes[0] === 48 && bytes.length === 35
    && bytes.at(-2) === (crc & 255) && bytes.at(-1) === (crc >> 8)
    && bytes.slice(1, 33).some(v => v !== 0);
}

function isTonAddress(address: string): boolean {
  if (/^(0|-1):[0-9a-fA-F]{64}$/.test(address)) return !/^0+$/.test(address.split(':')[1]!);
  if (!/^[A-Za-z0-9_+/-]{48}$/.test(address)) return false;
  const bytes = base64.decode(address.replace(/-/g, '+').replace(/_/g, '/'));
  const crc = crc16(bytes.slice(0, 34));
  return bytes.length === 36 && [0x11, 0x51].includes(bytes[0]!) && [0, 255].includes(bytes[1]!)
    && bytes[34] === crc >> 8 && bytes[35] === (crc & 255) && bytes.slice(2, 34).some(v => v !== 0);
}

function isCashAddress(address: string): boolean {
  if (/^[13]/.test(address)) return hasVersion(address, [[0], [5]]);
  if (address !== address.toLowerCase() && address !== address.toUpperCase()) return false;
  const text = address.toLowerCase();
  const qualified = text.includes(':') ? text : `bitcoincash:${text}`;
  const [prefix, payload, extra] = qualified.split(':');
  if (prefix !== 'bitcoincash' || !payload || extra !== undefined) return false;
  const alphabet = 'qpzry9x8gf2tvdw0s3jn54khce6mua7l';
  const words = [...payload].map(c => alphabet.indexOf(c));
  if (words.length < 10 || words.some(v => v < 0)) return false;
  let checksum = 1n;
  const generators = [0x98f2bc8e61n, 0x79b76d99e2n, 0xf33e5fb3c4n, 0xae2eabe2a8n, 0x1e4f43e470n];
  for (const word of [...prefix].map(c => c.charCodeAt(0) & 31).concat(0, words)) {
    const high = checksum >> 35n;
    checksum = ((checksum & 0x07ffffffffn) << 5n) ^ BigInt(word);
    generators.forEach((g, i) => { if ((high >> BigInt(i)) & 1n) checksum ^= g; });
  }
  if (checksum !== 1n) return false;
  const bytes = bech32.fromWords(words.slice(0, -8));
  const version = bytes[0]!;
  return (version & 0x80) === 0 && [0, 1].includes(version >> 3) && bytes.length === 1 + [20, 24, 28, 32, 40, 48, 56, 64][version & 7]!;
}

export function isValidAddress(address: string, family: AddressFamily): boolean {
  if (!address || address.length > 256 || !/^[\x21-\x7e]+$/.test(address)) return false;
  try {
    switch (family) {
      case 'evm': return /^0x[0-9a-fA-F]{40}$/.test(address) && !/^0x0+$/.test(address);
      case 'btc': return /^bc1/i.test(address) ? segwit(address, 'bc') : hasVersion(address, [[0], [5]]);
      case 'ltc': return /^ltc1/i.test(address) ? segwit(address, 'ltc') : hasVersion(address, [[48], [50], [5]]);
      case 'bch': return isCashAddress(address);
      case 'doge': return hasVersion(address, [[30], [22]]);
      case 'dash': return hasVersion(address, [[76], [16]]);
      case 'zec': return hasVersion(address, [[0x1c, 0xb8], [0x1c, 0xbd]]);
      case 'tron': return hasVersion(address, [[0x41]]);
      case 'sol': { const bytes = base58.decode(address); return bytes.length === 32 && bytes.some(v => v !== 0); }
      case 'near': return address.length >= 2 && address.length <= 64 && /^[a-z0-9]+(?:[-_.][a-z0-9]+)*$/.test(address) && !address.endsWith('.testnet') && !/^0+$/.test(address);
      case 'ton': return isTonAddress(address);
      case 'xrp': return isValidClassicAddress(address) || !xAddressToClassicAddress(address).test;
      case 'stellar': return isStellarAddress(address);
      case 'sui': return /^(0x)?[0-9a-fA-F]{64}$/.test(address) && BigInt(address.startsWith('0x') ? address : `0x${address}`) > 0n;
      case 'aptos': return /^0x(?:[0-9a-fA-F]{64}|[1-9a-f])$/.test(address) && BigInt(address) > 0n;
      case 'movement': return /^(0x)?(?:[0-9a-fA-F]{60,64}|[1-9a-fA-F])$/.test(address) && BigInt(address.startsWith('0x') ? address : `0x${address}`) > 0n;
      case 'starknet': return /^0x[0-9a-fA-F]{1,64}$/.test(address) && BigInt(address) > 0n && BigInt(address) < (1n << 251n) + 17n * (1n << 192n) + 1n;
      case 'cardano': {
        const { prefix, words } = bech32.decode(address as `${string}1${string}`, 120);
        const bytes = bech32.fromWords(words);
        const type = bytes[0]! >> 4;
        return prefix === 'addr' && (bytes[0]! & 15) === 1 && ((type <= 3 && bytes.length === 57) || ([6, 7].includes(type) && bytes.length === 29));
      }
      case 'aleo': {
        const { prefix, words } = bech32m.decode(address as `${string}1${string}`);
        const bytes = bech32m.fromWords(words);
        return prefix === 'aleo' && bytes.length === 32 && bytes.some(v => v !== 0);
      }
    }
  } catch {
    return false;
  }
}

export function isValidXrpDestinationTag(tag: string): boolean {
  return /^(0|[1-9][0-9]{0,9})$/.test(tag) && BigInt(tag) < (1n << 32n);
}