"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

const API_BASE = (
  process.env.NEXT_PUBLIC_QTM_API_BASE ||
  "https://qtm-api.onrender.com"
).replace(/\/+$/, "");

const ROUTES = {
  substrates: () => ["GET", "/wallets"],
  events: ({ name }) => ["GET", `/wallets/${encodeURIComponent(name)}/events`],
  networks: ({ name, activation }) => [
    "GET",
    `/wallets/${encodeURIComponent(name)}/activations/${encodeURIComponent(activation)}/networks`,
  ],
  budgets: ({ name, activation }) => [
    "GET",
    `/wallets/${encodeURIComponent(name)}/activations/${encodeURIComponent(activation)}/budgets`,
  ],
  saveBudget: ({ name, activation, network }) => [
    "PUT",
    `/wallets/${encodeURIComponent(name)}/activations/${encodeURIComponent(activation)}/budgets/${encodeURIComponent(network)}`,
  ],
  miner: ({ name, activation, network }) => [
    "GET",
    `/wallets/${encodeURIComponent(name)}/activations/${encodeURIComponent(activation)}/networks/${encodeURIComponent(network)}/observation`,
  ],
  minerStart: ({ name, activation, network }) => [
    "POST",
    `/wallets/${encodeURIComponent(name)}/activations/${encodeURIComponent(activation)}/networks/${encodeURIComponent(network)}/observation`,
  ],
  minerStop: ({ name, activation, network }) => [
    "DELETE",
    `/wallets/${encodeURIComponent(name)}/activations/${encodeURIComponent(activation)}/networks/${encodeURIComponent(network)}/observation`,
  ],
  log: ({ name, activation, network }) => [
    "GET",
    `/wallets/${encodeURIComponent(name)}/activations/${encodeURIComponent(activation)}/networks/${encodeURIComponent(network)}/observation/log`,
  ],
  wirepackets: ({ name, activation, network }) => [
    "GET",
    `/wallets/${encodeURIComponent(name)}/activations/${encodeURIComponent(activation)}/networks/${encodeURIComponent(network)}/wirepackets`,
  ],
  submissionInputs: ({ name, activation, network, submission }) => [
    "GET",
    `/wallets/${encodeURIComponent(name)}/activations/${encodeURIComponent(activation)}/networks/${encodeURIComponent(network)}/wirepackets/${encodeURIComponent(submission)}/inputs`,
  ],
  submissionPsbt: ({ name, activation, network, submission }) => [
    "GET",
    `/wallets/${encodeURIComponent(name)}/activations/${encodeURIComponent(activation)}/networks/${encodeURIComponent(network)}/wirepackets/${encodeURIComponent(submission)}/psbt`,
  ],
  submissionTransaction: ({ name, activation, network, submission }) => [
    "GET",
    `/wallets/${encodeURIComponent(name)}/activations/${encodeURIComponent(activation)}/networks/${encodeURIComponent(network)}/wirepackets/${encodeURIComponent(submission)}/transaction`,
  ],
  signing: ({ name, activation, network, submission }) => [
    "GET",
    `/wallets/${encodeURIComponent(name)}/activations/${encodeURIComponent(activation)}/networks/${encodeURIComponent(network)}/wirepacket/${encodeURIComponent(submission)}/signing`,
  ],
  networkBoard: ({ name, activation, network }) => [
    "GET",
    `/wallets/${encodeURIComponent(name)}/activations/${encodeURIComponent(activation)}/networks/${encodeURIComponent(network)}/payload-board`,
  ],
  activationBoard: ({ name, activation }) => [
    "GET",
    `/wallets/${encodeURIComponent(name)}/activations/${encodeURIComponent(activation)}/payload-board`,
  ],
};

const btn =
  "inline-flex min-h-[34px] items-center justify-center rounded-xl border px-3.5 py-1.5 text-xs font-medium transition-all duration-200 ease-out active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-zinc-400/40 disabled:pointer-events-none disabled:opacity-40";
const btnNeutral = `${btn} border-zinc-200/90 bg-white text-zinc-800 shadow-2xs hover:border-zinc-300 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:border-zinc-700 dark:hover:bg-zinc-800/80`;
const btnCompactAction =
  "inline-flex min-h-[30px] items-center justify-center rounded-lg border border-zinc-200/90 bg-white px-2.5 py-1 text-[11px] font-medium text-zinc-800 shadow-2xs transition-colors duration-200 ease-out hover:border-zinc-300 hover:bg-zinc-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400/40 disabled:pointer-events-none disabled:opacity-40 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:border-zinc-700 dark:hover:bg-zinc-800/80";
const btnTx =
  "inline-flex min-h-[30px] items-center justify-center rounded-lg border border-emerald-500/80 bg-transparent px-2.5 py-1 text-[11px] font-medium text-emerald-700 transition-colors duration-200 ease-out hover:border-emerald-400 hover:bg-emerald-50/50 active:border-emerald-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/40 disabled:pointer-events-none disabled:opacity-40 dark:border-emerald-500/70 dark:bg-transparent dark:text-emerald-300 dark:hover:border-emerald-400 dark:hover:bg-emerald-950/40 dark:active:border-emerald-300 dark:focus-visible:ring-emerald-500/30";
const btnSign =
  "inline-flex min-h-[30px] items-center justify-center rounded-lg border border-emerald-200/70 bg-transparent px-2.5 py-1 text-[11px] font-medium text-zinc-800 transition-colors duration-200 ease-out hover:border-emerald-300 active:border-emerald-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300/30 disabled:pointer-events-none disabled:opacity-40 dark:border-emerald-800/60 dark:bg-transparent dark:text-zinc-100 dark:hover:border-emerald-700/80 dark:active:border-emerald-600 dark:focus-visible:ring-emerald-500/25";
const btnPrimary = `${btn} border-zinc-900 bg-zinc-900 text-white shadow-2xs hover:bg-zinc-800 dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200`;
const btnSuccess = `${btn} border-emerald-200/90 bg-emerald-50/90 text-emerald-700 hover:border-emerald-300 hover:bg-emerald-100/80 dark:border-emerald-900/70 dark:bg-emerald-950/60 dark:text-emerald-300 dark:hover:bg-emerald-950/90`;
const btnError = `${btn} border-rose-200/90 bg-rose-50/90 text-rose-700 hover:border-rose-300 hover:bg-rose-100/80 dark:border-rose-900/70 dark:bg-rose-950/60 dark:text-rose-300 dark:hover:bg-rose-950/90`;

const card =
  "w-full min-w-0 overflow-hidden rounded-2xl border border-zinc-200/90 bg-white/95 p-3 shadow-2xs transition-colors duration-200 dark:border-zinc-800/90 dark:bg-zinc-900/90 sm:p-4";
const subCard =
  "w-full min-w-0 overflow-hidden rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-2.5 transition-colors duration-200 dark:border-zinc-800/80 dark:bg-zinc-950/60 sm:p-3";
const metricBox =
  "min-w-0 overflow-hidden rounded-xl border border-zinc-200/80 bg-zinc-50/90 px-2.5 py-2 transition-colors duration-200 dark:border-zinc-800/80 dark:bg-zinc-950/70";

const errText = "text-xs font-medium text-rose-600 dark:text-rose-300";
const okText = "text-xs font-medium text-emerald-600 dark:text-emerald-300";

const LONG_PRESS_MS = 550;
const PACKET_CONCURRENCY = 3;

function normalizeActivationId(raw) {
  if (raw == null) return null;
  if (typeof raw === "object") {
    raw = raw.activation ?? raw.id ?? raw.sequence ?? raw.event ?? null;
  }
  if (raw == null || typeof raw === "boolean") return null;
  const str = String(raw).trim();
  if (!/^\d+$/.test(str)) return null;
  const num = Number(str);
  if (!Number.isSafeInteger(num) || num <= 0) return null;
  return num;
}

const activationId = (event) => normalizeActivationId(event);

function validateActivationNetworkResponse(
  networkData,
  requestedSubstrate,
  requestedActivation
) {
  if (!networkData || typeof networkData !== "object") {
    throw new Error("Invalid activation network response payload.");
  }
  if (
    typeof networkData.substrate !== "string" ||
    networkData.substrate !== requestedSubstrate
  ) {
    throw new Error(
      `Substrate mismatch in activation response: expected "${requestedSubstrate}".`
    );
  }
  const responseActivation = normalizeActivationId(networkData.activation);
  if (
    responseActivation === null ||
    responseActivation !== Number(requestedActivation)
  ) {
    throw new Error(
      `Activation mismatch in activation response: expected ${requestedActivation}.`
    );
  }
  if (!Array.isArray(networkData.networks)) {
    throw new Error("Activation response networks must be an array.");
  }
  const networks = networkData.networks.filter(
    (network) => typeof network === "string" && network.trim().length > 0
  );
  if (networks.length !== networkData.networks.length) {
    throw new Error("Activation response contains invalid network identifier.");
  }

  const event = networkData.event;
  if (
    !event ||
    typeof event !== "object" ||
    event.dimension == null ||
    event.retained_mass == null ||
    event.delta == null
  ) {
    throw new Error(
      "Activation response is missing required event metrics (dimension, retained_mass, delta)."
    );
  }

  return {
    substrate: requestedSubstrate,
    activation: responseActivation,
    networks,
    event: {
      ...event,
      dimension: event.dimension,
      retained_mass: event.retained_mass,
      delta: event.delta,
    },
  };
}

async function writeClipboardText(text) {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return true;
  }
  if (typeof document === "undefined") return false;
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.opacity = "0";
  document.body.appendChild(area);
  area.select();
  const ok = document.execCommand("copy");
  document.body.removeChild(area);
  return ok;
}

function useTapOrLongPress(onTap, onLongPress) {
  const timerRef = useRef(null);
  const firedRef = useRef(false);
  const startRef = useRef({ x: 0, y: 0 });

  const clear = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => clear, [clear]);

  const onPointerDown = useCallback(
    (e) => {
      firedRef.current = false;
      startRef.current = { x: e.clientX, y: e.clientY };
      clear();
      timerRef.current = setTimeout(() => {
        firedRef.current = true;
        onLongPress();
      }, LONG_PRESS_MS);
    },
    [clear, onLongPress]
  );

  const onPointerMove = useCallback(
    (e) => {
      if (!timerRef.current) return;
      if (
        Math.abs(e.clientX - startRef.current.x) > 10 ||
        Math.abs(e.clientY - startRef.current.y) > 10
      ) {
        clear();
      }
    },
    [clear]
  );

  const onPointerUp = useCallback(() => {
    const wasLongPress = firedRef.current;
    clear();
    if (!wasLongPress) onTap();
  }, [clear, onTap]);

  const onContextMenu = useCallback(
    (e) => {
      e.preventDefault();
      onLongPress();
    },
    [onLongPress]
  );

  return {
    onPointerDown,
    onPointerMove,
    onPointerUp,
    onPointerCancel: clear,
    onContextMenu,
  };
}

function PersistedObjectInspector({ item, onNotify }) {
  const [expanded, setExpanded] = useState(false);

  const serialized = useMemo(
    () => (item ? JSON.stringify(item, null, 2) : ""),
    [item]
  );

  const handleTap = useCallback(() => {
    setExpanded((prev) => !prev);
  }, []);

  const handleLongPress = useCallback(async () => {
    setExpanded(true);
    try {
      const ok = await writeClipboardText(serialized);
      onNotify?.(
        ok ? "Copied full transaction JSON." : "Unable to copy JSON."
      );
    } catch {
      onNotify?.("Unable to copy JSON.");
    }
  }, [serialized, onNotify]);

  const gestures = useTapOrLongPress(handleTap, handleLongPress);

  if (!item) return null;

  return (
    <div className="min-w-0 rounded-lg border border-zinc-200/80 bg-zinc-50/70 p-2 dark:border-zinc-800/80 dark:bg-zinc-950/60">
      <div
        role="button"
        tabIndex={0}
        aria-expanded={expanded}
        {...gestures}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            handleTap();
          }
        }}
        className="flex min-w-0 cursor-pointer select-none items-center justify-between gap-2 rounded-md py-1 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400/50"
      >
        <div className="min-w-0">
          <div className="text-[11px] font-semibold text-zinc-800 dark:text-zinc-100">
            Persisted object
          </div>
          <div className="truncate text-[10px] text-zinc-500">
            Tap to {expanded ? "collapse" : "expand"} · Long-press to copy JSON
          </div>
        </div>
        <span className="shrink-0 rounded-md border border-zinc-200/80 bg-white px-2 py-0.5 text-[10px] font-medium text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
          {expanded ? "Hide" : "Inspect"}
        </span>
      </div>

      {expanded && (
        <div className="mt-2 min-w-0 border-t border-zinc-200/70 pt-2 dark:border-zinc-800/80">
          <div className="mb-1.5 flex justify-end">
            <button
              type="button"
              className={btnCompactAction}
              onClick={handleLongPress}
            >
              Copy JSON
            </button>
          </div>
          <pre className="max-h-[55dvh] max-w-full overflow-auto overscroll-contain whitespace-pre-wrap break-all rounded-lg border border-zinc-200/90 bg-white p-2 font-mono text-[10px] leading-relaxed text-zinc-800 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200">
            {serialized}
          </pre>
        </div>
      )}
    </div>
  );
}

async function req([method, path], body, signal) {
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    signal,
    cache: "no-store",
  });
  const text = await res.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }
  if (!res.ok) {
    throw new Error(
      data?.error ||
        data?.message ||
        (typeof data === "string" ? data : `HTTP ${res.status}`)
    );
  }
  return data;
}

async function reqBytes([method, path], signal) {
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    signal,
    cache: "no-store",
  });
  if (!res.ok) {
    const message = await res.text();
    let data;
    try {
      data = JSON.parse(message);
    } catch {
      data = message;
    }
    throw new Error(
      data?.error ||
        data?.message ||
        (typeof data === "string" ? data : `HTTP ${res.status}`)
    );
  }
  const buffer = await res.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const hex = Array.from(bytes)
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
  return {
    byte_length: bytes.length,
    hex,
  };
}

function hexToBytes(hex) {
  if (
    typeof hex !== "string" ||
    hex.length % 2 !== 0 ||
    !/^[0-9a-f]*$/i.test(hex)
  ) {
    throw new Error("Invalid transaction hexadecimal data.");
  }

  return Uint8Array.from(
    hex.match(/.{2}/g)?.map((byte) => parseInt(byte, 16)) || []
  );
}

function bytesToHex(bytes) {
  return Array.from(bytes)
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function decodeBitcoinTransaction(hex) {
  const bytes = hexToBytes(hex);
  let offset = 0;

  function requireBytes(length) {
    if (
      !Number.isSafeInteger(length) ||
      length < 0 ||
      offset + length > bytes.length
    ) {
      throw new Error("Unexpected end of persisted transaction.");
    }
  }

  function readByte() {
    requireBytes(1);
    return bytes[offset++];
  }

  function readBytes(length) {
    requireBytes(length);
    const result = bytes.slice(offset, offset + length);
    offset += length;
    return result;
  }

  function readU16LE() {
    return readByte() | (readByte() << 8);
  }

  function readU32LE() {
    return (
      (readByte() |
        (readByte() << 8) |
        (readByte() << 16) |
        (readByte() << 24)) >>>
      0
    );
  }

  function readU64LE() {
    let value = 0n;
    for (let i = 0; i < 8; i++) {
      value |= BigInt(readByte()) << BigInt(i * 8);
    }
    return value;
  }

  function readVarInt() {
    const first = readByte();
    if (first < 0xfd) return first;
    if (first === 0xfd) return readU16LE();
    if (first === 0xfe) return readU32LE();
    const value = readU64LE();
    if (value > BigInt(Number.MAX_SAFE_INTEGER)) {
      throw new Error("Transaction vector is too large to decode.");
    }
    return Number(value);
  }

  function readVarBytes() {
    return readBytes(readVarInt());
  }

  const version = readU32LE();
  let segwit = false;
  if (bytes[offset] === 0x00 && bytes[offset + 1] !== 0x00) {
    offset += 2;
    segwit = true;
  }

  const inputCount = readVarInt();
  const inputs = [];
  for (let index = 0; index < inputCount; index++) {
    const txid = bytesToHex(readBytes(32).reverse());
    const vout = readU32LE();
    const scriptSig = bytesToHex(readVarBytes());
    const sequence = readU32LE();
    inputs.push({
      index,
      txid,
      vout,
      script_sig: scriptSig,
      sequence,
      witness: [],
    });
  }

  const outputCount = readVarInt();
  const outputs = [];
  for (let index = 0; index < outputCount; index++) {
    const value_sat = readU64LE();
    const script_pubkey = bytesToHex(readVarBytes());
    outputs.push({
      index,
      value_sat,
      script_pubkey,
    });
  }

  if (segwit) {
    for (let index = 0; index < inputCount; index++) {
      const witnessCount = readVarInt();
      const witness = [];
      for (let item = 0; item < witnessCount; item++) {
        witness.push(bytesToHex(readVarBytes()));
      }
      inputs[index].witness = witness;
    }
  }

  const locktime = readU32LE();
  if (offset !== bytes.length) {
    throw new Error("Persisted transaction contains unexpected trailing bytes.");
  }

  return {
    version,
    segwit,
    inputs,
    outputs,
    locktime,
  };
}

function ripemd160(input) {
  const R1 = [
    0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15,
    7, 4, 13, 1, 10, 6, 15, 3, 12, 0, 9, 5, 2, 14, 11, 8,
    3, 10, 14, 4, 9, 15, 8, 1, 2, 7, 0, 6, 13, 11, 5, 12,
    1, 9, 11, 10, 0, 8, 12, 4, 13, 3, 7, 15, 14, 5, 6, 2,
    4, 0, 5, 9, 7, 12, 2, 10, 14, 1, 3, 8, 11, 6, 15, 13,
  ];
  const R2 = [
    5, 14, 7, 0, 9, 2, 11, 4, 13, 6, 15, 8, 1, 10, 3, 12,
    6, 11, 3, 7, 0, 13, 5, 10, 14, 15, 8, 12, 4, 9, 1, 2,
    15, 5, 1, 3, 7, 14, 6, 9, 11, 8, 12, 2, 10, 0, 4, 13,
    8, 6, 4, 1, 3, 11, 15, 0, 5, 12, 2, 13, 9, 7, 10, 14,
    12, 15, 10, 4, 1, 5, 8, 7, 6, 2, 13, 14, 0, 3, 9, 11,
  ];
  const S1 = [
    11, 14, 15, 12, 5, 8, 7, 9, 11, 13, 14, 15, 6, 7, 9, 8,
    7, 6, 8, 13, 11, 9, 7, 15, 7, 12, 15, 9, 11, 7, 13, 12,
    11, 13, 6, 7, 14, 9, 13, 15, 14, 8, 13, 6, 5, 12, 7, 5,
    11, 12, 14, 15, 14, 15, 9, 8, 9, 14, 5, 6, 8, 6, 5, 12,
    9, 15, 5, 11, 6, 8, 13, 12, 5, 12, 13, 14, 11, 8, 5, 6,
  ];
  const S2 = [
    8, 9, 9, 11, 13, 15, 15, 5, 7, 7, 8, 11, 14, 14, 12, 6,
    9, 13, 15, 7, 12, 8, 9, 11, 7, 7, 12, 7, 6, 15, 13, 11,
    9, 7, 15, 11, 8, 6, 6, 14, 12, 13, 5, 14, 13, 13, 7, 5,
    15, 5, 8, 11, 14, 14, 6, 14, 6, 9, 12, 9, 12, 5, 15, 8,
    8, 5, 12, 9, 12, 5, 14, 6, 8, 13, 6, 5, 15, 13, 11, 11,
  ];
  const K1 = [0, 0x5a827999, 0x6ed9eba1, 0x8f1bbcdc, 0xa953fd4e];
  const K2 = [0x50a28be6, 0x5c4dd124, 0x6d703ef3, 0x7a6d76e9, 0];

  const rol = (value, shift) => (value << shift) | (value >>> (32 - shift));

  function f(round, x, y, z) {
    switch (round) {
      case 0:
        return x ^ y ^ z;
      case 1:
        return (x & y) | (~x & z);
      case 2:
        return (x | ~y) ^ z;
      case 3:
        return (x & z) | (y & ~z);
      default:
        return x ^ (y | ~z);
    }
  }

  const bitLength = BigInt(input.length) * 8n;
  const paddedLength = Math.ceil((input.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLength);
  padded.set(input);
  padded[input.length] = 0x80;

  for (let i = 0; i < 8; i++) {
    padded[paddedLength - 8 + i] = Number((bitLength >> BigInt(i * 8)) & 0xffn);
  }

  let h0 = 0x67452301;
  let h1 = 0xefcdab89;
  let h2 = 0x98badcfe;
  let h3 = 0x10325476;
  let h4 = 0xc3d2e1f0;

  for (let offset = 0; offset < padded.length; offset += 64) {
    const words = new Int32Array(16);
    for (let i = 0; i < 16; i++) {
      const p = offset + i * 4;
      words[i] =
        padded[p] |
        (padded[p + 1] << 8) |
        (padded[p + 2] << 16) |
        (padded[p + 3] << 24);
    }

    let a = h0,
      b = h1,
      c = h2,
      d = h3,
      e = h4;
    let aa = h0,
      bb = h1,
      cc = h2,
      dd = h3,
      ee = h4;

    for (let j = 0; j < 80; j++) {
      const round = Math.floor(j / 16);
      let t =
        (rol((a + f(round, b, c, d) + words[R1[j]] + K1[round]) | 0, S1[j]) +
          e) |
        0;
      a = e;
      e = d;
      d = rol(c, 10);
      c = b;
      b = t;

      t =
        (rol(
          (aa + f(4 - round, bb, cc, dd) + words[R2[j]] + K2[round]) | 0,
          S2[j]
        ) +
          ee) |
        0;
      aa = ee;
      ee = dd;
      dd = rol(cc, 10);
      cc = bb;
      bb = t;
    }

    const t = (h1 + c + dd) | 0;
    h1 = (h2 + d + ee) | 0;
    h2 = (h3 + e + aa) | 0;
    h3 = (h4 + a + bb) | 0;
    h4 = (h0 + b + cc) | 0;
    h0 = t;
  }

  return [h0, h1, h2, h3, h4]
    .map((word) =>
      [
        word & 0xff,
        (word >>> 8) & 0xff,
        (word >>> 16) & 0xff,
        (word >>> 24) & 0xff,
      ]
        .map((byte) => byte.toString(16).padStart(2, "0"))
        .join("")
    )
    .join("");
}

async function hash160Hex(publicKeyHex) {
  const publicKey = hexToBytes(publicKeyHex);
  const sha256 = await crypto.subtle.digest("SHA-256", publicKey);
  return ripemd160(new Uint8Array(sha256));
}

function JsonPanel({ title, value, error }) {
  const [copied, setCopied] = useState(false);

  if (value == null && !error) return null;

  const formatted =
    typeof value === "string" ? value : JSON.stringify(value, null, 2);

  async function copy() {
    try {
      const ok = await writeClipboardText(formatted);
      setCopied(ok);
      if (ok) {
        setTimeout(() => setCopied(false), 1400);
      }
    } catch {
      setCopied(false);
    }
  }

  return (
    <details className={`mt-2 min-w-0 ${subCard}`}>
      <summary className="flex min-h-9 cursor-pointer list-none items-center justify-between gap-2 [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 truncate text-xs font-semibold text-zinc-700 dark:text-zinc-200">
          {title}
        </span>
        <span className="shrink-0 text-[10px] text-zinc-500">
          {error ? "Error" : "Inspect"}
        </span>
      </summary>

      <div className="mt-2 min-w-0 border-t border-zinc-200/70 pt-2 dark:border-zinc-800/80">
        <div className="mb-1.5 flex justify-end">
          {!error && (
            <button type="button" onClick={copy} className={btnCompactAction}>
              {copied ? "Copied" : "Copy"}
            </button>
          )}
        </div>

        {error ? (
          <p className={`whitespace-pre-wrap break-words ${errText}`}>{error}</p>
        ) : (
          <pre className="max-h-[55dvh] max-w-full overflow-auto overscroll-contain whitespace-pre-wrap break-all rounded-lg border border-zinc-200/90 bg-white p-2 font-mono text-[10px] leading-relaxed text-zinc-800 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200">
            {formatted}
          </pre>
        )}
      </div>
    </details>
  );
}

function SubmissionPsbtPanel({ data, inputs, packets, loading, error }) {
  if (!loading && !error && !data) return null;

  const inputList = Array.isArray(inputs) ? inputs : [];
  const outputList = Array.isArray(packets) ? packets : [];
  const inputTotal = inputList.reduce(
    (sum, item) => sum + BigInt(item?.value ?? 0),
    0n
  );
  const outputTotal = outputList.reduce(
    (sum, item) => sum + BigInt(item?.value_sat ?? 0),
    0n
  );
  const fee =
    inputList.length > 0 && outputList.length > 0
      ? inputTotal - outputTotal
      : null;

  return (
    <details open className={`mt-2 min-w-0 ${subCard}`}>
      <summary className="flex min-h-9 cursor-pointer list-none items-center justify-between gap-2 [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 truncate text-xs font-semibold text-zinc-800 dark:text-zinc-100">
          Persisted TX
        </span>
        {data && (
          <span className="shrink-0 rounded-md border border-zinc-200/80 bg-white px-2 py-0.5 font-mono text-[10px] tabular-nums text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
            {data.byte_length.toLocaleString()} bytes
          </span>
        )}
      </summary>

      <div className="mt-2 min-w-0 space-y-2 border-t border-zinc-200/70 pt-2 dark:border-zinc-800/80">
        {loading ? (
          <p className="animate-pulse text-xs text-zinc-500">Loading TX…</p>
        ) : error ? (
          <p className={`whitespace-pre-wrap break-words ${errText}`}>{error}</p>
        ) : data ? (
          <>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              {[
                ["Inputs", inputList.length],
                ["Outputs", outputList.length],
                ["Input value", `${inputTotal.toString()} sat`],
                ["Output value", `${outputTotal.toString()} sat`],
              ].map(([label, value]) => (
                <div key={label} className={metricBox}>
                  <div className="text-[10px] text-zinc-500">{label}</div>
                  <div className="mt-0.5 break-all text-xs font-semibold tabular-nums">
                    {value}
                  </div>
                </div>
              ))}
            </div>
            {fee !== null && (
              <div className={metricBox}>
                <div className="text-[10px] text-zinc-500">
                  Input minus output value
                </div>
                <div className="mt-0.5 text-xs font-semibold tabular-nums">
                  {fee.toString()} sat
                </div>
              </div>
            )}
            <details className="min-w-0">
              <summary className="cursor-pointer select-none text-[11px] font-medium text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300">
                TX serialized hex
              </summary>
              <pre className="mt-1.5 max-h-[55dvh] max-w-full overflow-auto overscroll-contain whitespace-pre-wrap break-all rounded-lg border border-zinc-200/90 bg-white p-2 font-mono text-[10px] leading-relaxed text-zinc-800 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200">
                {data.hex}
              </pre>
            </details>
          </>
        ) : null}
      </div>
    </details>
  );
}

function SubmissionTransactionPanel({
  submission,
  data,
  loading,
  error,
  onNotify,
}) {
  const [inputChecks, setInputChecks] = useState({});

  const decoded = data?.decoded;
  const inputs = Array.isArray(decoded?.inputs) ? decoded.inputs : [];
  const outputs = Array.isArray(decoded?.outputs) ? decoded.outputs : [];
  const persistedInputs = Array.isArray(data?.inputs) ? data.inputs : [];

  useEffect(() => {
    let cancelled = false;

    async function verifyInputs() {
      const checks = {};

      for (let index = 0; index < inputs.length; index++) {
        const input = inputs[index];
        const persistedInput =
          persistedInputs.find(
            (item) => Number(item?.input_index) === index
          ) || persistedInputs[index];

        const outpointTxid =
          persistedInput?.previous_output_txid || input.txid;
        const outpointVout =
          persistedInput?.previous_output_vout ?? input.vout;
        const outpointKey = `${String(outpointTxid || "").toLowerCase()}:${Number(outpointVout)}`;

        const scriptPubkey = String(
          persistedInput?.previous_output_script_pubkey ||
            persistedInput?.script_pubkey ||
            data?.prevoutScripts?.[outpointKey] ||
            ""
        )
          .replace(/^0x/i, "")
          .toLowerCase();

        const witness =
          input.witness?.length > 0
            ? input.witness
            : Array.isArray(persistedInput?.witness)
              ? persistedInput.witness
              : [];

        const publicKey = [...witness]
          .reverse()
          .find(
            (item) =>
              /^(02|03)[0-9a-f]{64}$/i.test(item) ||
              /^04[0-9a-f]{128}$/i.test(item)
          );

        const p2wpkh = /^0014([0-9a-f]{40})$/i.exec(scriptPubkey);
        const p2pkh = /^76a914([0-9a-f]{40})88ac$/i.exec(scriptPubkey);
        const expectedHash = p2wpkh?.[1] || p2pkh?.[1] || null;

        if (!publicKey) {
          checks[index] = {
            status: "NO WITNESS PUBLIC KEY",
            publicKey: null,
            scriptPubkey,
          };
          continue;
        }

        if (!scriptPubkey) {
          checks[index] = {
            status: "NO PREVOUT SCRIPT",
            publicKey,
            scriptPubkey: "",
          };
          continue;
        }

        if (!expectedHash) {
          checks[index] = {
            status: "UNSUPPORTED SCRIPT",
            publicKey,
            scriptPubkey,
          };
          continue;
        }

        try {
          const actualHash = await hash160Hex(publicKey);
          checks[index] = {
            status:
              actualHash.toLowerCase() === expectedHash.toLowerCase()
                ? "MATCH"
                : "MISMATCH",
            publicKey,
            scriptPubkey,
            expectedHash,
            actualHash,
          };
        } catch {
          checks[index] = {
            status: "HASH CHECK FAILED",
            publicKey,
            scriptPubkey,
          };
        }
      }

      if (!cancelled) setInputChecks(checks);
    }

    setInputChecks({});
    verifyInputs();

    return () => {
      cancelled = true;
    };
  }, [data, inputs, persistedInputs]);

  if (!loading && !error && !data) return null;

  return (
    <details open className={`mt-2 min-w-0 ${subCard}`}>
      <summary className="flex min-h-9 cursor-pointer list-none items-center justify-between gap-2 [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 truncate text-xs font-semibold text-zinc-800 dark:text-zinc-100">
          Persisted transaction · Submission #{submission}
        </span>
        {data && (
          <span className="shrink-0 rounded-md border border-zinc-200/80 bg-white px-2 py-0.5 font-mono text-[10px] tabular-nums text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
            {data.byte_length?.toLocaleString()} bytes
          </span>
        )}
      </summary>

      <div className="mt-2 min-w-0 space-y-2 border-t border-zinc-200/70 pt-2 dark:border-zinc-800/80">
        {loading ? (
          <p className="animate-pulse text-xs text-zinc-500">
            Loading persisted transaction #{submission}…
          </p>
        ) : error ? (
          <p className={`whitespace-pre-wrap break-words ${errText}`}>{error}</p>
        ) : decoded ? (
          <>
            <div className="grid grid-cols-3 gap-1.5">
              <div className={metricBox}>
                <div className="text-[10px] text-zinc-500">Inputs</div>
                <div className="mt-0.5 text-xs font-semibold tabular-nums">
                  {inputs.length}
                </div>
              </div>
              <div className={metricBox}>
                <div className="text-[10px] text-zinc-500">Outputs</div>
                <div className="mt-0.5 text-xs font-semibold tabular-nums">
                  {outputs.length}
                </div>
              </div>
              <div className={metricBox}>
                <div className="text-[10px] text-zinc-500">SegWit</div>
                <div className="mt-0.5 text-xs font-semibold">
                  {decoded.segwit ? "Yes" : "No"}
                </div>
              </div>
            </div>

            <details className="min-w-0 rounded-lg border border-zinc-200/80 bg-white p-2 dark:border-zinc-800 dark:bg-zinc-900/90">
              <summary className="cursor-pointer select-none text-[11px] font-semibold text-zinc-800 dark:text-zinc-100">
                Transaction inputs ({inputs.length})
              </summary>
              <div className="mt-2 space-y-1.5">
                {!inputs.length ? (
                  <p className="text-xs text-zinc-500">No decoded inputs.</p>
                ) : (
                  inputs.map((input, index) => {
                    const persistedInput =
                      persistedInputs.find(
                        (item) => Number(item?.input_index) === index
                      ) || persistedInputs[index];
                    const check = inputChecks[index];
                    const txid =
                      persistedInput?.previous_output_txid || input.txid;
                    const vout =
                      persistedInput?.previous_output_vout ?? input.vout;

                    return (
                      <div
                        key={`transaction-${submission}-input-${index}`}
                        className="min-w-0 space-y-1.5 rounded-lg border border-zinc-200/80 bg-zinc-50/70 p-2 dark:border-zinc-800 dark:bg-zinc-950/60"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <span className="text-[11px] font-semibold text-zinc-900 dark:text-zinc-100">
                            Input #{index}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              check?.status === "MATCH"
                                ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300"
                                : check?.status === "MISMATCH"
                                  ? "bg-rose-50 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300"
                                  : "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
                            }`}
                          >
                            {check?.status || "Checking HASH160…"}
                          </span>
                        </div>

                        <div className="grid gap-1.5 text-[11px] sm:grid-cols-2">
                          <div className="min-w-0">
                            <div className="text-[10px] text-zinc-500">
                              Previous output
                            </div>
                            <div className="break-all font-mono text-[10px] text-zinc-800 dark:text-zinc-200">
                              {txid}:{vout}
                            </div>
                          </div>

                          <div className="min-w-0">
                            <div className="text-[10px] text-zinc-500">
                              Input value
                            </div>
                            <div className="font-mono text-[10px] tabular-nums text-zinc-800 dark:text-zinc-200">
                              {persistedInput?.value != null
                                ? `${persistedInput.value} sat`
                                : "Not supplied by input record"}
                            </div>
                          </div>

                          <div className="min-w-0">
                            <div className="text-[10px] text-zinc-500">
                              Witness public key
                            </div>
                            <pre className="mt-0.5 max-w-full overflow-x-auto whitespace-pre-wrap break-all rounded border border-zinc-200/80 bg-white p-1.5 font-mono text-[10px] leading-snug text-zinc-800 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200">
                              {check?.publicKey ||
                                "No public key found in witness"}
                            </pre>
                          </div>

                          <div className="min-w-0">
                            <div className="text-[10px] text-zinc-500">
                              Previous-output scriptPubKey
                            </div>
                            <pre className="mt-0.5 max-w-full overflow-x-auto whitespace-pre-wrap break-all rounded border border-zinc-200/80 bg-white p-1.5 font-mono text-[10px] leading-snug text-zinc-800 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200">
                              {check?.scriptPubkey ||
                                "Not available for this outpoint"}
                            </pre>
                          </div>

                          {check?.expectedHash && (
                            <div className="min-w-0 sm:col-span-2">
                              <div className="text-[10px] text-zinc-500">
                                Expected HASH160 · actual HASH160
                              </div>
                              <div className="mt-0.5 break-all font-mono text-[10px] text-zinc-800 dark:text-zinc-200">
                                {check.expectedHash}
                                <span className="mx-1 text-zinc-400">/</span>
                                {check.actualHash || "Calculating…"}
                              </div>
                            </div>
                          )}
                        </div>

                        <PersistedObjectInspector
                          item={{
                            submission,
                            input_index: index,
                            outpoint: `${txid}:${vout}`,
                            persisted_input: persistedInput ?? null,
                            decoded_input: input,
                            verification: check ?? null,
                          }}
                          onNotify={onNotify}
                        />
                      </div>
                    );
                  })
                )}
              </div>
            </details>

            <details className="min-w-0 rounded-lg border border-zinc-200/80 bg-white p-2 dark:border-zinc-800 dark:bg-zinc-900/90">
              <summary className="cursor-pointer select-none text-[11px] font-semibold text-zinc-800 dark:text-zinc-100">
                Transaction outputs ({outputs.length})
              </summary>
              <div className="mt-2">
                {!outputs.length ? (
                  <p className="text-xs text-zinc-500">No decoded outputs.</p>
                ) : (
                  <div className="overflow-x-auto rounded-lg border border-zinc-200/90 bg-white dark:border-zinc-800 dark:bg-zinc-900">
                    <table className="w-full min-w-[540px] border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-zinc-200 bg-zinc-50/70 text-[11px] text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950/60">
                          <th className="px-2 py-1.5 font-medium">Output</th>
                          <th className="px-2 py-1.5 font-medium">Index</th>
                          <th className="px-2 py-1.5 font-medium">
                            Value (sat)
                          </th>
                          <th className="px-2 py-1.5 font-medium">
                            Script Pubkey
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {outputs.map((output) => (
                          <tr
                            key={`transaction-${submission}-output-${output.index}`}
                            className="border-b border-zinc-100 transition-colors last:border-0 hover:bg-zinc-50/80 dark:border-zinc-800/60 dark:hover:bg-zinc-800/40"
                          >
                            <td className="px-2 py-1.5">
                              <span
                                title="Persisted transaction output"
                                className="inline-block h-2.5 w-2.5 rounded-full bg-emerald-500 align-middle"
                              />
                            </td>
                            <td className="px-2 py-1.5 tabular-nums">
                              {output.index}
                            </td>
                            <td className="px-2 py-1.5 font-mono tabular-nums">
                              {output.value_sat.toLocaleString()}
                            </td>
                            <td className="max-w-[20rem] px-2 py-1.5">
                              <div className="break-all font-mono text-[11px]">
                                {output.script_pubkey || "—"}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </details>

            {data.hex && (
              <details className="min-w-0">
                <summary className="cursor-pointer select-none text-[11px] font-medium text-zinc-500 transition-colors hover:text-zinc-700 dark:hover:text-zinc-300">
                  Persisted transaction hex
                </summary>
                <pre className="mt-1.5 max-h-[55dvh] max-w-full overflow-auto overscroll-contain whitespace-pre-wrap break-all rounded-lg border border-zinc-200/90 bg-white p-2 font-mono text-[10px] leading-relaxed text-zinc-800 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200">
                  {data.hex}
                </pre>
              </details>
            )}
          </>
        ) : null}
      </div>
    </details>
  );
}

const parseMaxEvents = (budget) => {
  const n = Number(budget?.max_events);
  return Number.isSafeInteger(n) && n > 0 ? n : 1;
};

function compactIds(ids) {
  if (!ids.length) return "—";
  const ranges = [];
  let start = ids[0];
  let end = ids[0];
  for (let i = 1; i < ids.length; i++) {
    if (ids[i] === end + 1) {
      end = ids[i];
    } else {
      ranges.push(start === end ? `${start}` : `${start}–${end}`);
      start = end = ids[i];
    }
  }
  ranges.push(start === end ? `${start}` : `${start}–${end}`);
  return ranges.join(", ");
}

function SubmissionInputsPanel({ items, loading, error }) {
  if (!loading && !error && !Array.isArray(items)) return null;
  const list = Array.isArray(items) ? items : [];

  return (
    <details open className={`mt-2 min-w-0 ${subCard}`}>
      <summary className="flex min-h-9 cursor-pointer list-none items-center justify-between gap-2 [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 truncate text-xs font-semibold text-zinc-700 dark:text-zinc-200">
          Persisted inputs
        </span>
        <div className="flex shrink-0 items-center gap-1.5">
          {list.length > 0 ? (
            list.map((inp, idx) => (
              <span
                key={inp?.input_index ?? idx}
                title={`Input #${inp?.input_index ?? idx}`}
                className="inline-block h-2.5 w-2.5 rounded-full bg-blue-600 dark:bg-blue-400"
              />
            ))
          ) : (
            <span
              title="No persisted inputs"
              className="inline-block h-2.5 w-2.5 rounded-full bg-zinc-400 dark:bg-zinc-600"
            />
          )}
          <span className="ml-1 text-[10px] tabular-nums text-zinc-500">
            {loading ? "Loading…" : `${list.length} input(s)`}
          </span>
        </div>
      </summary>

      <div className="mt-2 min-w-0 border-t border-zinc-200/70 pt-2 dark:border-zinc-800/80">
        {error ? (
          <p className={`whitespace-pre-wrap break-words ${errText}`}>{error}</p>
        ) : loading ? (
          <p className="animate-pulse text-xs text-zinc-500">
            Loading submission inputs…
          </p>
        ) : !list.length ? (
          <p className="text-xs text-zinc-500">
            No persisted input records found for this submission.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-zinc-200/80 bg-white dark:border-zinc-800 dark:bg-zinc-900">
            <table className="w-full min-w-[600px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50/70 text-[11px] text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950/60">
                  {[
                    "Index",
                    "Prevout (txid:vout)",
                    "Value (sat)",
                    "ScriptSig",
                    "Witness",
                    "Sequence",
                  ].map((label) => (
                    <th key={label} className="px-2 py-1.5 font-medium">
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {list.map((inp, idx) => {
                  const inputIndex = inp?.input_index ?? idx;
                  const outpoint =
                    inp?.previous_output_txid != null &&
                    inp?.previous_output_vout != null
                      ? `${inp.previous_output_txid}:${inp.previous_output_vout}`
                      : "—";
                  const valueSat = inp?.value;
                  const witnessCount = Array.isArray(inp?.witness)
                    ? inp.witness.length
                    : 0;
                  const scriptSig =
                    typeof inp?.script_sig === "string"
                      ? inp.script_sig
                      : inp?.script_sig != null
                        ? JSON.stringify(inp.script_sig)
                        : "—";
                  return (
                    <tr
                      key={`${inputIndex}-${outpoint}-${idx}`}
                      className="border-b border-zinc-100 transition-colors last:border-0 hover:bg-zinc-50/80 dark:border-zinc-800/60 dark:hover:bg-zinc-800/40"
                    >
                      <td className="px-2 py-1.5 tabular-nums text-zinc-500">
                        {inputIndex}
                      </td>
                      <td
                        className="max-w-[14rem] truncate px-2 py-1.5 font-mono text-[11px]"
                        title={outpoint}
                      >
                        {outpoint}
                      </td>
                      <td className="px-2 py-1.5 tabular-nums">
                        {valueSat != null
                          ? Number(valueSat).toLocaleString()
                          : "—"}
                      </td>
                      <td
                        className="max-w-[10rem] truncate px-2 py-1.5 font-mono text-[11px]"
                        title={scriptSig}
                      >
                        {scriptSig || "—"}
                      </td>
                      <td className="px-2 py-1.5 tabular-nums">
                        {witnessCount}
                      </td>
                      <td className="px-2 py-1.5 font-mono text-[11px] tabular-nums">
                        {inp?.sequence ?? "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </details>
  );
}

function WirePacketsPanel({
  data,
  error,
  maxEvents,
  confirmedPacketCount,
  loadingPackets,
  inputsBySubmission,
  inputsLoadingBySubmission,
  inputsErrorBySubmission,
  onLoadSubmissionInputs,
  psbtBySubmission,
  psbtLoadingBySubmission,
  psbtErrorBySubmission,
  onLoadSubmissionPsbt,
  transactionBySubmission,
  transactionLoadingBySubmission,
  transactionErrorBySubmission,
  panelBusy,
  onLoadSubmissionTransaction,
  onSignSubmission,
  onNotify,
}) {
  if (!data && !error && !loadingPackets) return null;
  if (error) return <JsonPanel title="WirePackets" error={error} />;

  const entries = Array.isArray(data?.submissions) ? data.submissions : [];
  const budgetMax = parseMaxEvents(data?.budget ?? { max_events: maxEvents });
  const unitCount =
    typeof data?.unit_count === "number" ? data.unit_count : entries.length;
  const submissionCount =
    typeof data?.submission_count === "number"
      ? data.submission_count
      : budgetMax;
  const persistedCount =
    typeof data?.persisted_count === "number"
      ? data.persisted_count
      : entries.filter(
          (entry) => Number(entry?.unit) > 0 && entry?.persisted === true
        ).length;
  const slots = entries.filter((entry) => Number(entry?.unit) > 0);
  const persistedIds = slots
    .filter((entry) => entry?.persisted === true)
    .map((entry) => Number(entry?.submission))
    .filter((id) => Number.isSafeInteger(id) && id > 0)
    .sort((a, b) => a - b);
  const missingIds = slots
    .filter((entry) => entry?.persisted !== true)
    .map((entry) => Number(entry?.submission))
    .filter((id) => Number.isSafeInteger(id) && id > 0)
    .sort((a, b) => a - b);

  // Live packet count: prefer confirmed progressive count, fall back to aggregate
  const packetCount =
    typeof confirmedPacketCount === "number" && confirmedPacketCount >= 0
      ? confirmedPacketCount
      : typeof data?.packet_count === "number"
        ? data.packet_count
        : entries.reduce(
            (sum, entry) =>
              sum +
              (Number(entry?.packet_count) ||
                (Array.isArray(entry?.packets) ? entry.packets.length : 0)),
            0
          );

  const percent =
    submissionCount > 0
      ? Math.min(100, (persistedCount / submissionCount) * 100)
      : 0;
  const bytes =
    typeof data?.bytes === "number"
      ? data.bytes
      : entries.reduce((sum, entry) => sum + (Number(entry?.bytes) || 0), 0);

  return (
    <div className={`mt-2 min-w-0 space-y-2 ${subCard}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-200">
          Submissions · Budget 1–{budgetMax}
        </span>
        <div className="flex flex-wrap items-center gap-1.5 text-[11px] tabular-nums text-zinc-600 dark:text-zinc-400">
          <span className="rounded-lg border border-zinc-200/90 bg-white px-2 py-0.5 dark:border-zinc-800 dark:bg-zinc-900">
            {unitCount} units
          </span>
          <span className="rounded-lg border border-zinc-200/90 bg-white px-2 py-0.5 dark:border-zinc-800 dark:bg-zinc-900">
            {persistedCount}/{submissionCount} persisted
          </span>
          <span className="rounded-lg border border-zinc-200/90 bg-white px-2 py-0.5 dark:border-zinc-800 dark:bg-zinc-900">
            {loadingPackets && packetCount === 0
              ? "…"
              : `${packetCount} packets`}
          </span>
          <span className="rounded-lg border border-zinc-200/90 bg-white px-2 py-0.5 dark:border-zinc-800 dark:bg-zinc-900">
            {bytes.toLocaleString()} B
          </span>
          <button
            type="button"
            className={btnCompactAction}
            disabled={!persistedIds.length}
            onClick={() => onLoadSubmissionInputs(persistedIds)}
          >
            Packets input
          </button>
        </div>
      </div>

      <div className="min-w-0 rounded-xl border border-zinc-200/90 bg-white p-2.5 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-200">
            Budget coverage
          </span>
          <span className="text-[11px] font-medium tabular-nums text-zinc-600 dark:text-zinc-400">
            {persistedCount}/{submissionCount} (
            {percent.toFixed(percent % 1 === 0 ? 0 : 1)}%)
          </span>
        </div>
        <div
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          aria-label="Persisted submission coverage"
          className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-zinc-100 ring-1 ring-inset ring-zinc-200/80 dark:bg-zinc-950 dark:ring-zinc-800"
        >
          <div
            className="h-full rounded-full bg-blue-600 transition-[width] duration-300 ease-out dark:bg-blue-500"
            style={{ width: `${percent}%` }}
          />
        </div>
        <div className="mt-2 grid gap-1 text-xs text-zinc-500 sm:grid-cols-2">
          <p className="break-all">
            Persisted:{" "}
            <span className="font-mono text-zinc-700 dark:text-zinc-300">
              {compactIds(persistedIds)}
            </span>
          </p>
          <p className="break-all">
            Missing:{" "}
            <span className="font-mono text-zinc-700 dark:text-zinc-300">
              {compactIds(missingIds)}
            </span>
          </p>
        </div>
      </div>

      {/* Independently scrollable packet list */}
      <div className="min-w-0 max-h-[70dvh] overflow-y-auto overscroll-contain rounded-xl border border-zinc-200/80 bg-zinc-50/40 p-1.5 dark:border-zinc-800/80 dark:bg-zinc-950/40">
        {!entries.length && loadingPackets ? (
          <div className="space-y-2 p-2">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-16 animate-pulse rounded-lg bg-zinc-200/60 dark:bg-zinc-800/60"
              />
            ))}
          </div>
        ) : !entries.length ? (
          <p className="p-2 text-xs text-zinc-500">
            No unit budget submissions returned for this response.
          </p>
        ) : (
          <div className="min-w-0 space-y-2">
            {entries.map((entry, idx) => {
              const packets = Array.isArray(entry?.packets) ? entry.packets : [];
              const unit = Number(entry?.unit ?? idx);
              const submission = Number(entry?.submission ?? unit);
              const structural = unit === 0;
              const persisted = !structural && entry?.persisted === true;
              const hasSubmissionId =
                Number.isSafeInteger(submission) && submission > 0;

              const subInputs = hasSubmissionId
                ? inputsBySubmission?.[submission]
                : undefined;
              const subInputsLoading = hasSubmissionId
                ? Boolean(inputsLoadingBySubmission?.[submission])
                : false;
              const subInputsError = hasSubmissionId
                ? inputsErrorBySubmission?.[submission] || ""
                : "";

              const subPsbt = hasSubmissionId
                ? psbtBySubmission?.[submission]
                : undefined;
              const subPsbtLoading = hasSubmissionId
                ? Boolean(psbtLoadingBySubmission?.[submission])
                : false;
              const subPsbtError = hasSubmissionId
                ? psbtErrorBySubmission?.[submission] || ""
                : "";

              const subTransaction = hasSubmissionId
                ? transactionBySubmission?.[submission]
                : undefined;
              const subTransactionLoading = hasSubmissionId
                ? Boolean(transactionLoadingBySubmission?.[submission])
                : false;
              const subTransactionError = hasSubmissionId
                ? transactionErrorBySubmission?.[submission] || ""
                : "";

              return (
                <div
                  key={`unit-${unit}-submission-${submission}-${idx}`}
                  className="min-w-0 rounded-xl border border-zinc-200/90 bg-white p-2.5 shadow-2xs transition-colors duration-200 hover:border-zinc-300/90 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700/90 sm:p-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-1.5">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                          Unit {unit} ·{" "}
                          {structural
                            ? "Structural unit (0)"
                            : `Submission #${submission}`}
                        </span>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-medium transition-colors ${
                            structural
                              ? "border-zinc-200/80 bg-zinc-100 text-zinc-600 dark:border-zinc-800 dark:bg-zinc-800 dark:text-zinc-300"
                              : persisted
                                ? "border-emerald-200/80 bg-emerald-50 text-emerald-700 dark:border-emerald-900/70 dark:bg-emerald-950/60 dark:text-emerald-300"
                                : "border-amber-200/80 bg-amber-50 text-amber-700 dark:border-amber-900/70 dark:bg-amber-950/60 dark:text-amber-300"
                          }`}
                        >
                          {structural
                            ? "Structural · No file"
                            : persisted
                              ? "Persisted"
                              : "Missing"}
                        </span>
                      </div>
                      {entry?.path && (
                        <div className="mt-0.5 truncate font-mono text-[10px] text-zinc-500">
                          {entry.path}
                        </div>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5 text-[10px] tabular-nums text-zinc-500">
                      <span>{Number(entry?.bytes || 0).toLocaleString()} B</span>
                      <span>·</span>
                      <span>
                        {entry?.packet_count ?? packets.length} packets
                      </span>
                    </div>
                  </div>

                  {structural ? (
                    <p className="mt-1.5 text-xs text-zinc-500">
                      Unit 0 is structural; no submission file is persisted.
                    </p>
                  ) : !persisted ? (
                    <p className="mt-1.5 text-xs text-zinc-500">
                      No persisted file for submission #{submission}.
                    </p>
                  ) : !packets.length ? (
                    <p className="mt-1.5 text-xs text-zinc-500">
                      Persisted file contains no decoded packets.
                    </p>
                  ) : (
                    <details className="mt-2 min-w-0 rounded-lg border border-zinc-200/80 bg-zinc-50/40 p-2 dark:border-zinc-800/80 dark:bg-zinc-950/40">
                      <summary className="cursor-pointer select-none text-[11px] font-medium text-zinc-700 dark:text-zinc-200">
                        Packet details ({packets.length})
                      </summary>

                      <div className="mt-2 min-w-0">
                        <div className="space-y-1.5 md:hidden">
                          {packets.map((packet, pIdx) => (
                            <div
                              key={`m-${unit}-${submission}-${packet.txid}-${packet.vout}-${pIdx}`}
                              className="min-w-0 space-y-1 rounded-lg border border-zinc-200/80 bg-white p-2 dark:border-zinc-800 dark:bg-zinc-900"
                            >
                              <div className="flex items-center justify-between gap-2 text-[11px]">
                                <span className="font-mono font-semibold text-zinc-700 dark:text-zinc-200">
                                  #{pIdx + 1} · vout {packet.vout ?? "—"}
                                </span>
                                <span className="font-mono tabular-nums text-zinc-600 dark:text-zinc-300">
                                  {packet.value_sat != null
                                    ? `${Number(packet.value_sat).toLocaleString()} sat`
                                    : "—"}
                                </span>
                              </div>
                              <div className="min-w-0">
                                <div className="text-[10px] text-zinc-500">
                                  Txid
                                </div>
                                <div className="break-all font-mono text-[10px] text-zinc-800 dark:text-zinc-200">
                                  {packet.txid || "—"}
                                </div>
                              </div>
                              <div className="min-w-0">
                                <div className="text-[10px] text-zinc-500">
                                  Script Pubkey
                                </div>
                                <div className="break-all font-mono text-[10px] text-zinc-800 dark:text-zinc-200">
                                  {packet.script_pubkey || "—"}
                                </div>
                              </div>
                              <div className="min-w-0">
                                <div className="text-[10px] text-zinc-500">
                                  Commitment
                                </div>
                                <div className="break-all font-mono text-[10px] text-zinc-800 dark:text-zinc-200">
                                  {packet.commitment || "—"}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>

                        <div className="hidden overflow-x-auto rounded-lg border border-zinc-200/80 bg-white dark:border-zinc-800 dark:bg-zinc-900 md:block">
                          <table className="w-full min-w-[620px] border-collapse text-left text-xs">
                            <thead>
                              <tr className="border-b border-zinc-200 text-[11px] text-zinc-500 dark:border-zinc-800">
                                {[
                                  "#",
                                  "Txid",
                                  "Vout",
                                  "Value (sat)",
                                  "Script Pubkey",
                                  "Commitment",
                                ].map((label) => (
                                  <th
                                    key={label}
                                    className="px-2 py-1.5 font-medium"
                                  >
                                    {label}
                                  </th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {packets.map((packet, pIdx) => (
                                <tr
                                  key={`d-${unit}-${submission}-${packet.txid}-${packet.vout}-${pIdx}`}
                                  className="border-b border-zinc-100 transition-colors last:border-0 hover:bg-zinc-50/80 dark:border-zinc-800/60 dark:hover:bg-zinc-900/80"
                                >
                                  <td className="px-2 py-1.5 tabular-nums text-zinc-400">
                                    {pIdx + 1}
                                  </td>
                                  <td
                                    className="max-w-[11rem] truncate px-2 py-1.5 font-mono text-[11px]"
                                    title={packet.txid}
                                  >
                                    {packet.txid || "—"}
                                  </td>
                                  <td className="px-2 py-1.5 tabular-nums">
                                    {packet.vout ?? "—"}
                                  </td>
                                  <td className="px-2 py-1.5 tabular-nums">
                                    {packet.value_sat != null
                                      ? Number(packet.value_sat).toLocaleString()
                                      : "—"}
                                  </td>
                                  <td
                                    className="max-w-[9rem] truncate px-2 py-1.5 font-mono text-[11px]"
                                    title={packet.script_pubkey}
                                  >
                                    {packet.script_pubkey || "—"}
                                  </td>
                                  <td
                                    className="max-w-[10rem] truncate px-2 py-1.5 font-mono text-[11px]"
                                    title={packet.commitment}
                                  >
                                    {packet.commitment || "—"}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </details>
                  )}

                  {persisted && hasSubmissionId && (
                    <>
                      <div className="mt-2 border-t border-zinc-200/70 pt-2 dark:border-zinc-800/80">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            className={btnTx}
                            disabled={subPsbtLoading}
                            onClick={() =>
                              onLoadSubmissionPsbt(submission, packets)
                            }
                          >
                            {subPsbtLoading ? "Loading…" : "TX"}
                          </button>

                          <button
                            type="button"
                            className={btnSign}
                            disabled={!!panelBusy}
                            onClick={() => {
                              void onLoadSubmissionTransaction(submission);
                              onSignSubmission(submission);
                            }}
                          >
                            Sign
                          </button>
                        </div>
                      </div>

                      <SubmissionPsbtPanel
                        data={subPsbt}
                        inputs={subPsbt?.inputs}
                        packets={subPsbt?.packets}
                        loading={subPsbtLoading}
                        error={subPsbtError}
                      />
                      <SubmissionTransactionPanel
                        submission={submission}
                        data={subTransaction}
                        loading={subTransactionLoading}
                        error={subTransactionError}
                        onNotify={onNotify}
                      />
                      <SubmissionInputsPanel
                        items={subInputs}
                        loading={subInputsLoading}
                        error={subInputsError}
                      />
                    </>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <details className="text-[11px] text-zinc-500">
        <summary className="cursor-pointer select-none transition-colors hover:text-zinc-700 dark:hover:text-zinc-300">
          Raw aggregate response
        </summary>
        <pre className="mt-1.5 max-h-[55dvh] max-w-full overflow-auto overscroll-contain whitespace-pre-wrap break-all rounded-lg border border-zinc-200/90 bg-white p-2 font-mono text-[10px] dark:border-zinc-800 dark:bg-zinc-900">
          {JSON.stringify(data, null, 2)}
        </pre>
      </details>
    </div>
  );
}

function EventMetrics({ event }) {
  return (
    <div className="mt-2.5 grid grid-cols-1 gap-1.5 sm:grid-cols-3 sm:gap-2">
      {[
        ["Dimension", event?.dimension],
        ["Retained Mass", event?.retained_mass],
        ["Delta", event?.delta],
      ].map(([label, value]) => (
        <div key={label} className={metricBox}>
          <div className="text-[10px] text-zinc-500">{label}</div>
          <div className="mt-0.5 break-all text-sm font-semibold tabular-nums">
            {value ?? "—"}
          </div>
        </div>
      ))}
    </div>
  );
}

function NetworkCard(props) {
  const {
    network,
    activeClip,
    activeEvent,
    budget,
    onBudgetChange,
    onSaveBudget,
    saving,
    budgetMessage,
    minerStatus,
    minerBusy,
    minerMessage,
    onStart,
    onStop,
    onRefresh,
    onLog,
    onPackets,
    onSubmissionInputs,
    onSubmissionPsbt,
    onSubmissionTransaction,
    onSigning,
    onNetworkBoard,
    onNotify,
  } = props;

  const [logData, setLogData] = useState(null);
  const [logError, setLogError] = useState("");
  const [packetData, setPacketData] = useState(null);
  const [packetError, setPacketError] = useState("");
  const [loadingPackets, setLoadingPackets] = useState(false);
  const [confirmedPacketCount, setConfirmedPacketCount] = useState(0);
  const [inputsBySubmission, setInputsBySubmission] = useState({});
  const [inputsLoadingBySubmission, setInputsLoadingBySubmission] = useState({});
  const [inputsErrorBySubmission, setInputsErrorBySubmission] = useState({});

  const [psbtBySubmission, setPsbtBySubmission] = useState({});
  const [psbtLoadingBySubmission, setPsbtLoadingBySubmission] = useState({});
  const [psbtErrorBySubmission, setPsbtErrorBySubmission] = useState({});

  const [observationFlow, setObservationFlow] = useState("receive");

  const [transactionBySubmission, setTransactionBySubmission] = useState({});
  const [transactionLoadingBySubmission, setTransactionLoadingBySubmission] =
    useState({});
  const [transactionErrorBySubmission, setTransactionErrorBySubmission] =
    useState({});

  const [signingData, setSigningData] = useState(null);
  const [signingError, setSigningError] = useState("");
  const [boardData, setBoardData] = useState(null);
  const [boardError, setBoardError] = useState("");
  const [panelBusy, setPanelBusy] = useState("");

  const packetAbortRef = useRef(null);
  const packetRequestIdRef = useRef(0);

  // Progressive background load of WirePackets when network context is ready
  useEffect(() => {
    if (!activeClip || !network) return;

    packetAbortRef.current?.abort();
    const ctrl = new AbortController();
    packetAbortRef.current = ctrl;
    const requestId = ++packetRequestIdRef.current;

    setLoadingPackets(true);
    setPacketError("");
    setConfirmedPacketCount(0);

    (async () => {
      try {
        const data = await onPackets(ctrl.signal);
        if (ctrl.signal.aborted || requestId !== packetRequestIdRef.current) return;

        setPacketData(data);

        // Count confirmed packets from the aggregate response
        const entries = Array.isArray(data?.submissions) ? data.submissions : [];
        let count = 0;
        for (const entry of entries) {
          if (Array.isArray(entry?.packets)) {
            count += entry.packets.length;
          } else if (Number.isSafeInteger(entry?.packet_count)) {
            count += entry.packet_count;
          }
        }
        setConfirmedPacketCount(count);
      } catch (e) {
        if (ctrl.signal.aborted || requestId !== packetRequestIdRef.current) return;
        setPacketError(e?.message || "Failed to load WirePackets.");
      } finally {
        if (!ctrl.signal.aborted && requestId === packetRequestIdRef.current) {
          setLoadingPackets(false);
        }
      }
    })();

    return () => {
      ctrl.abort();
    };
  }, [activeClip?.substrate, activeClip?.activation, network, onPackets]);

  async function runPanel(key, fn, setValue, setError, label) {
    setPanelBusy(key);
    setValue(null);
    setError("");
    try {
      setValue(await fn());
    } catch (e) {
      setError(e?.message || `Failed to load ${label}.`);
    } finally {
      setPanelBusy("");
    }
  }

  const handleStopMiner = useCallback(async () => {
    setLogData(null);
    setLogError("");
    await onStop();
  }, [onStop]);

  async function loadSubmissionInputs(submissionIds) {
    if (!Array.isArray(submissionIds) || !submissionIds.length) return;
    setPanelBusy("inputs");
    setInputsLoadingBySubmission((prev) => {
      const next = { ...prev };
      for (const id of submissionIds) next[id] = true;
      return next;
    });
    setInputsErrorBySubmission((prev) => {
      const next = { ...prev };
      for (const id of submissionIds) next[id] = "";
      return next;
    });
    await Promise.allSettled(
      submissionIds.map(async (submission) => {
        try {
          const res = await onSubmissionInputs(submission);
          const list = Array.isArray(res)
            ? res
            : Array.isArray(res?.inputs)
              ? res.inputs
              : [];
          setInputsBySubmission((prev) => ({
            ...prev,
            [submission]: list,
          }));
        } catch (e) {
          setInputsErrorBySubmission((prev) => ({
            ...prev,
            [submission]:
              e?.message ||
              `Failed to load inputs for submission #${submission}.`,
          }));
        } finally {
          setInputsLoadingBySubmission((prev) => ({
            ...prev,
            [submission]: false,
          }));
        }
      })
    );
    setPanelBusy("");
  }

  async function loadSubmissionPsbt(submission, packets) {
    if (!Number.isSafeInteger(submission) || submission <= 0) return;
    setPsbtLoadingBySubmission((prev) => ({
      ...prev,
      [submission]: true,
    }));
    setPsbtErrorBySubmission((prev) => ({
      ...prev,
      [submission]: "",
    }));
    try {
      const [psbt, inputResponse] = await Promise.all([
        onSubmissionPsbt(submission),
        onSubmissionInputs(submission),
      ]);
      const inputs = Array.isArray(inputResponse)
        ? inputResponse
        : Array.isArray(inputResponse?.inputs)
          ? inputResponse.inputs
          : [];
      setInputsBySubmission((prev) => ({
        ...prev,
        [submission]: inputs,
      }));
      setPsbtBySubmission((prev) => ({
        ...prev,
        [submission]: {
          ...psbt,
          inputs,
          packets: Array.isArray(packets) ? packets : [],
        },
      }));
    } catch (e) {
      setPsbtErrorBySubmission((prev) => ({
        ...prev,
        [submission]:
          e?.message || `Failed to load TX for submission #${submission}.`,
      }));
    } finally {
      setPsbtLoadingBySubmission((prev) => ({
        ...prev,
        [submission]: false,
      }));
    }
  }

  async function loadSubmissionTransaction(submission) {
    if (!Number.isSafeInteger(submission) || submission <= 0) return;

    setTransactionLoadingBySubmission((prev) => ({
      ...prev,
      [submission]: true,
    }));
    setTransactionErrorBySubmission((prev) => ({
      ...prev,
      [submission]: "",
    }));
    setTransactionBySubmission((prev) => {
      const next = { ...prev };
      delete next[submission];
      return next;
    });

    try {
      const [transaction, inputResponse] = await Promise.all([
        onSubmissionTransaction(submission),
        onSubmissionInputs(submission),
      ]);
      const inputs = Array.isArray(inputResponse)
        ? inputResponse
        : Array.isArray(inputResponse?.inputs)
          ? inputResponse.inputs
          : [];
      const decoded = decodeBitcoinTransaction(transaction.hex);
      const prevoutScripts = {};

      for (const entry of packetData?.submissions || []) {
        for (const packet of entry?.packets || []) {
          if (packet?.txid && packet?.vout != null && packet?.script_pubkey) {
            const key = `${String(packet.txid).toLowerCase()}:${Number(packet.vout)}`;
            prevoutScripts[key] = packet.script_pubkey;
          }
        }
      }

      setTransactionBySubmission((prev) => ({
        ...prev,
        [submission]: {
          ...transaction,
          decoded,
          inputs,
          prevoutScripts,
        },
      }));
    } catch (e) {
      setTransactionErrorBySubmission((prev) => ({
        ...prev,
        [submission]:
          e?.message ||
          `Failed to load persisted transaction for submission #${submission}.`,
      }));
    } finally {
      setTransactionLoadingBySubmission((prev) => ({
        ...prev,
        [submission]: false,
      }));
    }
  }

  const handleSignSubmission = useCallback(
    (submission) => {
      runPanel(
        "signing",
        () => onSigning(submission),
        setSigningData,
        setSigningError,
        "signing"
      );
    },
    [onSigning]
  );

  const running = Boolean(minerStatus?.running);
  const maxEvents = parseMaxEvents(budget);

  return (
    <article className={card}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <h3 className="truncate text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            {network}
          </h3>
          <p className="truncate text-[11px] text-zinc-500">
            Act {activeClip?.activation} ·{" "}
            <span className="font-mono">{activeClip?.substrate}</span>
          </p>
        </div>
        <span
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-medium transition-colors duration-200 ${
            running
              ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/70 dark:bg-emerald-950/60 dark:text-emerald-300"
              : "border-zinc-200 bg-zinc-100 text-zinc-600 dark:border-zinc-800 dark:bg-zinc-800/80 dark:text-zinc-400"
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              running ? "bg-emerald-500" : "bg-zinc-400 dark:bg-zinc-500"
            }`}
          />
          {running ? "Running" : minerStatus ? "Stopped" : "Unknown"}
        </span>
      </div>

      <div className={`mt-2.5 ${subCard}`}>
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold">Event budget</span>
          <span
            className={`text-[10px] transition-colors ${
              budget?.configured
                ? "text-emerald-700 dark:text-emerald-300"
                : "text-zinc-500"
            }`}
          >
            {budget?.configured ? `Persisted (1–${maxEvents})` : "Default (1–1)"}
          </span>
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {[
            ["min_events", "Min events", 0],
            ["max_events", "Max events", 1],
          ].map(([field, label, min]) => (
            <label key={field} className="min-w-0 text-[11px] text-zinc-500">
              {label}
              <input
                type="number"
                min={min}
                step="1"
                inputMode="numeric"
                value={budget?.[field] ?? "1"}
                onChange={(e) => onBudgetChange(network, field, e.target.value)}
                className="mt-1 min-h-[36px] w-full min-w-0 rounded-xl border border-zinc-200/90 bg-white px-2.5 py-1.5 text-xs tabular-nums text-zinc-900 outline-none transition-colors focus:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:border-zinc-600"
              />
            </label>
          ))}
        </div>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] text-zinc-500">
            Target: 1–{maxEvents}
          </span>
          <button
            type="button"
            className={btnPrimary}
            disabled={saving}
            onClick={() => onSaveBudget(network)}
          >
            {saving ? "Saving…" : "Save budget"}
          </button>
        </div>
        {budgetMessage && (
          <p
            role="status"
            className={`mt-2 ${
              budgetMessage.type === "success" ? okText : errText
            }`}
          >
            {budgetMessage.text}
          </p>
        )}
      </div>

      {/* BitMiner section — frame removed around Stop control area */}
      <div className="mt-2 min-w-0 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold">BitMiner</span>
          {minerStatus?.pid != null && (
            <span className="font-mono text-[10px] text-zinc-500">
              PID {minerStatus.pid}
            </span>
          )}
        </div>

        <label className="block min-w-0 text-[11px] font-medium text-zinc-500">
          Observation flow
          <select
            value={observationFlow}
            disabled={minerBusy || running}
            onChange={(e) => setObservationFlow(e.target.value)}
            className="mt-1 min-h-[38px] w-full min-w-0 rounded-xl border border-zinc-200/90 bg-white px-2.5 py-2 text-xs text-zinc-900 outline-none transition-colors focus:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:border-zinc-600"
          >
            <option value="receive">Receive</option>
            <option value="change">Change</option>
          </select>
        </label>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            className={btnSuccess}
            disabled={minerBusy || running}
            onClick={() => onStart(observationFlow)}
          >
            {minerBusy ? "Working…" : "Start"}
          </button>

          {/* Stop control — no surrounding card/frame */}
          <button
            type="button"
            className={btnError}
            disabled={minerBusy || !running}
            onClick={handleStopMiner}
          >
            {minerBusy ? "Working…" : "Stop"}
          </button>

          <button
            type="button"
            className={btnNeutral}
            disabled={minerBusy}
            onClick={onRefresh}
          >
            Refresh
          </button>
        </div>

        {minerMessage && (
          <p
            role="status"
            className={`${
              /fail|error|unable|invalid/i.test(minerMessage)
                ? errText
                : okText
            }`}
          >
            {minerMessage}
          </p>
        )}

        {minerStatus?.error && !running && (
          <p className={`whitespace-pre-wrap break-words ${errText}`}>
            {minerStatus.error}
          </p>
        )}

        {minerStatus && (
          <div className="min-w-0 space-y-0.5 text-[10px] text-zinc-500">
            <div>
              State: {running ? "running" : "stopped"} · Activation:{" "}
              {minerStatus.activation ?? activeClip?.activation}
            </div>
            <div className="truncate font-mono" title={minerStatus.log_path}>
              Log: {minerStatus.log_path || "—"}
            </div>
          </div>
        )}
      </div>

      <div className={`mt-2 ${subCard}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold">Observation & payloads</span>
          {panelBusy && (
            <span className="animate-pulse text-[10px] text-zinc-500">
              Loading {panelBusy}…
            </span>
          )}
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          <button
            type="button"
            className={btnNeutral}
            disabled={!!panelBusy}
            onClick={() =>
              runPanel("log", onLog, setLogData, setLogError, "log")
            }
          >
            Log
          </button>
          <button
            type="button"
            className={btnNeutral}
            disabled={!!panelBusy || loadingPackets}
            onClick={() => {
              // Manual refresh of packets
              packetAbortRef.current?.abort();
              const ctrl = new AbortController();
              packetAbortRef.current = ctrl;
              const requestId = ++packetRequestIdRef.current;
              setLoadingPackets(true);
              setPacketError("");
              onPackets(ctrl.signal)
                .then((data) => {
                  if (ctrl.signal.aborted || requestId !== packetRequestIdRef.current) return;
                  setPacketData(data);
                  const entries = Array.isArray(data?.submissions) ? data.submissions : [];
                  let count = 0;
                  for (const entry of entries) {
                    if (Array.isArray(entry?.packets)) count += entry.packets.length;
                    else if (Number.isSafeInteger(entry?.packet_count)) count += entry.packet_count;
                  }
                  setConfirmedPacketCount(count);
                })
                .catch((e) => {
                  if (ctrl.signal.aborted || requestId !== packetRequestIdRef.current) return;
                  setPacketError(e?.message || "Failed to load WirePackets.");
                })
                .finally(() => {
                  if (!ctrl.signal.aborted && requestId === packetRequestIdRef.current) {
                    setLoadingPackets(false);
                  }
                });
            }}
          >
            {loadingPackets ? "Loading…" : "WirePackets"}
          </button>
          <button
            type="button"
            className={btnNeutral}
            disabled={!!panelBusy}
            onClick={() =>
              runPanel(
                "board",
                onNetworkBoard,
                setBoardData,
                setBoardError,
                "network board"
              )
            }
          >
            Payload board
          </button>
        </div>

        <JsonPanel title="Observation log" value={logData} error={logError} />
        <WirePacketsPanel
          data={packetData}
          error={packetError}
          maxEvents={maxEvents}
          confirmedPacketCount={confirmedPacketCount}
          loadingPackets={loadingPackets}
          inputsBySubmission={inputsBySubmission}
          inputsLoadingBySubmission={inputsLoadingBySubmission}
          inputsErrorBySubmission={inputsErrorBySubmission}
          onLoadSubmissionInputs={loadSubmissionInputs}
          psbtBySubmission={psbtBySubmission}
          psbtLoadingBySubmission={psbtLoadingBySubmission}
          psbtErrorBySubmission={psbtErrorBySubmission}
          onLoadSubmissionPsbt={loadSubmissionPsbt}
          transactionBySubmission={transactionBySubmission}
          transactionLoadingBySubmission={transactionLoadingBySubmission}
          transactionErrorBySubmission={transactionErrorBySubmission}
          panelBusy={panelBusy}
          onLoadSubmissionTransaction={loadSubmissionTransaction}
          onSignSubmission={handleSignSubmission}
          onNotify={onNotify}
        />
        <JsonPanel
          title="Signing data"
          value={signingData}
          error={signingError}
        />
        <JsonPanel
          title="Network payload board"
          value={boardData}
          error={boardError}
        />
      </div>

      <EventMetrics event={activeEvent} />
    </article>
  );
}

export default function Home() {
  const [substrates, setSubstrates] = useState([]);
  const [selectedSubstrateName, setSelectedSubstrateName] = useState("");
  const [events, setEvents] = useState([]);
  const [activeClip, setActiveClip] = useState(null);
  const [activeEvent, setActiveEvent] = useState(null);
  const [activeNetworks, setActiveNetworks] = useState([]);
  const [budgets, setBudgets] = useState({});
  const [budgetSaving, setBudgetSaving] = useState({});
  const [budgetMessages, setBudgetMessages] = useState({});
  const [minerStatuses, setMinerStatuses] = useState({});
  const [minerBusy, setMinerBusy] = useState({});
  const [minerMessages, setMinerMessages] = useState({});
  const [activationBoard, setActivationBoard] = useState(null);
  const [activationBoardError, setActivationBoardError] = useState("");
  const [activationBoardBusy, setActivationBoardBusy] = useState(false);
  const [loadingSubstrates, setLoadingSubstrates] = useState(true);
  const [loadingEvents, setLoadingEvents] = useState(false);
  const [loadingActivation, setLoadingActivation] = useState(false);
  const [loadingBudgets, setLoadingBudgets] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const activationRequestSeqRef = useRef(0);
  const activationAbortRef = useRef(null);
  const budgetAbortRef = useRef(null);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(""), 2200);
    return () => clearTimeout(t);
  }, [notice]);

  useEffect(() => {
    return () => {
      activationAbortRef.current?.abort();
      budgetAbortRef.current?.abort();
    };
  }, []);

  const selectedSubstrate = useMemo(() => {
    const targetName = selectedSubstrateName || activeClip?.substrate || "";
    if (!targetName) return null;
    return substrates.find((s) => s.name === targetName) || null;
  }, [activeClip, selectedSubstrateName, substrates]);

  const activations = useMemo(() => {
    const seen = new Set();
    const list = [];
    for (const item of events) {
      const id = activationId(item);
      if (id !== null && !seen.has(id)) {
        seen.add(id);
        list.push(id);
      }
    }
    return list;
  }, [events]);

  const activeActivation =
    activeClip?.activation != null ? String(activeClip.activation) : "";

  useEffect(() => {
    const ctrl = new AbortController();
    (async () => {
      setLoadingSubstrates(true);
      setError("");
      try {
        const data = await req(ROUTES.substrates(), undefined, ctrl.signal);
        setSubstrates(
          Array.isArray(data) ? data : data?.substrates || data?.wallets || []
        );
      } catch (e) {
        if (!ctrl.signal.aborted) {
          setError(e.message || "Failed to load substrates.");
        }
      } finally {
        if (!ctrl.signal.aborted) setLoadingSubstrates(false);
      }
    })();
    return () => ctrl.abort();
  }, []);

  const refreshStatus = useCallback(async (name, activation, network) => {
    const key = `${name}:${activation}:${network}`;
    try {
      const status = await req(ROUTES.miner({ name, activation, network }));
      setMinerStatuses((prev) => ({ ...prev, [key]: status }));
      return status;
    } catch (e) {
      setMinerStatuses((prev) => ({
        ...prev,
        [key]: { running: false, error: e.message },
      }));
      throw e;
    }
  }, []);

  const loadBudgetsIndependently = useCallback(
    async (substrateName, activation, networks, requestId) => {
      budgetAbortRef.current?.abort();
      const ctrl = new AbortController();
      budgetAbortRef.current = ctrl;
      setLoadingBudgets(true);
      try {
        const budgetData = await req(
          ROUTES.budgets({ name: substrateName, activation }),
          undefined,
          ctrl.signal
        );
        if (
          ctrl.signal.aborted ||
          requestId !== activationRequestSeqRef.current
        ) {
          return;
        }
        const entries = Array.isArray(budgetData?.budgets)
          ? budgetData.budgets
          : [];
        const mapped = Object.fromEntries(
          networks.map((network) => {
            const found = entries.find(
              (item) => item?.network?.id === network
            );
            return [
              network,
              {
                min_events: String(found?.budget?.min_events ?? 1),
                max_events: String(found?.budget?.max_events ?? 1),
                configured: Boolean(found?.configured),
              },
            ];
          })
        );
        setBudgets(mapped);
      } catch (e) {
        if (
          ctrl.signal.aborted ||
          requestId !== activationRequestSeqRef.current
        ) {
          return;
        }
        const fallback = Object.fromEntries(
          networks.map((network) => [
            network,
            {
              min_events: "1",
              max_events: "1",
              configured: false,
            },
          ])
        );
        setBudgets(fallback);
        setBudgetMessages(
          Object.fromEntries(
            networks.map((network) => [
              network,
              {
                type: "error",
                text: e?.message || "Failed to load budgets.",
              },
            ])
          )
        );
      } finally {
        if (
          !ctrl.signal.aborted &&
          requestId === activationRequestSeqRef.current
        ) {
          setLoadingBudgets(false);
        }
      }
    },
    []
  );

  const loadActivationContext = useCallback(
    async (substrateName, rawActivation) => {
      const activation = normalizeActivationId(rawActivation);
      if (!substrateName || activation === null) {
        throw new Error("Invalid substrate or activation identifier.");
      }

      activationRequestSeqRef.current += 1;
      const requestId = activationRequestSeqRef.current;

      activationAbortRef.current?.abort();
      const ctrl = new AbortController();
      activationAbortRef.current = ctrl;

      setError("");
      setLoadingActivation(true);
      setLoadingBudgets(false);
      setBudgets({});
      setBudgetMessages({});
      setMinerStatuses({});
      setMinerMessages({});
      setActivationBoard(null);
      setActivationBoardError("");

      try {
        const networkData = await req(
          ROUTES.networks({ name: substrateName, activation }),
          undefined,
          ctrl.signal
        );

        if (
          ctrl.signal.aborted ||
          requestId !== activationRequestSeqRef.current
        ) {
          return;
        }

        const validated = validateActivationNetworkResponse(
          networkData,
          substrateName,
          activation
        );

        setActiveClip({
          substrate: validated.substrate,
          activation: validated.activation,
        });
        setActiveEvent(validated.event);
        setActiveNetworks(validated.networks);
        setLoadingActivation(false);

        void loadBudgetsIndependently(
          validated.substrate,
          validated.activation,
          validated.networks,
          requestId
        );

        void Promise.allSettled(
          validated.networks.map((network) =>
            refreshStatus(validated.substrate, validated.activation, network)
          )
        );
      } catch (e) {
        if (
          ctrl.signal.aborted ||
          requestId !== activationRequestSeqRef.current
        ) {
          return;
        }
        setActiveClip(null);
        setActiveEvent(null);
        setActiveNetworks([]);
        setBudgets({});
        setMinerStatuses({});
        setActivationBoard(null);
        setActivationBoardError("");
        setError(e?.message || "Failed to load activation context.");
        setLoadingActivation(false);
      }
    },
    [loadBudgetsIndependently, refreshStatus]
  );

  const selectSubstrate = useCallback(
    async (name) => {
      activationRequestSeqRef.current += 1;
      activationAbortRef.current?.abort();
      budgetAbortRef.current?.abort();

      setSelectedSubstrateName(name);
      setError("");
      setEvents([]);
      setActiveClip(null);
      setActiveEvent(null);
      setActiveNetworks([]);
      setBudgets({});
      setBudgetMessages({});
      setMinerStatuses({});
      setMinerMessages({});
      setActivationBoard(null);
      setActivationBoardError("");
      setLoadingActivation(false);
      setLoadingBudgets(false);

      if (!name) {
        setLoadingEvents(false);
        return;
      }

      setLoadingEvents(true);
      try {
        const data = await req(ROUTES.events({ name }));
        const list = Array.isArray(data)
          ? data
          : data?.events || data?.activations || [];
        setEvents(list);

        const normalizedIds = list
          .map(activationId)
          .filter((id) => id !== null);

        if (!normalizedIds.length) {
          return;
        }

        const latestId = normalizedIds.reduce(
          (max, current) => (current > max ? current : max),
          normalizedIds[0]
        );
        await loadActivationContext(name, latestId);
      } catch (e) {
        setError(e?.message || "Failed to load activations.");
      } finally {
        setLoadingEvents(false);
      }
    },
    [loadActivationContext]
  );

  const selectActivation = useCallback(
    async (id) => {
      const substrateName = selectedSubstrate?.name || selectedSubstrateName;
      const normalized = normalizeActivationId(id);
      if (!substrateName || normalized === null) {
        setError("Invalid activation identifier selected.");
        return;
      }
      if (
        activations.length > 0 &&
        !activations.includes(normalized)
      ) {
        setError(
          `Activation ${normalized} is not available for substrate ${substrateName}.`
        );
        return;
      }
      await loadActivationContext(substrateName, normalized);
    },
    [activations, loadActivationContext, selectedSubstrate, selectedSubstrateName]
  );

  const updateBudget = useCallback((network, field, value) => {
    setBudgets((prev) => ({
      ...prev,
      [network]: { ...prev[network], [field]: value },
    }));
    setBudgetMessages((prev) => ({ ...prev, [network]: null }));
  }, []);

  const saveBudget = useCallback(
    async (network) => {
      if (!activeClip || !budgets[network]) return;
      const minEvents = Number(budgets[network].min_events);
      const maxEvents = Number(budgets[network].max_events);
      if (
        budgets[network].min_events === "" ||
        budgets[network].max_events === "" ||
        !Number.isInteger(minEvents) ||
        !Number.isInteger(maxEvents) ||
        minEvents < 0 ||
        maxEvents <= 0 ||
        minEvents > maxEvents
      ) {
        setBudgetMessages((prev) => ({
          ...prev,
          [network]: {
            type: "error",
            text: "Min >= 0, max >= 1, and min <= max required.",
          },
        }));
        return;
      }
      setBudgetSaving((prev) => ({ ...prev, [network]: true }));
      try {
        const result = await req(
          ROUTES.saveBudget({
            name: activeClip.substrate,
            activation: activeClip.activation,
            network,
          }),
          { min_events: minEvents, max_events: maxEvents }
        );
        setBudgets((prev) => ({
          ...prev,
          [network]: {
            min_events: String(result?.budget?.min_events ?? minEvents),
            max_events: String(result?.budget?.max_events ?? maxEvents),
            configured: true,
          },
        }));
        setBudgetMessages((prev) => ({
          ...prev,
          [network]: { type: "success", text: "Budget saved" },
        }));
      } catch (e) {
        setBudgetMessages((prev) => ({
          ...prev,
          [network]: { type: "error", text: e.message || "Save failed." },
        }));
      } finally {
        setBudgetSaving((prev) => ({ ...prev, [network]: false }));
      }
    },
    [activeClip, budgets]
  );

  const minerAction = useCallback(
    async (network, action, flow = "receive") => {
      if (!activeClip) return;
      const name = activeClip.substrate;
      const activation = activeClip.activation;
      const key = `${name}:${activation}:${network}`;
      setMinerBusy((prev) => ({ ...prev, [key]: true }));
      try {
        await req(
          action === "start"
            ? ROUTES.minerStart({ name, activation, network })
            : ROUTES.minerStop({ name, activation, network }),
          action === "start" ? { flow } : undefined
        );
        if (action === "stop") {
          setMinerMessages((prev) => ({ ...prev, [key]: "Stopped" }));
          setMinerStatuses((prev) => ({
            ...prev,
            [key]: { ...(prev[key] || {}), running: false, error: undefined },
          }));
        } else {
          setMinerMessages((prev) => ({ ...prev, [key]: "Started" }));
          await refreshStatus(name, activation, network);
        }
      } catch (e) {
        setMinerMessages((prev) => ({
          ...prev,
          [key]: e.message || `${action} failed.`,
        }));
      } finally {
        setMinerBusy((prev) => ({ ...prev, [key]: false }));
      }
    },
    [activeClip, refreshStatus]
  );

  const fetchPanel = useCallback(
    async (network, kind, extra, signal) => {
      if (!activeClip) return null;
      const args = {
        name: activeClip.substrate,
        activation: activeClip.activation,
        network,
      };
      if (kind === "log") return req(ROUTES.log(args), undefined, signal);
      if (kind === "packets") return req(ROUTES.wirepackets(args), undefined, signal);
      if (kind === "inputs") {
        return req(ROUTES.submissionInputs({ ...args, submission: extra }), undefined, signal);
      }
      if (kind === "psbt") {
        return reqBytes(ROUTES.submissionPsbt({ ...args, submission: extra }), signal);
      }
      if (kind === "transaction") {
        return reqBytes(
          ROUTES.submissionTransaction({ ...args, submission: extra }),
          signal
        );
      }
      if (kind === "signing") {
        return req(ROUTES.signing({ ...args, submission: extra }), undefined, signal);
      }
      if (kind === "board") return req(ROUTES.networkBoard(args), undefined, signal);
      return null;
    },
    [activeClip]
  );

  const loadActivationBoard = useCallback(async () => {
    if (!activeClip) return;
    setActivationBoardBusy(true);
    setActivationBoard(null);
    setActivationBoardError("");
    try {
      setActivationBoard(
        await req(
          ROUTES.activationBoard({
            name: activeClip.substrate,
            activation: activeClip.activation,
          })
        )
      );
    } catch (e) {
      setActivationBoardError(e.message || "Failed to load payload board.");
    } finally {
      setActivationBoardBusy(false);
    }
  }, [activeClip]);

  const currentSelectorSubstrate =
    selectedSubstrate?.name || selectedSubstrateName || activeClip?.substrate || "";

  return (
    <main className="min-h-dvh w-full min-w-0 overflow-x-clip bg-zinc-50 px-2 py-3 font-sans text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100 sm:px-4 sm:py-5">
      <div className="mx-auto flex w-full min-w-0 max-w-[1920px] flex-col gap-3 sm:gap-4">
        <header className="flex min-w-0 flex-wrap items-end justify-between gap-2">
          <div className="min-w-0">
            <h1 className="text-lg font-semibold tracking-tight sm:text-2xl">
              Event Store
            </h1>
            <p className="mt-0.5 text-xs text-zinc-500">
              Activations, budgets, BitMiner controls, and persisted submissions.
            </p>
          </div>
          {activeClip && (
            <div className="max-w-full truncate rounded-xl border border-zinc-200/90 bg-white px-3 py-1.5 text-xs shadow-2xs dark:border-zinc-800 dark:bg-zinc-900">
              <span className="font-mono">{activeClip.substrate}</span>
              <span className="mx-1.5 text-zinc-400">/</span>
              <span className="font-medium tabular-nums">
                Act {activeClip.activation}
              </span>
            </div>
          )}
        </header>

        {notice && (
          <div
            role="status"
            aria-live="polite"
            className="w-full min-w-0 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-700 dark:text-emerald-300"
          >
            {notice}
          </div>
        )}

        <section className={card}>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="flex min-w-0 flex-col gap-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-400">
              Substrate
              <select
                value={currentSelectorSubstrate}
                disabled={loadingSubstrates}
                onChange={(e) => selectSubstrate(e.target.value)}
                className="min-h-[38px] w-full min-w-0 rounded-xl border border-zinc-200/90 bg-zinc-50/80 px-3 py-2 text-xs text-zinc-900 outline-none transition-colors focus:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:border-zinc-600"
              >
                <option value="">
                  {loadingSubstrates ? "Loading…" : "Select substrate"}
                </option>
                {substrates.map((item) => (
                  <option key={item.name} value={item.name}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex min-w-0 flex-col gap-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-400">
              Activation
              <select
                value={activeActivation}
                disabled={
                  loadingEvents ||
                  loadingActivation ||
                  !currentSelectorSubstrate ||
                  !activations.length
                }
                onChange={(e) => selectActivation(e.target.value)}
                className="min-h-[38px] w-full min-w-0 rounded-xl border border-zinc-200/90 bg-zinc-50/80 px-3 py-2 text-xs text-zinc-900 outline-none transition-colors focus:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:border-zinc-600"
              >
                <option value="">
                  {loadingEvents || loadingActivation
                    ? "Loading…"
                    : !activations.length
                      ? "No activations"
                      : "Select activation"}
                </option>
                {activations.map((id) => (
                  <option key={id} value={String(id)}>
                    Activation {id}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {(loadingSubstrates || loadingEvents || loadingActivation) && (
            <p className="mt-2.5 animate-pulse text-xs text-zinc-500">
              {loadingActivation
                ? "Loading activation context…"
                : "Syncing state from API…"}
            </p>
          )}
          {!loadingSubstrates &&
            !loadingEvents &&
            !loadingActivation &&
            currentSelectorSubstrate &&
            !activations.length &&
            !error && (
              <p className="mt-2.5 text-xs text-zinc-500">
                No persisted activations found for {currentSelectorSubstrate}.
              </p>
            )}
          {error && <p className={`mt-2.5 ${errText}`}>{error}</p>}
        </section>

        {activeClip && (
          <section className={card}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <h2 className="text-sm font-semibold">Activation context</h2>
                <p className="text-xs text-zinc-500">
                  Persisted activation parameters and board.
                </p>
              </div>
              <button
                type="button"
                className={btnNeutral}
                disabled={activationBoardBusy}
                onClick={loadActivationBoard}
              >
                {activationBoardBusy ? "Loading…" : "Payload board"}
              </button>
            </div>
            <EventMetrics event={activeEvent} />
            <JsonPanel
              title="Activation payload board"
              value={activationBoard}
              error={activationBoardError}
            />
          </section>
        )}

        {activeClip && (
          <section className="min-w-0 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold">Network contexts</h2>
                <p className="text-xs text-zinc-500">
                  Budgets, BitMiner controls, and persisted submissions.
                </p>
              </div>
              {loadingBudgets && (
                <span className="animate-pulse text-[11px] text-zinc-500">
                  Loading budgets…
                </span>
              )}
            </div>
            {activeNetworks.length ? (
              <div className="grid min-w-0 grid-cols-1 gap-3 xl:grid-cols-2">
                {activeNetworks.map((network) => {
                  const key = `${activeClip.substrate}:${activeClip.activation}:${network}`;
                  return (
                    <NetworkCard
                      key={key}
                      network={network}
                      activeClip={activeClip}
                      activeEvent={activeEvent}
                      budget={budgets[network]}
                      onBudgetChange={updateBudget}
                      onSaveBudget={saveBudget}
                      saving={Boolean(budgetSaving[network])}
                      budgetMessage={budgetMessages[network]}
                      minerStatus={minerStatuses[key]}
                      minerBusy={Boolean(minerBusy[key])}
                      minerMessage={minerMessages[key]}
                      onStart={(flow) => minerAction(network, "start", flow)}
                      onStop={() => minerAction(network, "stop")}
                      onRefresh={() =>
                        refreshStatus(
                          activeClip.substrate,
                          activeClip.activation,
                          network
                        ).catch((e) =>
                          setMinerMessages((prev) => ({
                            ...prev,
                            [key]: e.message,
                          }))
                        )
                      }
                      onLog={() => fetchPanel(network, "log")}
                      onPackets={(signal) => fetchPanel(network, "packets", undefined, signal)}
                      onSubmissionInputs={(submission) =>
                        fetchPanel(network, "inputs", submission)
                      }
                      onSubmissionPsbt={(submission) =>
                        fetchPanel(network, "psbt", submission)
                      }
                      onSubmissionTransaction={(submission) =>
                        fetchPanel(network, "transaction", submission)
                      }
                      onSigning={(submission) =>
                        fetchPanel(network, "signing", submission)
                      }
                      onNetworkBoard={() => fetchPanel(network, "board")}
                      onNotify={setNotice}
                    />
                  );
                })}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-zinc-300 p-4 text-xs text-zinc-500 dark:border-zinc-800">
                No networks registered for this activation.
              </div>
            )}
          </section>
        )}
      </div>
    </main>
  );
}