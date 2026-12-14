# Multi-Chain Crypto Address Validator

Lightweight, 100% browser-local TypeScript cryptographic checksum validator covering **19 blockchain address families (70+ networks)**, built and open-sourced by [VeerSwap](https://veerswap.com/).

**Live Web Tool (100% client-side, zero upload):** [VeerSwap Multi-Chain Address & Memo/Tag Checker](https://veerswap.com/tools/address-checker)

## Why Not Regex?

Simple prefix/length regular expressions (such as `/^bc1/` or `/^T[A-Za-z0-9]{33}$/`) accept single-character typos and wrong-network addresses. This library runs real cryptographic checksums directly in Node.js or the browser so damaged addresses are rejected before funds leave a wallet.

## Supported Address Families (19)

| Family | Networks | Format / Prefix | Checksum Standard | Exchange Memo / Tag |
| --- | --- | --- | --- | --- |
| `btc` | Bitcoin | `bc1q…` / `bc1p…` / `1…` / `3…` | Bech32 / Bech32m / Base58Check | Not required |
| `evm` | Ethereum, Base, Arbitrum, BNB Chain, Polygon, Optimism, Avalanche, Scroll, etc. | `0x…` (42 chars) | 40-hex / EIP-55 | Not required (verify exact chain!) |
| `sol` | Solana | Base58 (32–44 chars) | 32-byte Ed25519 Base58 | Not required |
| `tron` | Tron | `T…` (34 chars) | Base58Check (`0x41`) | Not required |
| `xrp` | XRP Ledger | `r…` / `X…` | Ripple Base58Check | Destination Tag (`0`–`4294967295`) |
| `stellar` | Stellar | `G…` (56 chars) | StrKey Base32 + CRC16 | Memo (shared/exchange) |
| `ton` | TON | `UQ…` / `EQ…` / raw | Base64URL + CRC16 | Comment / Memo (shared/exchange) |
| `ltc` | Litecoin | `ltc1…` / `L…` / `M…` | Bech32 / Base58Check | Not required |
| `bch` | Bitcoin Cash | `bitcoincash:q…` / `1…` / `3…` | CashAddr Polymod | Not required |
| `doge` | Dogecoin | `D…` | Base58Check | Not required |
| `dash` | Dash | `X…` / `7…` | Base58Check | Not required |
| `zec` | Zcash | `t1…` / `t3…` | Transparent Base58Check | Not required |
| `sui` | Sui | `0x…` (66 chars) | 32-byte Hex | Not required |
| `aptos` | Aptos | `0x…` (66 chars) | 32-byte Hex | Not required |
| `movement` | Movement | `0x…` (66 chars) | 32-byte Move Hex | Not required |
| `starknet` | Starknet | `0x…` (up to 66 chars) | 251-bit Felt Hex | Not required |
| `cardano` | Cardano | `addr1…` | Shelley Bech32 | Not required |
| `near` | NEAR | `name.near` / 64-hex | Named / Implicit | Not required |
| `aleo` | Aleo | `aleo1…` | Bech32m | Not required |

## Usage

```ts
import { isValidAddress, isValidXrpDestinationTag } from '@veerswap/multi-chain-address-validator';

isValidAddress('bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t4', 'btc'); // true
isValidAddress('1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNb', 'btc');        // false (bad checksum)
isValidAddress('TNPeeaaFB7K9cmo4uQpcU32zGK8G1NYqeL', 'tron');       // true
isValidAddress('EQCD39VS5jcptHL8vMjEXrzGaRcCVYto7HUn4bpAOg8xqB2N', 'ton'); // true
isValidXrpDestinationTag('123456');                                 // true
```

## Further Reading & Tools

- [Browser-Local Address & Memo/Tag Checker](https://veerswap.com/tools/address-checker)
- [How to Avoid Wrong-Network Transfers](https://veerswap.com/guides/wrong-network)
- [Memo & Destination Tag Guide](https://veerswap.com/guides/memo-and-tag)
- [VeerSwap — Non-Custodial Cross-Chain Swaps Without Wallet Connection](https://veerswap.com/)

## License

MIT