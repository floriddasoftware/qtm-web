"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

const API_BASE = (
  process.env.NEXT_PUBLIC_QTM_API_BASE ||
  "https://qtm-api.onrender.com"
).replace(/\/+$/, "");

const serializeObservationFlow = (flow, delta) => {
  if (flow == null || flow === "") {
    throw new Error("An observation flow must be selected.");
  }

  if (flow === "change") {
    if (delta == null || delta === "") {
      throw new Error("The event transition delta is required for change flow.");
    }

    return `change:${delta}`;
  }

  return flow;
};

const ROUTES = {
  substrates: () => ["GET", "/wallets"],

  events: ({ name }) => [
    "GET",
    `/wallets/${encodeURIComponent(name)}/events`,
  ],

  event: ({ name, activation }) => [
    "GET",
    `/wallets/${encodeURIComponent(name)}/activations/${encodeURIComponent(activation)}/event`,
  ],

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

  miner: ({ name, activation, network, flow, delta }) => [
    "GET",
    `/wallets/${encodeURIComponent(name)}/activations/${encodeURIComponent(activation)}/networks/${encodeURIComponent(network)}/observation?flow=${encodeURIComponent(serializeObservationFlow(flow, delta))}`,
  ],

  minerStart: ({ name, activation, network }) => [
    "POST",
    `/wallets/${encodeURIComponent(name)}/activations/${encodeURIComponent(activation)}/networks/${encodeURIComponent(network)}/observation`,
  ],

  minerStop: ({ name, activation, network, flow, delta }) => [
    "DELETE",
    `/wallets/${encodeURIComponent(name)}/activations/${encodeURIComponent(activation)}/networks/${encodeURIComponent(network)}/observation?flow=${encodeURIComponent(serializeObservationFlow(flow, delta))}`,
  ],

  log: ({ name, activation, network, flow, delta }) => [
    "GET",
    `/wallets/${encodeURIComponent(name)}/activations/${encodeURIComponent(activation)}/networks/${encodeURIComponent(network)}/observation/log?flow=${encodeURIComponent(serializeObservationFlow(flow, delta))}`,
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

  signing: ({ name, activation, network, submission, flow, delta }) => [
    "POST",
    `/wallets/${encodeURIComponent(name)}/activations/${encodeURIComponent(activation)}/networks/${encodeURIComponent(network)}/wirepackets/${encodeURIComponent(submission)}/psbt/sign?flow=${encodeURIComponent(serializeObservationFlow(flow, delta))}`,
  ],

  sighashTypes: ({
    name,
    activation,
    network,
    submission,
    flow,
    delta,
  }) => [
    "GET",
    `/wallets/${encodeURIComponent(name)}/activations/${encodeURIComponent(activation)}/networks/${encodeURIComponent(network)}/wirepackets/${encodeURIComponent(submission)}/sighash-types?flow=${encodeURIComponent(serializeObservationFlow(flow, delta))}`,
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
  "inline-flex min-h-[32px] items-center justify-center rounded-lg border px-3 py-1 text-xs font-medium transition-all duration-200 ease-out active:scale-[0.98] focus:outline-none focus:ring-2 focus:ring-zinc-400/40 disabled:pointer-events-none disabled:opacity-40";
const btnNeutral = `${btn} border-zinc-200/90 bg-white text-zinc-800 shadow-2xs hover:border-zinc-300 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:border-zinc-700 dark:hover:bg-zinc-800/80`;
const btnCompactAction =
  "inline-flex min-h-[28px] items-center justify-center rounded-md border border-zinc-200/90 bg-white px-2 py-0.5 text-[11px] font-medium text-zinc-800 shadow-2xs transition-colors duration-200 ease-out hover:border-zinc-300 hover:bg-zinc-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400/40 disabled:pointer-events-none disabled:opacity-40 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:border-zinc-700 dark:hover:bg-zinc-800/80";
const btnCoordinate =
  "inline-flex min-h-[36px] shrink-0 items-center justify-center rounded-lg border border-emerald-300/90 bg-emerald-50/80 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-700 shadow-2xs transition-all duration-150 hover:border-emerald-400 hover:bg-emerald-100 active:scale-[0.98] active:bg-emerald-200/80 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40 disabled:pointer-events-none disabled:opacity-40 dark:border-emerald-800/80 dark:bg-emerald-950/60 dark:text-emerald-300 dark:hover:border-emerald-700 dark:hover:bg-emerald-950 dark:active:bg-emerald-900/80 dark:focus-visible:ring-emerald-400/35";
const btnSign =
  "inline-flex min-h-[28px] items-center justify-center rounded-md border border-emerald-200/70 bg-transparent px-2 py-0.5 text-[11px] font-medium text-zinc-800 transition-colors duration-200 ease-out hover:border-emerald-300 active:border-emerald-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300/30 disabled:pointer-events-none disabled:opacity-40 dark:border-emerald-800/60 dark:bg-transparent dark:text-zinc-100 dark:hover:border-emerald-700/80 dark:active:border-emerald-600 dark:focus-visible:ring-emerald-500/25";
const btnPrimary = `${btn} border-zinc-900 bg-zinc-900 text-white shadow-2xs hover:bg-zinc-800 dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200`;
const btnSuccess = `${btn} border-emerald-200/90 bg-emerald-50/90 text-emerald-700 hover:border-emerald-300 hover:bg-emerald-100/80 dark:border-emerald-900/70 dark:bg-emerald-950/60 dark:text-emerald-300 dark:hover:bg-emerald-950/90`;
const btnError = `${btn} border-rose-200/90 bg-rose-50/90 text-rose-700 hover:border-rose-300 hover:bg-rose-100/80 dark:border-rose-900/70 dark:bg-rose-950/60 dark:text-rose-300 dark:hover:bg-rose-950/90`;

const card =
  "w-full min-w-0 overflow-hidden rounded-xl border border-zinc-200/90 bg-white/95 p-2.5 shadow-2xs transition-colors duration-200 dark:border-zinc-800/90 dark:bg-zinc-900/90 sm:p-3";
const subCard =
  "w-full min-w-0 overflow-hidden rounded-lg border border-zinc-200/80 bg-zinc-50/70 p-2 transition-colors duration-200 dark:border-zinc-800/80 dark:bg-zinc-950/60 sm:p-2.5";
const metricBox =
  "min-w-0 overflow-hidden rounded-lg border border-zinc-200/80 bg-zinc-50/90 px-2 py-1.5 transition-colors duration-200 dark:border-zinc-800/80 dark:bg-zinc-950/70";

const errText = "text-xs font-medium text-rose-600 dark:text-rose-300";
const okText = "text-xs font-medium text-emerald-600 dark:text-emerald-300";

const LONG_PRESS_MS = 550;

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

async function req([method, path], body, signal) {
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers:
      body !== undefined ? { "Content-Type": "application/json" } : undefined,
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

async function reqBytes([method, path]) {
  const res = await fetch(`${API_BASE}${path}`, {
    method,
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
    const err = new Error(
      data?.error ||
        data?.message ||
        (typeof data === "string" ? data : `HTTP ${res.status}`)
    );
    err.status = res.status;
    throw err;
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

function privateKeyHexToBytes(raw) {
  const normalized = String(raw || "")
    .trim()
    .replace(/^0x/i, "");

  if (!/^[0-9a-fA-F]{64}$/.test(normalized)) {
    throw new Error(
      "Private key must be exactly 64 hexadecimal characters (32 bytes)."
    );
  }

  return Array.from(hexToBytes(normalized));
}

function coordinateToHex32(coordinate) {
  if (Array.isArray(coordinate)) {
    if (coordinate.length !== 32) {
      throw new Error("Event coordinate byte array must have 32 bytes.");
    }
    return bytesToHex(
      Uint8Array.from(coordinate.map((byte) => Number(byte) & 0xff))
    );
  }

  if (coordinate instanceof Uint8Array) {
    if (coordinate.length !== 32) {
      throw new Error("Event coordinate bytes must have 32 bytes.");
    }
    return bytesToHex(coordinate);
  }

  if (typeof coordinate === "string") {
    const normalized = coordinate.trim().replace(/^0x/i, "");
    if (!/^[0-9a-fA-F]{64}$/.test(normalized)) {
      throw new Error("Event coordinate hex must be 64 characters.");
    }
    return normalized.toLowerCase();
  }

  throw new Error("Event coordinate is unavailable on the active event.");
}

function bytesToHex(bytes) {
  return Array.from(bytes)
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function extractUnsignedTxHexFromPsbtHex(psbtHex) {
  const bytes = hexToBytes(psbtHex);
  let offset = 0;

  function requireBytes(length) {
    if (
      !Number.isSafeInteger(length) ||
      length < 0 ||
      offset + length > bytes.length
    ) {
      throw new Error("Unexpected end of PSBT data.");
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

  function readCompactSize() {
    const first = readByte();
    if (first < 0xfd) return first;
    if (first === 0xfd) return readU16LE();
    if (first === 0xfe) return readU32LE();
    const value = readU64LE();
    if (value > BigInt(Number.MAX_SAFE_INTEGER)) {
      throw new Error("PSBT CompactSize length exceeds safe integer range.");
    }
    return Number(value);
  }

  const magic = readBytes(5);
  if (
    magic[0] !== 0x70 ||
    magic[1] !== 0x73 ||
    magic[2] !== 0x62 ||
    magic[3] !== 0x74 ||
    magic[4] !== 0xff
  ) {
    throw new Error("Invalid PSBT magic bytes: expected 70736274ff.");
  }

  while (true) {
    const keyLen = readCompactSize();
    if (keyLen === 0) {
      break;
    }

    const key = readBytes(keyLen);
    const valLen = readCompactSize();
    const val = readBytes(valLen);

    if (key.length === 1 && key[0] === 0x00) {
      if (val.length === 0) {
        throw new Error("PSBT_GLOBAL_UNSIGNED_TX is empty.");
      }
      return bytesToHex(val);
    }
  }

  throw new Error(
    "PSBT global map does not contain PSBT_GLOBAL_UNSIGNED_TX (0x00)."
  );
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

function InputIndexAutocomplete({
  submission,
  rowIndex,
  value,
  inputCount,
  assignedOtherIndexes,
  onSelectIndex,
}) {
  const [query, setQuery] = useState(
    value === "" || value == null ? "" : String(value)
  );
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setQuery(value === "" || value == null ? "" : String(value));
  }, [value]);

  const availableIndexes = useMemo(() => {
    const list = [];
    for (let i = 0; i < inputCount; i++) {
      if (!assignedOtherIndexes.has(i)) {
        list.push(i);
      }
    }
    return list;
  }, [inputCount, assignedOtherIndexes]);

  const filteredSuggestions = useMemo(() => {
    const trimmed = String(query ?? "").trim();
    if (trimmed === "") return availableIndexes;
    return availableIndexes.filter((idx) => String(idx).startsWith(trimmed));
  }, [availableIndexes, query]);

  return (
    <div className="relative">
      <label className="block text-[11px] text-zinc-500">
        Input index (0–{Math.max(0, inputCount - 1)})
        <input
          type="text"
          inputMode="numeric"
          autoComplete="off"
          aria-autocomplete="list"
          aria-expanded={open}
          placeholder={`Available: ${availableIndexes.join(", ") || "none"}`}
          value={query}
          onFocus={() => setOpen(true)}
          onBlur={() => {
            setTimeout(() => setOpen(false), 120);
          }}
          onChange={(event) => {
            const nextQuery = event.target.value;
            setQuery(nextQuery);
            setOpen(true);
            const trimmed = nextQuery.trim();
            if (/^\d+$/.test(trimmed)) {
              const parsed = Number(trimmed);
              if (
                Number.isSafeInteger(parsed) &&
                parsed >= 0 &&
                parsed < inputCount &&
                !assignedOtherIndexes.has(parsed)
              ) {
                onSelectIndex(parsed);
              }
            }
          }}
          className="mt-1 min-h-[34px] w-full rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 font-mono text-xs text-zinc-900 outline-none focus:border-emerald-400 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
        />
      </label>

      {open && filteredSuggestions.length > 0 && (
        <ul
          role="listbox"
          aria-label={`Available input indexes for submission ${submission} row ${rowIndex + 1}`}
          className="absolute z-20 mt-1 max-h-40 w-full overflow-auto rounded-lg border border-zinc-200 bg-white py-1 shadow-lg dark:border-zinc-700 dark:bg-zinc-900"
        >
          {filteredSuggestions.map((idx) => (
            <li key={`idx-opt-${submission}-${rowIndex}-${idx}`}>
              <button
                type="button"
                role="option"
                aria-selected={Number(value) === idx}
                onMouseDown={(e) => {
                  e.preventDefault();
                  setQuery(String(idx));
                  onSelectIndex(idx);
                  setOpen(false);
                }}
                className="flex w-full items-center justify-between px-2.5 py-1.5 text-left font-mono text-xs text-zinc-800 hover:bg-emerald-50 hover:text-emerald-700 dark:text-zinc-200 dark:hover:bg-emerald-950/60 dark:hover:text-emerald-300"
              >
                <span>Input #{idx}</span>
                <span className="text-[10px] text-zinc-400">available</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function UnsignedTransactionSummary({
  substrate,
  activation,
  network,
  submission,
  flow,
  decoded,
}) {
  const inputs = Array.isArray(decoded?.inputs) ? decoded.inputs : [];
  const outputs = Array.isArray(decoded?.outputs) ? decoded.outputs : [];

  return (
    <div className="space-y-2 rounded-lg border border-zinc-200/90 bg-white p-2.5 dark:border-zinc-800 dark:bg-zinc-900">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
          Unsigned transaction · Ready for signing
        </span>
        <span className="rounded-md border border-zinc-200/80 bg-zinc-50 px-2 py-0.5 font-mono text-[10px] text-zinc-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300">
          Submission #{submission}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-5">
        {[
          ["Substrate", substrate || "—"],
          ["Activation", activation ?? "—"],
          ["Network", network || "—"],
          ["Submission", `#${submission}`],
          ["Observation flow", flow || "—"],
        ].map(([label, value]) => (
          <div key={label} className={metricBox}>
            <div className="text-[10px] text-zinc-500">{label}</div>
            <div className="mt-0.5 truncate font-mono text-[11px] font-semibold">
              {value}
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
        {[
          ["Version", decoded?.version ?? "—"],
          ["Locktime", decoded?.locktime ?? "—"],
          ["Total inputs", inputs.length],
          ["Total outputs", outputs.length],
        ].map(([label, value]) => (
          <div key={label} className={metricBox}>
            <div className="text-[10px] text-zinc-500">{label}</div>
            <div className="mt-0.5 font-mono text-xs font-semibold tabular-nums">
              {value}
            </div>
          </div>
        ))}
      </div>

      <div className="space-y-1">
        <div className="text-[11px] font-semibold text-zinc-700 dark:text-zinc-200">
          Inputs ({inputs.length})
        </div>
        <div className="overflow-x-auto rounded-lg border border-zinc-200/80 dark:border-zinc-800">
          <table className="w-full min-w-[460px] border-collapse text-left text-[11px]">
            <thead>
              <tr className="border-b border-zinc-200 bg-zinc-50/70 text-[10px] text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950/60">
                <th className="px-2 py-1 font-medium">Index</th>
                <th className="px-2 py-1 font-medium">Outpoint (txid:vout)</th>
                <th className="px-2 py-1 font-medium">Sequence</th>
              </tr>
            </thead>
            <tbody>
              {inputs.map((inp) => (
                <tr
                  key={`unsigned-in-${submission}-${inp.index}`}
                  className="border-b border-zinc-100 last:border-0 dark:border-zinc-800/60"
                >
                  <td className="px-2 py-1 font-mono tabular-nums">
                    {inp.index}
                  </td>
                  <td className="break-all px-2 py-1 font-mono text-[10px]">
                    {inp.txid}:{inp.vout}
                  </td>
                  <td className="px-2 py-1 font-mono tabular-nums">
                    {inp.sequence}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="space-y-1">
        <div className="text-[11px] font-semibold text-zinc-700 dark:text-zinc-200">
          Outputs ({outputs.length})
        </div>
        <div className="overflow-x-auto rounded-lg border border-zinc-200/80 dark:border-zinc-800">
          <table className="w-full min-w-[480px] border-collapse text-left text-[11px]">
            <thead>
              <tr className="border-b border-zinc-200 bg-zinc-50/70 text-[10px] text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950/60">
                <th className="px-2 py-1 font-medium">Index</th>
                <th className="px-2 py-1 font-medium">Amount (sat)</th>
                <th className="px-2 py-1 font-medium">Script</th>
              </tr>
            </thead>
            <tbody>
              {outputs.map((out) => (
                <tr
                  key={`unsigned-out-${submission}-${out.index}`}
                  className="border-b border-zinc-100 last:border-0 dark:border-zinc-800/60"
                >
                  <td className="px-2 py-1 font-mono tabular-nums">
                    {out.index}
                  </td>
                  <td className="px-2 py-1 font-mono tabular-nums">
                    {out.value_sat.toString()}
                  </td>
                  <td className="break-all px-2 py-1 font-mono text-[10px]">
                    {out.script_pubkey || "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function JsonPanel({ title, value, error, openByDefault = false }) {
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
    <details open={openByDefault} className={`mt-1.5 min-w-0 ${subCard}`}>
      <summary className="flex min-h-8 cursor-pointer list-none items-center justify-between gap-2 [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 truncate text-xs font-semibold text-zinc-700 dark:text-zinc-200">
          {title}
        </span>
        <span className="shrink-0 text-[10px] text-zinc-500">
          {error ? "Error" : "Inspect"}
        </span>
      </summary>

      <div className="mt-1.5 min-w-0 border-t border-zinc-200/70 pt-1.5 dark:border-zinc-800/80">
        <div className="mb-1 flex justify-end">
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

function SubmissionPsbtPanel({ data, loading, error }) {
  if (!loading && !error && !data) return null;

  const unsignedTransaction = data?.unsignedTransaction?.decoded;

  return (
    <details open className={`mt-1.5 min-w-0 ${subCard}`}>
      <summary className="flex min-h-8 cursor-pointer list-none items-center justify-between gap-2 [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 truncate text-xs font-semibold text-zinc-800 dark:text-zinc-100">
          Persisted PSBT
        </span>

        {data && (
          <span className="shrink-0 rounded-md border border-zinc-200/80 bg-white px-2 py-0.5 font-mono text-[10px] tabular-nums text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
            {data.byte_length.toLocaleString()} bytes
          </span>
        )}
      </summary>

      <div className="mt-1.5 min-w-0 space-y-1.5 border-t border-zinc-200/70 pt-1.5 dark:border-zinc-800/80">
        {loading ? (
          <p className="animate-pulse text-xs text-zinc-500">Loading PSBT…</p>
        ) : error ? (
          <p className={`whitespace-pre-wrap break-words ${errText}`}>{error}</p>
        ) : data ? (
          <>
            {unsignedTransaction && (
              <div className="grid grid-cols-2 gap-1.5">
                <div className={metricBox}>
                  <div className="text-[10px] text-zinc-500">
                    Unsigned inputs
                  </div>
                  <div className="mt-0.5 text-xs font-semibold tabular-nums">
                    {unsignedTransaction.inputs.length}
                  </div>
                </div>

                <div className={metricBox}>
                  <div className="text-[10px] text-zinc-500">
                    Unsigned outputs
                  </div>
                  <div className="mt-0.5 text-xs font-semibold tabular-nums">
                    {unsignedTransaction.outputs.length}
                  </div>
                </div>
              </div>
            )}

            <details className="min-w-0">
              <summary className="cursor-pointer select-none text-[11px] font-medium text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300">
                PSBT serialized hex
              </summary>

              <pre className="mt-1 max-h-[55dvh] max-w-full overflow-auto overscroll-contain whitespace-pre-wrap break-all rounded-lg border border-zinc-200/90 bg-white p-2 font-mono text-[10px] leading-relaxed text-zinc-800 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200">
                {data.hex}
              </pre>
            </details>
          </>
        ) : null}
      </div>
    </details>
  );
}

function SubmissionTransactionPanel({ submission, data, loading, error }) {
  const decoded = data?.decoded;
  const inputs = Array.isArray(decoded?.inputs) ? decoded.inputs : [];
  const outputs = Array.isArray(decoded?.outputs) ? decoded.outputs : [];

  if (!loading && !error && !data) return null;

  return (
    <details open className={`mt-1.5 min-w-0 ${subCard}`}>
      <summary className="flex min-h-8 cursor-pointer list-none items-center justify-between gap-2 [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 truncate text-xs font-semibold text-emerald-700 dark:text-emerald-300">
          Authoritative signed transaction · #{submission}
        </span>
        {data && (
          <span className="shrink-0 rounded-md border border-emerald-200/80 bg-emerald-50 px-2 py-0.5 font-mono text-[10px] tabular-nums text-emerald-700 dark:border-emerald-900/70 dark:bg-emerald-950/60 dark:text-emerald-300">
            {data.byte_length?.toLocaleString()} bytes
          </span>
        )}
      </summary>

      <div className="mt-1.5 min-w-0 space-y-1.5 border-t border-zinc-200/70 pt-1.5 dark:border-zinc-800/80">
        {loading ? (
          <p className="animate-pulse text-xs text-zinc-500">
            Loading signed transaction #{submission}…
          </p>
        ) : error ? (
          <p className={`whitespace-pre-wrap break-words ${errText}`}>{error}</p>
        ) : decoded ? (
          <>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-5">
              {[
                ["Inputs", inputs.length],
                ["Outputs", outputs.length],
                ["SegWit", decoded.segwit ? "Yes" : "No"],
                ["Version", decoded.version],
                ["Locktime", decoded.locktime],
              ].map(([label, value]) => (
                <div key={label} className={metricBox}>
                  <div className="text-[10px] text-zinc-500">{label}</div>
                  <div className="mt-0.5 break-all text-xs font-semibold tabular-nums">
                    {value}
                  </div>
                </div>
              ))}
            </div>

            <details className="min-w-0 rounded-lg border border-zinc-200/80 bg-white p-2 dark:border-zinc-800 dark:bg-zinc-900/90">
              <summary className="cursor-pointer select-none text-[11px] font-semibold">
                Signed inputs and witness ({inputs.length})
              </summary>

              <div className="mt-1.5 space-y-1.5">
                {inputs.map((input, index) => {
                  const witness = Array.isArray(input.witness)
                    ? input.witness
                    : [];

                  return (
                    <div
                      key={`signed-${submission}-input-${index}`}
                      className="min-w-0 space-y-1 rounded-lg border border-zinc-200/80 bg-zinc-50/70 p-2 dark:border-zinc-800/80 dark:bg-zinc-950/60"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold">
                          Input #{index}
                        </span>
                        <span className="text-[10px] text-zinc-500">
                          {witness.length} witness item(s)
                        </span>
                      </div>

                      <div className="min-w-0">
                        <div className="text-[10px] text-zinc-500">
                          Previous output
                        </div>
                        <div className="break-all font-mono text-[10px]">
                          {input.txid}:{input.vout}
                        </div>
                      </div>

                      <div className="grid gap-1.5 sm:grid-cols-2">
                        <div className="min-w-0">
                          <div className="text-[10px] text-zinc-500">
                            ScriptSig
                          </div>
                          <pre className="mt-0.5 overflow-x-auto whitespace-pre-wrap break-all rounded border border-zinc-200/80 bg-white p-1.5 font-mono text-[10px] dark:border-zinc-800 dark:bg-zinc-900">
                            {input.script_sig || "Empty"}
                          </pre>
                        </div>

                        <div className="min-w-0">
                          <div className="text-[10px] text-zinc-500">
                            Sequence
                          </div>
                          <div className="mt-0.5 font-mono text-[10px]">
                            {input.sequence}
                          </div>
                        </div>
                      </div>

                      <details className="min-w-0 rounded-lg border border-emerald-200/70 bg-white p-2 dark:border-emerald-900/50 dark:bg-zinc-900">
                        <summary className="cursor-pointer select-none text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                          Actual serialized witness ({witness.length})
                        </summary>

                        <div className="mt-1.5 space-y-1">
                          {witness.length ? (
                            witness.map((item, witnessIndex) => (
                              <div
                                key={`witness-${index}-${witnessIndex}`}
                                className="min-w-0"
                              >
                                <div className="mb-0.5 text-[10px] text-zinc-500">
                                  Witness item {witnessIndex}
                                </div>
                                <pre className="max-w-full overflow-x-auto whitespace-pre-wrap break-all rounded border border-zinc-200/80 bg-zinc-50 p-1.5 font-mono text-[10px] dark:border-zinc-800 dark:bg-zinc-950">
                                  {item}
                                </pre>
                              </div>
                            ))
                          ) : (
                            <p className="text-[10px] text-zinc-500">
                              No witness items in this input.
                            </p>
                          )}
                        </div>
                      </details>
                    </div>
                  );
                })}
              </div>
            </details>

            <details className="min-w-0 rounded-lg border border-zinc-200/80 bg-white p-2 dark:border-zinc-800 dark:bg-zinc-900/90">
              <summary className="cursor-pointer select-none text-[11px] font-semibold">
                Signed outputs ({outputs.length})
              </summary>

              <div className="mt-1.5 overflow-x-auto rounded-lg border border-zinc-200/80 dark:border-zinc-800">
                <table className="w-full min-w-[520px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-zinc-200 bg-zinc-50/70 text-[11px] text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950/60">
                      <th className="px-2 py-1.5 font-medium">Index</th>
                      <th className="px-2 py-1.5 font-medium">Value (sat)</th>
                      <th className="px-2 py-1.5 font-medium">
                        Script Pubkey
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {outputs.map((output) => (
                      <tr
                        key={`signed-${submission}-output-${output.index}`}
                        className="border-b border-zinc-100 last:border-0 dark:border-zinc-800/60"
                      >
                        <td className="px-2 py-1.5 tabular-nums">
                          {output.index}
                        </td>
                        <td className="px-2 py-1.5 font-mono font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                          {output.value_sat.toLocaleString()}
                        </td>
                        <td className="max-w-[20rem] px-2 py-1.5">
                          <div className="break-all font-mono text-[10px]">
                            {output.script_pubkey || "—"}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>

            {data.hex && (
              <details className="min-w-0">
                <summary className="cursor-pointer select-none text-[11px] font-medium text-zinc-500">
                  Raw signed transaction hex
                </summary>
                <pre className="mt-1 max-h-[55dvh] overflow-auto whitespace-pre-wrap break-all rounded-lg border border-zinc-200/90 bg-white p-2 font-mono text-[10px] dark:border-zinc-800 dark:bg-zinc-900">
                  {data.hex}
                </pre>
              </details>
            )}
          </>
        ) : (
          <p className={`text-xs ${errText}`}>
            The persisted response did not contain a decodable transaction.
          </p>
        )}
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
    <details open className={`mt-1.5 min-w-0 ${subCard}`}>
      <summary className="flex min-h-8 cursor-pointer list-none items-center justify-between gap-2 [&::-webkit-details-marker]:hidden">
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

      <div className="mt-1.5 min-w-0 border-t border-zinc-200/70 pt-1.5 dark:border-zinc-800/80">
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
  network,
  activeClip,
  observationFlow,
  activeEvent,
  inputsBySubmission,
  inputsLoadingBySubmission,
  inputsErrorBySubmission,
  onLoadSubmissionInputs,
  psbtBySubmission,
  psbtLoadingBySubmission,
  psbtErrorBySubmission,
  onLoadSubmissionPsbt,
  onLoadSighashTypes,
  transactionBySubmission,
  transactionLoadingBySubmission,
  transactionErrorBySubmission,
  signedTransactionOpenBySubmission,
  setSignedTransactionOpenBySubmission,
  panelBusy,
  onLoadSubmissionTransaction,
  onSignSubmission,
  onNotify,
}) {
  const [signingSubmission, setSigningSubmission] = useState(null);
  const [signingLoadingSubmission, setSigningLoadingSubmission] = useState(null);
  const [signingKeysBySubmission, setSigningKeysBySubmission] = useState({});
  const [signingFormError, setSigningFormError] = useState("");
  const [sighashTypesBySubmission, setSighashTypesBySubmission] = useState({});

  if (!data && !error) return null;
  if (error) return <JsonPanel title="WirePackets" error={error} />;

  const coordinateHex = (() => {
    try {
      return coordinateToHex32(activeEvent?.qtm?.coordinate);
    } catch {
      return "";
    }
  })();

  function getUnsignedDecoded(submission) {
    const record = psbtBySubmission?.[submission];
    if (record?.unsignedTransaction?.decoded) {
      return record.unsignedTransaction.decoded;
    }
    if (record?.hex) {
      try {
        const unsignedHex = extractUnsignedTxHexFromPsbtHex(record.hex);
        return decodeBitcoinTransaction(unsignedHex);
      } catch {
        return null;
      }
    }
    return null;
  }

  function getAuthoritativeInputCount(submission) {
    const decoded = getUnsignedDecoded(submission);
    if (Array.isArray(decoded?.inputs)) {
      return decoded.inputs.length;
    }
    return null;
  }

    async function openSigningForm(submission) {
    setSigningFormError("");

    if (observationFlow !== "receive" && observationFlow !== "change") {
      setSigningFormError("Select an observation flow before signing.");
      return;
    }

    if (
      observationFlow === "change" &&
      (activeEvent?.delta == null || activeEvent.delta === "")
    ) {
      setSigningFormError(
        "The event transition delta is required for change flow."
      );
      return;
    }

    setSigningLoadingSubmission(submission);

    try {
    // Load the PSBT for the selected submission first.
    const psbtRecord = await onLoadSubmissionPsbt(submission);

    const decodedUnsigned = psbtRecord?.unsignedTransaction?.decoded;

    if (!decodedUnsigned || !Array.isArray(decodedUnsigned.inputs)) {
      throw new Error(
        `Unable to decode unsigned transaction from PSBT for submission #${submission}.`
      );
    }

    // Resolve SIGHASH options for the transaction contained in that PSBT.
    const sighashResponse = await onLoadSighashTypes(
      submission,
      observationFlow
    );

    if (!Array.isArray(sighashResponse?.inputs)) {
      throw new Error(
        `Sighash options are unavailable for submission #${submission}.`
      );
    }

    setSighashTypesBySubmission((prev) => ({
      ...prev,
      [submission]: sighashResponse,
    }));

    const inputCount = decodedUnsigned.inputs.length;

    if (inputCount <= 0) {
      throw new Error(
        `Submission #${submission} unsigned transaction has no inputs to sign.`
      );
    }

      const existing = signingKeysBySubmission[submission];

      if (existing?.length) {
        const filtered = [];
        const seen = new Set();

        for (const row of existing) {
          const idx = Number(row.input_index);

          if (
            Number.isSafeInteger(idx) &&
            idx >= 0 &&
            idx < inputCount &&
            !seen.has(idx)
          ) {
            seen.add(idx);

            filtered.push({
              input_index: idx,
              private_key: row.private_key || "",
              sighash_type: row.sighash_type ?? "",
            });
          }
        }

        if (filtered.length > 0) {
          setSigningKeysBySubmission((prev) => ({
            ...prev,
            [submission]: filtered,
          }));

          setSigningSubmission(submission);
          return;
        }
      }

      setSigningKeysBySubmission((prev) => ({
        ...prev,
        [submission]: [
          {
            input_index: 0,
            private_key: "",
            sighash_type: "",
          },
        ],
      }));

      setSigningSubmission(submission);
    } catch (e) {
      setSigningSubmission(null);

      setSigningFormError(
        e?.message ||
          `Failed to load unsigned PSBT transaction for submission #${submission}.`
      );
    } finally {
      setSigningLoadingSubmission(null);
    }
  }

  function updateSigningKey(submission, index, field, value) {
    setSigningFormError("");
    setSigningKeysBySubmission((prev) => ({
      ...prev,
      [submission]: (prev[submission] || []).map((key, position) =>
        position === index ? { ...key, [field]: value } : key
      ),
    }));
  }

  function applyEventCoordinate(submission, index) {
    try {
      const hex = coordinateToHex32(activeEvent?.qtm?.coordinate);
      updateSigningKey(submission, index, "private_key", hex);
      onNotify?.("Applied event.qtm.coordinate as 32-byte key.");
    } catch (e) {
      setSigningFormError(
        e?.message || "Event coordinate is unavailable for signing."
      );
    }
  }

  function addSigningKey(submission) {
    const inputCount = getAuthoritativeInputCount(submission);
    if (inputCount == null || inputCount <= 0) {
      setSigningFormError(
        "Unsigned transaction input count is unavailable. Re-open the signing form."
      );
      return;
    }

    setSigningFormError("");
    setSigningKeysBySubmission((prev) => {
      const keys = prev[submission] || [];
      if (keys.length >= inputCount) {
        return prev;
      }

      const used = new Set(
        keys
          .map((k) => Number(k.input_index))
          .filter((n) => Number.isSafeInteger(n) && n >= 0 && n < inputCount)
      );

      let nextIndex = -1;
      for (let i = 0; i < inputCount; i++) {
        if (!used.has(i)) {
          nextIndex = i;
          break;
        }
      }

      if (nextIndex === -1) {
        return prev;
      }

      return {
        ...prev,
        [submission]: [
          ...keys,
          {
            input_index: nextIndex,
            private_key: "",
            sighash_type: "",
          },
        ],
      };
    });
  }

  function removeSigningKey(submission, index) {
    setSigningFormError("");
    setSigningKeysBySubmission((prev) => ({
      ...prev,
      [submission]: (prev[submission] || []).filter(
        (_, position) => position !== index
      ),
    }));
  }

    async function submitSigningRequest(submission) {
    const inputCount = getAuthoritativeInputCount(submission);

    if (inputCount == null || inputCount <= 0) {
      throw new Error(
        "Decoded unsigned transaction input count is unavailable for validation."
      );
    }

    if (observationFlow !== "receive" && observationFlow !== "change") {
      throw new Error("Select an observation flow before signing.");
    }

    if (
      observationFlow === "change" &&
      (activeEvent?.delta == null || activeEvent.delta === "")
    ) {
      throw new Error(
        "The event transition delta is required for change flow."
      );
    }

    const rows = signingKeysBySubmission[submission] || [];

    if (rows.length !== inputCount) {
      throw new Error(
        `A private key is required for every transaction input. Expected ${inputCount} keys, received ${rows.length}.`
      );
    }

    const indexes = new Set();

    const keys = rows.map((row) => {
      const inputIndex = Number(row.input_index);

      if (
        !Number.isSafeInteger(inputIndex) ||
        inputIndex < 0 ||
        inputIndex >= inputCount
      ) {
        throw new Error(
          `Input index must be between 0 and ${inputCount - 1}.`
        );
      }

      if (indexes.has(inputIndex)) {
        throw new Error(`Duplicate input index: ${inputIndex}.`);
      }

      indexes.add(inputIndex);

      if (
        typeof row.private_key !== "string" ||
        !row.private_key.trim()
      ) {
        throw new Error(
          `A private key is required for input ${inputIndex}.`
        );
      }

      const key = {
        input_index: inputIndex,
        private_key: privateKeyHexToBytes(row.private_key),
        sighash_type: null,
      };

      if (row.sighash_type !== "") {
        const sighash = Number(row.sighash_type);

        if (
          !Number.isSafeInteger(sighash) ||
          sighash < 0 ||
          sighash > 0xffffffff
        ) {
          throw new Error(`Invalid sighash type for input ${inputIndex}.`);
        }

        key.sighash_type = sighash;
      }

      return key;
    });

    for (let index = 0; index < inputCount; index += 1) {
      if (!indexes.has(index)) {
        throw new Error(`Missing signing key for input ${index}.`);
      }
    }

    const success = await onSignSubmission(
      submission,
      { keys },
      observationFlow
    );

    if (success) {
      setSigningFormError("");
      setSigningSubmission(null);
    }
  }

  const entries = Array.isArray(data?.submissions) ? data.submissions : [];
  const budgetMax = parseMaxEvents(data?.budget ?? { max_events: maxEvents });

  const slots = entries.filter((entry, index) => {
    const unit = Number(entry?.unit ?? index);
    const submission = Number(entry?.submission ?? unit);
    const structural =
      unit === 0 && entry?.submission == null && entry?.persisted !== true;

    return !structural && Number.isSafeInteger(submission) && submission >= 0;
  });

  const unitCount =
    typeof data?.unit_count === "number" ? data.unit_count : entries.length;

  const submissionCount =
    typeof data?.submission_count === "number"
      ? data.submission_count
      : budgetMax + 1;

  const persistedCount =
    typeof data?.persisted_count === "number"
      ? data.persisted_count
      : slots.filter((entry) => entry?.persisted === true).length;

  const persistedIds = slots
    .filter((entry) => entry?.persisted === true)
    .map((entry) => Number(entry?.submission ?? entry?.unit))
    .filter((id) => Number.isSafeInteger(id) && id >= 0)
    .sort((a, b) => a - b);

  const missingIds = slots
    .filter((entry) => entry?.persisted !== true)
    .map((entry) => Number(entry?.submission ?? entry?.unit))
    .filter((id) => Number.isSafeInteger(id) && id >= 0)
    .sort((a, b) => a - b);

  const percent =
    submissionCount > 0
      ? Math.min(100, (persistedCount / submissionCount) * 100)
      : 0;

  const bytes =
    typeof data?.bytes === "number"
      ? data.bytes
      : entries.reduce((sum, entry) => sum + (Number(entry?.bytes) || 0), 0);

  const packetCount =
    typeof data?.packet_count === "number"
      ? data.packet_count
      : entries.reduce(
          (sum, entry) =>
            sum +
            (Number(entry?.packet_count) ||
              (Array.isArray(entry?.packets) ? entry.packets.length : 0)),
          0
        );

  return (
    <div className={`mt-1.5 min-w-0 space-y-1.5 ${subCard}`}>
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-200">
          Submissions · Budget 0–{budgetMax}
        </span>

        <div className="flex flex-wrap items-center gap-1.5 text-[11px] tabular-nums text-zinc-600 dark:text-zinc-400">
          <span>{unitCount} units</span>
          <span>·</span>
          <span>
            {persistedCount}/{submissionCount} persisted
          </span>
          <span>·</span>
          <span>{packetCount} packets</span>
          <span>·</span>
          <span>{bytes.toLocaleString()} B</span>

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

      <div className="min-w-0 rounded-lg border border-zinc-200/90 bg-white p-2 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold">Budget coverage</span>
          <span className="text-[11px] tabular-nums text-zinc-500">
            {percent.toFixed(percent % 1 === 0 ? 0 : 1)}%
          </span>
        </div>

        <div className="mt-1 h-2 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-950">
          <div
            className="h-full rounded-full bg-emerald-500 transition-[width] duration-300"
            style={{ width: `${percent}%` }}
          />
        </div>

        <div className="mt-1.5 grid gap-1 text-xs text-zinc-500 sm:grid-cols-2">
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

      {!entries.length ? (
        <p className="text-xs text-zinc-500">
          No submissions returned for this response.
        </p>
      ) : (
        <div className="min-w-0 space-y-1.5">
          {entries.map((entry, index) => {
            const packets = Array.isArray(entry?.packets)
              ? entry.packets
              : [];

            const unit = Number(entry?.unit ?? index);
            const submission = Number(entry?.submission ?? unit);

            const structural =
              unit === 0 &&
              entry?.submission == null &&
              entry?.persisted !== true;

            const persisted = !structural && entry?.persisted === true;

            const hasSubmissionId =
              Number.isSafeInteger(submission) && submission >= 0;

            const subInputs = inputsBySubmission?.[submission];
            const subInputsLoading = Boolean(
              inputsLoadingBySubmission?.[submission]
            );
            const subInputsError = inputsErrorBySubmission?.[submission] || "";

            const subPsbt = psbtBySubmission?.[submission];
            const subPsbtLoading = Boolean(psbtLoadingBySubmission?.[submission]);
            const subPsbtError = psbtErrorBySubmission?.[submission] || "";

            const subTransaction = transactionBySubmission?.[submission];
            const subTransactionLoading = Boolean(
              transactionLoadingBySubmission?.[submission]
            );
            const subTransactionError =
              transactionErrorBySubmission?.[submission] || "";

            const signedOpen = Boolean(
              signedTransactionOpenBySubmission?.[submission]
            );

            const unsignedDecoded = getUnsignedDecoded(submission);
            const signingTxInputs = unsignedDecoded?.inputs;
            const signingInputCount = Array.isArray(signingTxInputs)
              ? signingTxInputs.length
              : 0;
            const signingRows = signingKeysBySubmission[submission] || [];
            const allIndexesAssigned =
              signingInputCount > 0 && signingRows.length >= signingInputCount;

            return (
              <div
                key={`submission-${submission}-${index}`}
                className="min-w-0 rounded-lg border border-zinc-200/90 bg-white p-2 shadow-2xs dark:border-zinc-800 dark:bg-zinc-900 sm:p-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold">
                      {structural
                        ? "Structural unit (0)"
                        : `Submission #${submission}`}
                    </div>
                    {entry?.path && (
                      <div className="mt-0.5 truncate font-mono text-[10px] text-zinc-500">
                        {entry.path}
                      </div>
                    )}
                  </div>

                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                      structural
                        ? "border-zinc-200 bg-zinc-100 text-zinc-600 dark:border-zinc-800 dark:bg-zinc-800 dark:text-zinc-300"
                        : persisted
                          ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/70 dark:bg-emerald-950/60 dark:text-emerald-300"
                          : "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/70 dark:bg-amber-950/60 dark:text-amber-300"
                    }`}
                  >
                    {structural
                      ? "Structural"
                      : persisted
                        ? "Persisted"
                        : "Missing"}
                  </span>
                </div>

                <div className="mt-1 text-[10px] tabular-nums text-zinc-500">
                  {Number(entry?.bytes || 0).toLocaleString()} B ·{" "}
                  {entry?.packet_count ?? packets.length} packets
                </div>

                {structural ? (
                  <p className="mt-1.5 text-xs text-zinc-500">
                    Structural unit; no submission file.
                  </p>
                ) : !persisted ? (
                  <p className="mt-1.5 text-xs text-zinc-500">
                    No persisted file for submission #{submission}.
                  </p>
                ) : (
                  <>
                    {packets.length > 0 && (
                      <details className="mt-1.5 min-w-0 rounded-lg border border-zinc-200/80 bg-zinc-50/50 p-2 dark:border-zinc-800 dark:bg-zinc-950/50">
                        <summary className="cursor-pointer select-none text-[11px] font-medium">
                          Packet details ({packets.length})
                        </summary>
                        <pre className="mt-1.5 max-h-[45dvh] overflow-auto whitespace-pre-wrap break-all rounded-lg border border-zinc-200/80 bg-white p-2 font-mono text-[10px] dark:border-zinc-800 dark:bg-zinc-900">
                          {JSON.stringify(packets, null, 2)}
                        </pre>
                      </details>
                    )}

                    {hasSubmissionId && (
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5 border-t border-zinc-200/70 pt-1.5 dark:border-zinc-800/80">
                        <button
                          type="button"
                          className={btnCompactAction}
                          disabled={subPsbtLoading}
                          onClick={() =>
                            void onLoadSubmissionPsbt(submission).catch(
                              () => {}
                            )
                          }
                        >
                          {subPsbtLoading ? "Loading PSBT…" : "PSBT"}
                        </button>

                        <button
                          type="button"
                          className={btnSign}
                          disabled={
                            Boolean(panelBusy) ||
                            signingLoadingSubmission === submission
                          }
                          onClick={() => {
                            if (signingSubmission === submission) {
                              setSigningSubmission(null);
                              setSigningFormError("");
                            } else {
                              void openSigningForm(submission);
                            }
                          }}
                        >
                          {panelBusy === `signing:${submission}`
                            ? "Signing…"
                            : signingLoadingSubmission === submission
                              ? "Loading PSBT…"
                              : signingSubmission === submission
                                ? "Close signing"
                                : "Sign"}
                        </button>

                        <button
                          type="button"
                          className={btnCompactAction}
                          disabled={subTransactionLoading}
                          aria-label={`Open signed transaction for submission ${submission}`}
                          aria-expanded={signedOpen}
                          title="Open authoritative persisted signed transaction"
                          onClick={() => {
                            const open = !signedOpen;

                            setSignedTransactionOpenBySubmission((prev) => ({
                              ...prev,
                              [submission]: open,
                            }));

                            if (
                              open &&
                              !subTransaction &&
                              !subTransactionLoading
                            ) {
                              void onLoadSubmissionTransaction(submission).catch(
                                () => {}
                              );
                            }
                          }}
                        >
                          📁🟢
                        </button>
                      </div>
                    )}

                    {signingFormError && signingSubmission !== submission && (
                      <p role="alert" className={`mt-1.5 ${errText}`}>
                        {signingFormError}
                      </p>
                    )}

                    {signingSubmission === submission &&
                      Array.isArray(signingTxInputs) && (
                        <form
                          className="mt-2 space-y-2 rounded-lg border border-emerald-200/80 bg-emerald-50/40 p-2.5 dark:border-emerald-900/60 dark:bg-emerald-950/20"
                          onSubmit={async (event) => {
                            event.preventDefault();

                            try {
                              await submitSigningRequest(submission);
                            } catch (e) {
                              setSigningSubmission(submission);
                              setSigningFormError(
                                e?.message || "Invalid signing request."
                              );
                              console.error(
                                "Transaction signing request failed:",
                                e
                              );
                            }
                          }}
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="text-xs font-semibold">
                                Transaction signing · #{submission}
                              </div>
                              <p className="text-[10px] text-zinc-500">
                                Authoritative unsigned inputs:{" "}
                                {signingInputCount} (indexes 0–
                                {Math.max(0, signingInputCount - 1)}).
                              </p>
                            </div>

                            <span className="shrink-0 font-mono text-[10px] text-zinc-500">
                              {signingRows.length}/{signingInputCount} keys
                            </span>
                          </div>

                          <UnsignedTransactionSummary
                            substrate={activeClip?.substrate}
                            activation={activeClip?.activation}
                            network={network}
                            submission={submission}
                            flow={observationFlow}
                            decoded={unsignedDecoded}
                          />

                          {signingRows.map((key, index) => {
                            const assignedOtherIndexes = new Set(
                              signingRows
                                .filter((_, pos) => pos !== index)
                                .map((row) => Number(row.input_index))
                                .filter(
                                  (idx) =>
                                    Number.isSafeInteger(idx) &&
                                    idx >= 0 &&
                                    idx < signingInputCount
                                )
                            );

                            const inputSighash = sighashTypesBySubmission?.[
                              submission
                            ]?.inputs?.find(
                              (item) =>
                                Number(item.input_index) ===
                                Number(key.input_index)
                            );

                            const sighashOptions = Array.isArray(
                              inputSighash?.options
                            )
                              ? inputSighash.options
                              : [];

                            const suggestedSighash =
                              inputSighash?.suggested ?? null;

                            return (
                              <div
                                key={`${submission}-signing-key-${index}`}
                                className="space-y-1.5 rounded-lg border border-zinc-200/80 bg-white p-2 dark:border-zinc-800 dark:bg-zinc-900"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-[11px] font-semibold">
                                    Input signing key #{index + 1}
                                  </span>

                                  <button
                                    type="button"
                                    className={btnCompactAction}
                                    onClick={() =>
                                      removeSigningKey(submission, index)
                                    }
                                  >
                                    Remove
                                  </button>
                                </div>

                                <InputIndexAutocomplete
                                  submission={submission}
                                  rowIndex={index}
                                  value={key.input_index}
                                  inputCount={signingInputCount}
                                  assignedOtherIndexes={assignedOtherIndexes}
                                  onSelectIndex={(nextIdx) =>
                                    updateSigningKey(
                                      submission,
                                      index,
                                      "input_index",
                                      nextIdx
                                    )
                                  }
                                />

                                <div className="flex items-end gap-1.5">
                                  <label className="min-w-0 flex-1 text-[11px] text-zinc-500">
                                    Private key · 32 bytes hexadecimal
                                    <input
                                      type="text"
                                      autoComplete="off"
                                      autoCapitalize="off"
                                      spellCheck={false}
                                      required
                                      maxLength={64}
                                      minLength={64}
                                      placeholder="64 hexadecimal characters"
                                      value={key.private_key}
                                      onChange={(event) =>
                                        updateSigningKey(
                                          submission,
                                          index,
                                          "private_key",
                                          event.target.value
                                        )
                                      }
                                      className="mt-1 min-h-[36px] w-full rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 font-mono text-xs text-zinc-900 outline-none focus:border-emerald-400 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
                                    />
                                  </label>

                                  <button
                                    type="button"
                                    className={btnCoordinate}
                                    disabled={!coordinateHex}
                                    title={
                                      coordinateHex
                                        ? "Fill this input with active event.qtm.coordinate"
                                        : "No active event QTM coordinate available"
                                    }
                                    onClick={() =>
                                      applyEventCoordinate(submission, index)
                                    }
                                  >
                                    coordinate
                                  </button>
                                </div>

                                <div className="space-y-1.5">
                                  <label className="block text-[11px] text-zinc-500">
                                    Sighash type · optional
                                    <select
                                      value={key.sighash_type ?? ""}
                                      onChange={(event) =>
                                        updateSigningKey(
                                          submission,
                                          index,
                                          "sighash_type",
                                          event.target.value
                                        )
                                      }
                                      className="mt-1 min-h-[34px] w-full rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs text-zinc-900 outline-none focus:border-emerald-400 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
                                    >
                                      <option value="">
                                        Automatic · script default
                                      </option>

                                      {sighashOptions.map((option) => (
                                        <option
                                          key={`${option.value}-${option.name}`}
                                          value={String(option.value)}
                                        >
                                          {option.label} · {option.name}
                                        </option>
                                      ))}
                                    </select>
                                  </label>

                                  <div className="flex min-w-0 flex-wrap items-center gap-1">
                                    <span className="mr-1 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                                      Suggested
                                    </span>

                                    {suggestedSighash && (
                                      <button
                                        type="button"
                                        title={suggestedSighash.description}
                                        onClick={() =>
                                          updateSigningKey(
                                            submission,
                                            index,
                                            "sighash_type",
                                            String(suggestedSighash.value)
                                          )
                                        }
                                        className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold transition-colors ${
                                          Number(key.sighash_type) ===
                                          suggestedSighash.value
                                            ? "border-emerald-400 bg-emerald-100 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950 dark:text-emerald-200"
                                            : "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300"
                                        }`}
                                      >
                                        {suggestedSighash.label}
                                      </button>
                                    )}

                                    {inputSighash?.taproot === true && (
                                      <span className="text-[10px] text-zinc-500">
                                        Taproot
                                      </span>
                                    )}

                                    {inputSighash?.taproot === false && (
                                      <span className="text-[10px] text-zinc-500">
                                        Non-Taproot
                                      </span>
                                    )}

                                    {!inputSighash && (
                                      <span className="text-[10px] text-zinc-500">
                                        Loading input suggestions…
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                            );
                          })}

                          {signingFormError && (
                            <p role="alert" className={errText}>
                              {signingFormError}
                            </p>
                          )}

                          <button
                            type="button"
                            className={btnCompactAction}
                            disabled={allIndexesAssigned}
                            onClick={() => addSigningKey(submission)}
                          >
                            + Add input key
                          </button>

                          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-emerald-200/60 pt-2 dark:border-emerald-900/50">
                            <span className="text-[10px] text-zinc-500">
                              Keys are submitted in one transaction-level request.
                            </span>

                            <button
                              type="submit"
                              className={btnSuccess}
                              disabled={Boolean(panelBusy)}
                            >
                              {panelBusy === `signing:${submission}`
                                ? "Signing…"
                                : "Submit signing request"}
                            </button>
                          </div>
                        </form>
                      )}

                    {signedOpen && (
                      <SubmissionTransactionPanel
                        submission={submission}
                        data={subTransaction}
                        loading={subTransactionLoading}
                        error={subTransactionError}
                      />
                    )}

                    <SubmissionPsbtPanel
                      data={subPsbt}
                      loading={subPsbtLoading}
                      error={subPsbtError}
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

      <details className="text-[11px] text-zinc-500">
        <summary className="cursor-pointer select-none">
          Raw aggregate response
        </summary>

        <pre className="mt-1 max-h-[55dvh] overflow-auto whitespace-pre-wrap break-all rounded-lg border border-zinc-200/90 bg-white p-2 font-mono text-[10px] dark:border-zinc-800 dark:bg-zinc-900">
          {JSON.stringify(data, null, 2)}
        </pre>
      </details>
    </div>
  );
}

function EventMetrics({ event }) {
  return (
    <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-3">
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
  const [logOpen, setLogOpen] = useState(false);
  const [packetData, setPacketData] = useState(null);
  const [packetError, setPacketError] = useState("");
  const [inputsBySubmission, setInputsBySubmission] = useState({});
  const [inputsLoadingBySubmission, setInputsLoadingBySubmission] = useState({});
  const [inputsErrorBySubmission, setInputsErrorBySubmission] = useState({});

  const [psbtBySubmission, setPsbtBySubmission] = useState({});
  const [psbtLoadingBySubmission, setPsbtLoadingBySubmission] = useState({});
  const [psbtErrorBySubmission, setPsbtErrorBySubmission] = useState({});

   const [observationFlow, setObservationFlow] = useState("");

  const [transactionBySubmission, setTransactionBySubmission] = useState({});
  const [transactionLoadingBySubmission, setTransactionLoadingBySubmission] =
    useState({});
  const [transactionErrorBySubmission, setTransactionErrorBySubmission] =
    useState({});

  const [signedTransactionOpenBySubmission, setSignedTransactionOpenBySubmission] =
    useState({});

  const [signingData, setSigningData] = useState(null);
  const [signingError, setSigningError] = useState("");
  const [boardData, setBoardData] = useState(null);
  const [boardError, setBoardError] = useState("");
  const [panelBusy, setPanelBusy] = useState("");

  async function runPanel(key, fn, setValue, setError, label) {
    setPanelBusy(key);
    setValue(null);
    setError("");
    try {
      const value = await fn();
      setValue(value);
      return value;
    } catch (e) {
      setError(e?.message || `Failed to load ${label}.`);
      throw e;
    } finally {
      setPanelBusy("");
    }
  }

  const handleStopMiner = useCallback(async () => {
    setLogData(null);
    setLogError("");
    setLogOpen(false);
    await onStop(observationFlow);
  }, [onStop, observationFlow]);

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

  const loadSighashTypes = useCallback(
    async (submission, flow) => {
      const substrateName = activeClip?.substrate;
      const activation = activeClip?.activation;
      if (!substrateName || activation == null) {
        throw new Error("Active substrate or activation is unavailable.");
      }
      return req(
        ROUTES.sighashTypes({
          name: substrateName,
          activation,
          network,
          submission,
          flow,
          delta: activeEvent?.delta,
        })
      );
    },
    [activeClip?.substrate, activeClip?.activation, activeEvent?.delta, network]
  );

  async function loadSubmissionPsbt(submission) {
    if (!Number.isSafeInteger(submission) || submission < 0) {
      return null;
    }

    setPsbtLoadingBySubmission((prev) => ({
      ...prev,
      [submission]: true,
    }));

    setPsbtErrorBySubmission((prev) => ({
      ...prev,
      [submission]: "",
    }));

    try {
      const psbt = await onSubmissionPsbt(submission);

      if (!psbt || typeof psbt.hex !== "string" || !psbt.hex) {
        throw new Error(`Empty PSBT response for submission #${submission}.`);
      }

      const unsignedHex = extractUnsignedTxHexFromPsbtHex(psbt.hex);
      const decodedUnsigned = decodeBitcoinTransaction(unsignedHex);

      if (!Array.isArray(decodedUnsigned.inputs)) {
        throw new Error(
          `Unable to decode unsigned transaction for submission #${submission}.`
        );
      }

      const record = {
        ...psbt,
        unsignedTransaction: {
          hex: unsignedHex,
          decoded: decodedUnsigned,
        },
      };

      setPsbtBySubmission((prev) => ({
        ...prev,
        [submission]: record,
      }));

      return record;
    } catch (e) {
      const msg =
        e?.message || `Failed to load PSBT for submission #${submission}.`;

      setPsbtErrorBySubmission((prev) => ({
        ...prev,
        [submission]: msg,
      }));

      throw new Error(msg);
    } finally {
      setPsbtLoadingBySubmission((prev) => ({
        ...prev,
        [submission]: false,
      }));
    }
  }

  const loadSubmissionTransaction = useCallback(
    async (submission) => {
      if (!Number.isSafeInteger(submission) || submission < 0) return null;

      setTransactionLoadingBySubmission((prev) => ({
        ...prev,
        [submission]: true,
      }));
      setTransactionErrorBySubmission((prev) => ({
        ...prev,
        [submission]: "",
      }));

      try {
        const [transaction, inputResponse] = await Promise.all([
          onSubmissionTransaction(submission),
          onSubmissionInputs(submission).catch(() => null),
        ]);
        const inputs = Array.isArray(inputResponse)
          ? inputResponse
          : Array.isArray(inputResponse?.inputs)
            ? inputResponse.inputs
            : [];
        const decoded = decodeBitcoinTransaction(transaction.hex);

        if (Array.isArray(inputResponse) || Array.isArray(inputResponse?.inputs)) {
          setInputsBySubmission((prev) => ({
            ...prev,
            [submission]: inputs,
          }));
        }

        const txRecord = {
          ...transaction,
          decoded,
          inputs,
        };

        setTransactionBySubmission((prev) => ({
          ...prev,
          [submission]: txRecord,
        }));

        return txRecord;
      } catch (e) {
        const msg =
          e?.status === 404
            ? `Signed Bitcoin transaction not found for submission #${submission}.`
            : e?.message ||
              `Failed to load persisted transaction for submission #${submission}.`;
        setTransactionErrorBySubmission((prev) => ({
          ...prev,
          [submission]: msg,
        }));
        throw new Error(msg);
      } finally {
        setTransactionLoadingBySubmission((prev) => ({
          ...prev,
          [submission]: false,
        }));
      }
    },
    [onSubmissionInputs, onSubmissionTransaction]
  );

  const handleSignSubmission = useCallback(
    async (submission, request, flow) => {
      setPanelBusy(`signing:${submission}`);
      setSigningData(null);
      setSigningError("");

      try {
        const result = await onSigning(submission, request, flow);

        setSigningData(result);

        setSignedTransactionOpenBySubmission((prev) => ({
          ...prev,
          [submission]: true,
        }));

        await loadSubmissionTransaction(submission).catch(() => {});

        return true;
      } catch (e) {
        setSigningError(e?.message || "Transaction signing failed.");
        return false;
      } finally {
        setPanelBusy("");
      }
    },
    [onSigning, loadSubmissionTransaction]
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

      <div className={`mt-2 ${subCard}`}>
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
        <div className="mt-1.5 grid grid-cols-2 gap-1.5">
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
                className="mt-1 min-h-[34px] w-full min-w-0 rounded-lg border border-zinc-200/90 bg-white px-2.5 py-1 text-xs tabular-nums text-zinc-900 outline-none transition-colors focus:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:border-zinc-600"
              />
            </label>
          ))}
        </div>
        <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] text-zinc-500">Target: 1–{maxEvents}</span>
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
            className={`mt-1.5 ${
              budgetMessage.type === "success" ? okText : errText
            }`}
          >
            {budgetMessage.text}
          </p>
        )}
      </div>

      <div className={`mt-1.5 ${subCard}`}>
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold">BitMiner</span>
          {minerStatus?.pid != null && (
            <span className="font-mono text-[10px] text-zinc-500">
              PID {minerStatus.pid}
            </span>
          )}
        </div>

        <label className="mt-1.5 block min-w-0 text-[11px] font-medium text-zinc-500">
          Observation flow
                    <select
            value={observationFlow}
            required
            disabled={minerBusy || running}
            onChange={(e) => setObservationFlow(e.target.value)}
            className="mt-1 min-h-[36px] w-full min-w-0 rounded-lg border border-zinc-200/90 bg-white px-2.5 py-1.5 text-xs text-zinc-900 outline-none transition-colors focus:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:border-zinc-600"
          >
            <option value="" disabled>
              Select observation flow
            </option>
            <option value="receive">Receive</option>
            <option value="change">Change</option>
          </select>
        </label>

        <div className="mt-1.5 flex flex-wrap gap-1.5">
          <button
            type="button"
            className={btnSuccess}
            disabled={minerBusy || running}
            onClick={() => onStart(observationFlow)}
          >
            {minerBusy ? "Working…" : "Start"}
          </button>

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
            onClick={() => onRefresh(observationFlow)}
          >
            Refresh
          </button>
        </div>

        {minerMessage && (
          <p
            role="status"
            className={`mt-1.5 ${
              /fail|error|unable|invalid/i.test(minerMessage)
                ? errText
                : okText
            }`}
          >
            {minerMessage}
          </p>
        )}

        {minerStatus?.error && !running && (
          <p className={`mt-1 whitespace-pre-wrap break-words ${errText}`}>
            {minerStatus.error}
          </p>
        )}

        {minerStatus && (
          <div className="mt-1.5 min-w-0 space-y-0.5 text-[10px] text-zinc-500">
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

      <div className={`mt-1.5 ${subCard}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold">Observation & payloads</span>
          {panelBusy && (
            <span className="animate-pulse text-[10px] text-zinc-500">
              Loading {panelBusy}…
            </span>
          )}
        </div>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          <button
            type="button"
            className={btnNeutral}
            disabled={!!panelBusy}
            onClick={async () => {
              setLogOpen(true);
              try {
                await runPanel(
                  "log",
                  () => onLog(observationFlow),
                  setLogData,
                  setLogError,
                  "log"
                );
              } catch {
                // Error already captured in logError.
              }
            }}
          >
            Logs
          </button>

          <button
            type="button"
            className={btnNeutral}
            disabled={!!panelBusy}
            onClick={async () => {
              try {
                await runPanel(
                  "packets",
                  async () => {
                    setInputsBySubmission({});
                    setInputsLoadingBySubmission({});
                    setInputsErrorBySubmission({});
                    return onPackets();
                  },
                  setPacketData,
                  setPacketError,
                  "WirePackets"
                );
              } catch {
                // Error already captured in packetError.
              }
            }}
          >
            WirePackets
          </button>

          <button
            type="button"
            className={btnNeutral}
            disabled={!!panelBusy}
            onClick={async () => {
              try {
                await runPanel(
                  "board",
                  onNetworkBoard,
                  setBoardData,
                  setBoardError,
                  "network board"
                );
              } catch {
                // Error already captured in boardError.
              }
            }}
          >
            Payload board
          </button>
        </div>

        {logOpen && (
          <JsonPanel
            title="Observation log"
            value={logData}
            error={logError}
            openByDefault
          />
        )}
        <WirePacketsPanel
          data={packetData}
          error={packetError}
          maxEvents={maxEvents}
          network={network}
          activeClip={activeClip}
          observationFlow={observationFlow}
          activeEvent={activeEvent}
          inputsBySubmission={inputsBySubmission}
          inputsLoadingBySubmission={inputsLoadingBySubmission}
          inputsErrorBySubmission={inputsErrorBySubmission}
          onLoadSubmissionInputs={loadSubmissionInputs}
          psbtBySubmission={psbtBySubmission}
          psbtLoadingBySubmission={psbtLoadingBySubmission}
          psbtErrorBySubmission={psbtErrorBySubmission}
          onLoadSubmissionPsbt={loadSubmissionPsbt}
          onLoadSighashTypes={loadSighashTypes}
          transactionBySubmission={transactionBySubmission}
          transactionLoadingBySubmission={transactionLoadingBySubmission}
          transactionErrorBySubmission={transactionErrorBySubmission}
          signedTransactionOpenBySubmission={signedTransactionOpenBySubmission}
          setSignedTransactionOpenBySubmission={
            setSignedTransactionOpenBySubmission
          }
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

  const refreshStatus = useCallback(
    async (name, activation, network, flow, delta) => {
      const key = `${name}:${activation}:${network}`;

      try {
        const status = await req(
          ROUTES.miner({ name, activation, network, flow, delta })
        );

        setMinerStatuses((prev) => ({ ...prev, [key]: status }));
        return status;
      } catch (e) {
        setMinerStatuses((prev) => ({
          ...prev,
          [key]: { running: false, error: e.message },
        }));
        throw e;
      }
    },
    []
  );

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

      const isStale = () =>
        ctrl.signal.aborted || requestId !== activationRequestSeqRef.current;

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
          ROUTES.networks({
            name: substrateName,
            activation,
          }),
          undefined,
          ctrl.signal
        );

        if (isStale()) return;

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
            refreshStatus(
              validated.substrate,
              validated.activation,
              network,
              "receive",
              validated.event?.delta
            )
          )
        );

        void req(
          ROUTES.event({
            name: substrateName,
            activation,
          }),
          undefined,
          ctrl.signal
        )
          .then((eventData) => {
            if (isStale()) return;

            const persistedEvent = eventData?.event ?? eventData;

            const eventActivation = normalizeActivationId(
              persistedEvent?.activation
            );

            if (eventActivation !== activation) {
              throw new Error(
                `Persisted event activation mismatch: expected ${activation}.`
              );
            }

            const coordinate =
              persistedEvent?.qtm?.coordinate ??
              persistedEvent?.event?.qtm?.coordinate ??
              persistedEvent?.coordinate;

            if (coordinate == null) {
              throw new Error(
                `Persisted event ${activation} has no QTM coordinate.`
              );
            }

            const coordinateHex = coordinateToHex32(coordinate);

            const enrichedEvent = {
              ...validated.event,
              ...persistedEvent,
              qtm: {
                ...(persistedEvent.qtm || {}),
                coordinate: coordinateHex,
                commitment:
                  persistedEvent?.qtm?.commitment ??
                  persistedEvent?.commitment,
              },
            };

            if (isStale()) return;

            setActiveEvent(enrichedEvent);
          })
          .catch((e) => {
            if (isStale() || e?.name === "AbortError") {
              return;
            }

            console.error(
              "[EventStore] Optional persisted event load failed:",
              e
            );
          });
      } catch (e) {
        if (isStale() || e?.name === "AbortError") {
          return;
        }

        console.error("[EventStore] Activation context failed:", {
          substrate: substrateName,
          activation,
          error: e,
        });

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
      if (activations.length > 0 && !activations.includes(normalized)) {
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
    async (network, action, flow) => {
      if (!activeClip) return;

      const name = activeClip.substrate;
      const activation = activeClip.activation;
      const key = `${name}:${activation}:${network}`;
      const delta = activeEvent?.delta;

      if (
        flow == null ||
        flow === "" ||
        (flow === "change" && (delta == null || delta === ""))
      ) {
        setMinerMessages((prev) => ({
          ...prev,
          [key]: "Unable to resolve the selected observation flow.",
        }));
        return;
      }

      setMinerBusy((prev) => ({ ...prev, [key]: true }));

      try {
        await req(
          action === "start"
            ? ROUTES.minerStart({ name, activation, network })
            : ROUTES.minerStop({
                name,
                activation,
                network,
                flow,
                delta,
              }),
          action === "start" ? { flow } : undefined
        );

        if (action === "stop") {
          setMinerMessages((prev) => ({
            ...prev,
            [key]: "Stopped",
          }));

          setMinerStatuses((prev) => ({
            ...prev,
            [key]: {
              ...(prev[key] || {}),
              running: false,
              error: undefined,
            },
          }));
        } else {
          setMinerMessages((prev) => ({
            ...prev,
            [key]: "Started",
          }));

          await refreshStatus(name, activation, network, flow, delta);
        }
      } catch (e) {
        setMinerMessages((prev) => ({
          ...prev,
          [key]: e.message || `${action} failed.`,
        }));
      } finally {
        setMinerBusy((prev) => ({
          ...prev,
          [key]: false,
        }));
      }
    },
    [activeClip, activeEvent, refreshStatus]
  );

  const fetchPanel = useCallback(
    async (network, kind, extra, flow, requestBody) => {
      if (!activeClip) return null;

      const args = {
        name: activeClip.substrate,
        activation: activeClip.activation,
        network,
      };

      if (kind === "log") {
        const delta = activeEvent?.delta;

        if (
          flow == null ||
          flow === "" ||
          (flow === "change" && (delta == null || delta === ""))
        ) {
          throw new Error("Unable to resolve the selected observation flow.");
        }

        return req(ROUTES.log({ ...args, flow, delta }));
      }

      if (kind === "packets") return req(ROUTES.wirepackets(args));

      if (kind === "inputs") {
        return req(ROUTES.submissionInputs({ ...args, submission: extra }));
      }

      if (kind === "psbt") {
        return reqBytes(ROUTES.submissionPsbt({ ...args, submission: extra }));
      }

      if (kind === "transaction") {
        return reqBytes(
          ROUTES.submissionTransaction({ ...args, submission: extra })
        );
      }

            if (kind === "signing") {
        if (flow !== "receive" && flow !== "change") {
          throw new Error("Invalid selected observation flow.");
        }

        if (
          flow === "change" &&
          (activeEvent?.delta == null || activeEvent.delta === "")
        ) {
          throw new Error(
            "The event transition delta is required for change flow."
          );
        }

        return req(
          ROUTES.signing({
            ...args,
            submission: extra,
            flow,
            delta: activeEvent?.delta,
          }),
          requestBody
        );
      }

      if (kind === "board") return req(ROUTES.networkBoard(args));

      return null;
    },
    [activeClip, activeEvent]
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
    selectedSubstrate?.name ||
    selectedSubstrateName ||
    activeClip?.substrate ||
    "";

  return (
    <main className="min-h-dvh w-full min-w-0 overflow-x-clip bg-zinc-50 px-1 py-1.5 font-sans text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100 sm:px-1.5 sm:py-2">
      <div className="mx-auto flex w-full min-w-0 max-w-[1920px] flex-col gap-1.5 sm:gap-2">
        <header className="flex min-w-0 flex-wrap items-end justify-between gap-2 px-0.5">
          <div className="min-w-0">
            <h1 className="text-lg font-semibold tracking-tight sm:text-2xl">
              Event Store
            </h1>
            <p className="mt-0.5 text-xs text-zinc-500">
              Activations, budgets, BitMiner controls, and persisted submissions.
            </p>
          </div>
          {activeClip && (
            <div className="max-w-full truncate rounded-lg border border-zinc-200/90 bg-white px-2.5 py-1 text-xs shadow-2xs dark:border-zinc-800 dark:bg-zinc-900">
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
            className="w-full min-w-0 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-300"
          >
            {notice}
          </div>
        )}

        <section className={card}>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <label className="flex min-w-0 flex-col gap-1 text-xs font-medium text-zinc-600 dark:text-zinc-400">
              Substrate
              <select
                value={currentSelectorSubstrate}
                disabled={loadingSubstrates}
                onChange={(e) => selectSubstrate(e.target.value)}
                className="min-h-[36px] w-full min-w-0 rounded-lg border border-zinc-200/90 bg-zinc-50/80 px-2.5 py-1.5 text-xs text-zinc-900 outline-none transition-colors focus:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:border-zinc-600"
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
            <label className="flex min-w-0 flex-col gap-1 text-xs font-medium text-zinc-600 dark:text-zinc-400">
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
                className="min-h-[36px] w-full min-w-0 rounded-lg border border-zinc-200/90 bg-zinc-50/80 px-2.5 py-1.5 text-xs text-zinc-900 outline-none transition-colors focus:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:border-zinc-600"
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
            <p className="mt-2 animate-pulse text-xs text-zinc-500">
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
              <p className="mt-2 text-xs text-zinc-500">
                No persisted activations found for {currentSelectorSubstrate}.
              </p>
            )}
          {error && <p className={`mt-2 ${errText}`}>{error}</p>}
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
          <section className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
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
              <div className="grid min-w-0 grid-cols-1 gap-1.5 xl:grid-cols-2">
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
                      onStop={(flow) => minerAction(network, "stop", flow)}
                      onRefresh={(flow) =>
                        refreshStatus(
                          activeClip.substrate,
                          activeClip.activation,
                          network,
                          flow,
                          activeEvent?.delta
                        ).catch((e) =>
                          setMinerMessages((prev) => ({
                            ...prev,
                            [key]: e.message,
                          }))
                        )
                      }
                      onLog={(flow) => fetchPanel(network, "log", undefined, flow)}
                      onPackets={() => fetchPanel(network, "packets")}
                      onSubmissionInputs={(submission) =>
                        fetchPanel(network, "inputs", submission)
                      }
                      onSubmissionPsbt={(submission) =>
                        fetchPanel(network, "psbt", submission)
                      }
                      onSubmissionTransaction={(submission) =>
                        fetchPanel(network, "transaction", submission)
                      }
                      onSigning={(submission, request, flow) =>
                        fetchPanel(
                          network,
                          "signing",
                          submission,
                          flow,
                          request
                        )
                      }
                      onNetworkBoard={() => fetchPanel(network, "board")}
                      onNotify={setNotice}
                    />
                  );
                })}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-zinc-300 p-3 text-xs text-zinc-500 dark:border-zinc-800">
                No networks registered for this activation.
              </div>
            )}
          </section>
        )}
      </div>
    </main>
  );
}