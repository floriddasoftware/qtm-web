"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

const API_BASE = (
  process.env.NEXT_PUBLIC_QTM_API_BASE ||
  "https://qtm-api.onrender.com"
).replace(/\/+$/, "");

const REFRESH_INTERVAL_MS = 30000;
const FLOW = "receive";

const PANEL =
  "min-w-0 overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900";
const MUTED = "text-zinc-500 dark:text-zinc-400";
const ERROR = "text-pink-600 dark:text-pink-400";
const BUTTON =
  "inline-flex min-h-9 items-center justify-center gap-2 rounded-xl border border-zinc-300 px-3 py-2 text-xs font-semibold transition hover:bg-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-700 dark:hover:bg-zinc-800";
const BUTTON_PRIMARY =
  "inline-flex min-h-9 items-center justify-center gap-2 rounded-xl bg-zinc-950 px-3 py-2 text-xs font-semibold text-white transition hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200";

async function apiRequest(path, options = {}) {
  let response;

  try {
    response = await fetch(`${API_BASE}${path}`, {
      method: options.method || "GET",
      headers: {
        Accept: "application/json",
        ...(options.body ? { "Content-Type": "application/json" } : {}),
      },
      body: options.body ? JSON.stringify(options.body) : undefined,
      cache: "no-store",
      signal: options.signal,
    });
  } catch (cause) {
    if (cause?.name === "AbortError") throw cause;
    throw new Error(
      `Could not reach qtm-api at ${API_BASE}: ${
        cause instanceof Error ? cause.message : "network error"
      }`,
    );
  }

  const text = await response.text();
  let data = {};

  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { message: text };
    }
  }

  if (!response.ok) {
    const message =
      data?.error || data?.message || data?.detail ||
      `Request failed with HTTP ${response.status}`;
    throw new Error(`${message} [HTTP ${response.status}]`);
  }

  return data;
}

function entriesOf(value, keys = []) {
  if (Array.isArray(value)) return value;
  for (const key of keys) {
    if (Array.isArray(value?.[key])) return value[key];
  }
  return [];
}

function pathIdentifier(entry) {
  return String(
    entry?.path ??
    entry?.identifier ??
    entry?.network_path ??
    entry?.name ??
    entry?.id ??
    "",
  );
}

function networkId(entry) {
  return String(entry?.id ?? entry?.name ?? "").trim();
}

function substrateName(entry) {
  return String(entry?.name ?? "");
}

function parseActivation(value) {
  const number = Number(value);
  return Number.isFinite(number) && number >= 0
    ? Math.floor(number)
    : 0;
}

function humanize(value) {
  return String(value ?? "")
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatTime(value) {
  if (value === null || value === undefined || value === "") return "—";
  const date =
    typeof value === "number"
      ? new Date(value * 1000)
      : new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString();
}

function formatBytes(value) {
  if (!Number.isFinite(Number(value))) return "—";
  const bytes = Number(value);
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function safeJson(value) {
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

function shortHash(value, size = 12) {
  const text = String(value ?? "");
  if (text.length <= size * 2) return text || "—";
  return `${text.slice(0, size)}…${text.slice(-size)}`;
}

function chainLabel(network) {
  const value = `${network?.name ?? ""} ${network?.id ?? ""} ${network?.coin ?? ""}`
    .toLowerCase();

  if (value.includes("segwit") || value.includes("native")) {
    return "Bitcoin SegWit";
  }
  if (value.includes("legacy")) return "Bitcoin Legacy";
  if (value.includes("bitcoin") || value.includes("btc")) {
    return humanize(network?.name ?? network?.id ?? "Bitcoin");
  }
  return humanize(network?.name ?? network?.id ?? "Network");
}

function eventForActivation(events, activation) {
  const matches = events.filter(
    (event) => parseActivation(event?.activation) === activation,
  );
  return matches[matches.length - 1] ?? null;
}

function Badge({ children, tone = "neutral" }) {
  const tones = {
    neutral:
      "border-zinc-200 bg-zinc-50 text-zinc-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
    live:
      "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300",
    error:
      "border-pink-300 bg-pink-50 text-pink-700 dark:border-pink-900 dark:bg-pink-950/40 dark:text-pink-300",
  };

  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[10px] font-semibold ${tones[tone] || tones.neutral}`}>
      {children}
    </span>
  );
}

function Value({ label, value, mono = false }) {
  return (
    <div className="min-w-0 rounded-xl bg-zinc-50 px-3 py-2 dark:bg-zinc-950/60">
      <p className={`text-[10px] font-semibold uppercase tracking-wide ${MUTED}`}>
        {label}
      </p>
      <p className={`mt-1 break-words text-xs font-medium ${mono ? "font-mono" : ""}`}>
        {value === null || value === undefined || value === "" ? "—" : String(value)}
      </p>
    </div>
  );
}

function ErrorText({ children }) {
  if (!children) return null;
  return (
    <p role="status" className={`break-words text-xs leading-5 ${ERROR}`}>
      {children}
    </p>
  );
}

function CopyButton({ value, label = "Copy" }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(String(value ?? ""));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1200);
    } catch {
      setCopied(false);
    }
  };

  return (
    <button
      type="button"
      onClick={copy}
      disabled={!value}
      className="rounded-lg border border-zinc-200 px-2 py-1 text-[10px] font-semibold hover:bg-zinc-100 disabled:opacity-40 dark:border-zinc-700 dark:hover:bg-zinc-800"
    >
      {copied ? "Copied" : label}
    </button>
  );
}

function PersistentEvent({ event, activation, loading, error }) {
  return (
    <div className="mt-4 rounded-xl border border-zinc-200 bg-zinc-50/70 p-3 dark:border-zinc-800 dark:bg-zinc-950/40">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold">Persistent event</p>
          <p className={`mt-0.5 text-[10px] ${MUTED}`}>
            Substrate event store · activation {activation}
          </p>
        </div>
        <Badge tone={event ? "live" : error ? "error" : "neutral"}>
          {loading ? "Loading" : event ? "Persisted" : error ? "Unavailable" : "No event"}
        </Badge>
      </div>

      {error ? (
        <div className="mt-2"><ErrorText>{error}</ErrorText></div>
      ) : event ? (
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
          <Value label="Kind" value={event.kind ?? event.type ?? "—"} />
          <Value label="Activation" value={event.activation} />
          <Value label="Dimension" value={event.dimension} />
          <Value label="Structural value" value={event.structural_value} />
          <Value label="Retained mass" value={event.retained_mass} />
          <Value label="Depth objects" value={event.depth_objects} />
          <div className="col-span-2 min-w-0 sm:col-span-3">
            <Value label="Record" value={event.record ?? event.record_name ?? event.id ?? "—"} mono />
          </div>
        </div>
      ) : (
        <p className={`mt-3 text-xs ${MUTED}`}>
          No persisted event was returned for this activation.
        </p>
      )}
    </div>
  );
}

const PAYLOAD_TYPES = {
  0: { name: "Payload", priority: 0 },
  1: { name: "Address", priority: 1 },
  2: { name: "Wallet", priority: 2 },
  3: { name: "Mempool", priority: 3 },
};

function payloadMetadata(transaction) {
  const value = transaction?.payload_type;
  if (typeof value === "number") return PAYLOAD_TYPES[value] ?? {
    name: `Unknown (${value})`,
    priority: value,
  };

  if (value && typeof value === "object") {
    const code = Number(value.code ?? value.priority);
    return {
      name: value.name ?? PAYLOAD_TYPES[code]?.name ?? "Unknown",
      priority: Number.isFinite(code)
        ? code
        : value.priority ?? "—",
    };
  }

  return PAYLOAD_TYPES[0];
}

function TransactionCard({ transaction, index }) {
  const [showRaw, setShowRaw] = useState(false);
  const [showInputs, setShowInputs] = useState(false);
  const [showOutputs, setShowOutputs] = useState(false);

  const metadata = payloadMetadata(transaction);
  const inputs = Array.isArray(transaction.inputs) ? transaction.inputs : [];
  const outputs = Array.isArray(transaction.outputs) ? transaction.outputs : [];
  const raw = transaction.raw_transaction ?? transaction.raw_transaction_hex ?? "";

  return (
    <article className="min-w-0 rounded-xl border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className={`text-[10px] font-semibold uppercase tracking-wide ${MUTED}`}>
            Transaction {index + 1}
          </p>
          <p className="mt-1 break-all font-mono text-xs font-semibold">
            {transaction.txid ?? transaction.tx_hash ?? "Unknown txid"}
          </p>
        </div>
        <Badge tone="live">{metadata.name} · priority {metadata.priority}</Badge>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Value label="Inputs" value={transaction.input_count ?? inputs.length} />
        <Value label="Outputs" value={transaction.output_count ?? outputs.length} />
        <Value label="Witness" value={transaction.has_witness ? "Present" : "None"} />
        <Value label="Fee mass" value={transaction.fee_mass ?? "—"} />
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className={BUTTON} onClick={() => setShowInputs((v) => !v)}>
          {showInputs ? "Hide inputs" : `Inputs (${inputs.length})`}
        </button>
        <button type="button" className={BUTTON} onClick={() => setShowOutputs((v) => !v)}>
          {showOutputs ? "Hide outputs" : `Outputs (${outputs.length})`}
        </button>
        <button type="button" className={BUTTON} onClick={() => setShowRaw((v) => !v)}>
          {showRaw ? "Hide raw transaction" : "Raw transaction"}
        </button>
      </div>

      {showInputs && (
        <div className="mt-3 space-y-2">
          {inputs.length ? inputs.map((input, inputIndex) => (
            <div key={`${input.previous_output_txid}-${input.previous_output_vout}-${inputIndex}`} className="rounded-lg bg-zinc-50 p-3 dark:bg-zinc-950">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold">Input {input.input_index ?? inputIndex}</p>
                <Badge>{input.value_sat ?? input.value ?? "—"} sat</Badge>
              </div>
              <p className={`mt-2 break-all font-mono text-[10px] ${MUTED}`}>
                {input.previous_output_txid ?? "—"}:{input.previous_output_vout ?? "—"}
              </p>
              <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                <Value label="Sequence" value={input.sequence} />
                <Value label="Previous output script" value={input.previous_output_script_pubkey ?? "—"} mono />
                <Value label="ScriptSig" value={input.script_sig ?? "—"} mono />
                <Value label="Witness items" value={Array.isArray(input.witness) ? input.witness.length : 0} />
              </div>
              {Array.isArray(input.witness) && input.witness.length > 0 && (
                <details className="mt-2 rounded-lg border border-zinc-200 p-2 dark:border-zinc-800">
                  <summary className="cursor-pointer text-[10px] font-semibold">
                    Witness stack
                  </summary>
                  <div className="mt-2 space-y-1">
                    {input.witness.map((item, witnessIndex) => (
                      <div key={witnessIndex} className="break-all font-mono text-[10px]">
                        <span className={MUTED}>[{witnessIndex}] </span>{item}
                      </div>
                    ))}
                  </div>
                </details>
              )}
            </div>
          )) : <p className={`text-xs ${MUTED}`}>No input metadata was returned.</p>}
        </div>
      )}

      {showOutputs && (
        <div className="mt-3 space-y-2">
          {outputs.length ? outputs.map((output, outputIndex) => (
            <div key={`${output.vout ?? outputIndex}-${outputIndex}`} className="rounded-lg bg-zinc-50 p-3 dark:bg-zinc-950">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold">Output {output.vout ?? outputIndex}</p>
                <Badge>{output.value_sat ?? output.value ?? "—"} sat</Badge>
              </div>
              <p className={`mt-2 break-all font-mono text-[10px] ${MUTED}`}>
                {output.script_pubkey ?? "No script returned"}
              </p>
            </div>
          )) : <p className={`text-xs ${MUTED}`}>No output metadata was returned.</p>}
        </div>
      )}

      {showRaw && (
        <div className="mt-3 rounded-xl border border-zinc-200 p-3 dark:border-zinc-800">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold">Consensus transaction bytes</p>
            <CopyButton value={raw} />
          </div>
          <p className={`mt-2 break-all font-mono text-[10px] leading-5 ${MUTED}`}>
            {raw || "Raw transaction bytes were not returned."}
          </p>
        </div>
      )}
    </article>
  );
}

function MempoolPanel({
  open,
  onToggle,
  data,
  loading,
  error,
  onRefresh,
}) {
  const transactions = Array.isArray(data?.transactions)
    ? data.transactions
    : [];

  return (
    <div className="mt-4 overflow-hidden rounded-xl border border-emerald-200 dark:border-emerald-900/70">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex min-h-12 w-full items-center justify-between gap-3 bg-emerald-50/70 px-3 py-2.5 text-left transition hover:bg-emerald-50 dark:bg-emerald-950/20 dark:hover:bg-emerald-950/40"
      >
        <span className="min-w-0">
          <span className="block text-xs font-semibold">Inbound memory pool</span>
          <span className={`mt-0.5 block text-[10px] ${MUTED}`}>
            Live miner memory · Receive flow · hardware inbound
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-2">
          {data && <Badge tone="live">{data.count ?? transactions.length} tx</Badge>}
          <span className="text-sm">{open ? "−" : "+"}</span>
        </span>
      </button>

      {open && (
        <div className="space-y-3 border-t border-emerald-200 p-3 dark:border-emerald-900/70">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={loading ? "neutral" : error ? "error" : "live"}>
                {loading ? "Reading miner" : error ? "Unavailable" : "Live source"}
              </Badge>
              <span className={`text-[10px] ${MUTED}`}>
                {data?.flow ?? FLOW} · {transactions.length} transactions
              </span>
            </div>
            <button type="button" onClick={onRefresh} disabled={loading} className={BUTTON}>
              {loading ? "Loading…" : "Refresh pool"}
            </button>
          </div>

          {error && <ErrorText>{error}</ErrorText>}

          {loading && !data && (
            <p className={`py-5 text-center text-xs ${MUTED}`}>
              Reading transactions from the selected running miner…
            </p>
          )}

          {!loading && !error && transactions.length === 0 && data && (
            <p className={`py-5 text-center text-xs ${MUTED}`}>
              The selected inbound miner currently has no in-memory transactions.
            </p>
          )}

          {transactions.map((transaction, index) => (
            <TransactionCard
              key={transaction.txid ?? transaction.tx_hash ?? index}
              transaction={transaction}
              index={index}
            />
          ))}

          {data?.source && (
            <p className={`text-[10px] ${MUTED}`}>
              Source: {data.source}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

function NetworkCard({
  network,
  selected,
  onSelect,
  event,
  activation,
  eventLoading,
  eventError,
  mempoolOpen,
  onToggleMempool,
  mempoolData,
  mempoolLoading,
  mempoolError,
  onRefreshMempool,
  runtimeLoading,
  runtimeStatus,
  runtimeError,
  onStart,
}) {
  const label = chainLabel(network);
  const identifier = pathIdentifier(network);
  const id = networkId(network);
  const bitcoin = /bitcoin|btc/i.test(`${label} ${id}`);

  return (
    <article
      className={`min-w-0 rounded-2xl border p-3 transition sm:p-4 ${
        selected
          ? "border-emerald-400 bg-emerald-50/30 shadow-sm ring-1 ring-emerald-400/30 dark:border-emerald-800 dark:bg-emerald-950/10"
          : "border-zinc-200 bg-white hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700"
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <button
          type="button"
          onClick={onSelect}
          aria-pressed={selected}
          className="min-w-0 flex-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
        >
          <span className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold">{label}</span>
            {selected && <Badge tone="live">Selected path</Badge>}
          </span>
          <span className={`mt-1 block break-all font-mono text-[10px] ${MUTED}`}>
            {id || identifier}
          </span>
        </button>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Badge>{network.coin !== undefined ? `Coin ${network.coin}` : "Network path"}</Badge>
          <button type="button" onClick={onSelect} className={selected ? BUTTON_PRIMARY : BUTTON}>
            {selected ? "Selected" : "Select"}
          </button>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
        <Value label="Network ID" value={id || "—"} mono />
        <Value label="Purpose" value={network.purpose ?? "—"} />
        <Value label="Derivation path" value={identifier || "—"} mono />
      </div>

      <PersistentEvent
        event={event}
        activation={activation}
        loading={eventLoading}
        error={eventError}
      />

      {bitcoin && (
        <>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Badge tone={runtimeStatus?.running ? "live" : "neutral"}>
                {runtimeStatus?.running ? "Inbound running" : "Inbound not confirmed"}
              </Badge>
              {runtimeStatus?.flow && (
                <span className={`text-[10px] ${MUTED}`}>{runtimeStatus.flow}</span>
              )}
            </div>
            <button
              type="button"
              onClick={onStart}
              disabled={runtimeLoading || runtimeStatus?.running === true}
              className={BUTTON}
            >
              {runtimeLoading
                ? "Starting…"
                : runtimeStatus?.running
                  ? "Running"
                  : "Start inbound"}
            </button>
          </div>
          {runtimeError && <div className="mt-2"><ErrorText>{runtimeError}</ErrorText></div>}

          <MempoolPanel
            open={mempoolOpen}
            onToggle={onToggleMempool}
            data={mempoolData}
            loading={mempoolLoading}
            error={mempoolError}
            onRefresh={onRefreshMempool}
          />
        </>
      )}
    </article>
  );
}

export default function NetworkPage() {
  const [networks, setNetworks] = useState([]);
  const [substrates, setSubstrates] = useState([]);
  const [selectedSubstrate, setSelectedSubstrate] = useState("");
  const [selectedActivation, setSelectedActivation] = useState(0);
  const [selectedPath, setSelectedPath] = useState("");

  const [substrateState, setSubstrateState] = useState(null);
  const [eventStore, setEventStore] = useState(null);
  const [stateError, setStateError] = useState("");
  const [eventError, setEventError] = useState("");
  const [networkError, setNetworkError] = useState("");
  const [loading, setLoading] = useState(true);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [lastRefresh, setLastRefresh] = useState(null);

  const [expandedMempools, setExpandedMempools] = useState({});
  const [mempools, setMempools] = useState({});
  const [mempoolLoading, setMempoolLoading] = useState({});
  const [mempoolErrors, setMempoolErrors] = useState({});

  const [runtimeStatuses, setRuntimeStatuses] = useState({});
  const [runtimeLoading, setRuntimeLoading] = useState({});
  const [runtimeErrors, setRuntimeErrors] = useState({});

  const requestRef = useRef(null);
  const requestIdRef = useRef(0);
  const mempoolControllersRef = useRef(new Map());

  const selectedNetwork = useMemo(
    () => networks.find((entry) => pathIdentifier(entry) === selectedPath) ?? null,
    [networks, selectedPath],
  );

  const persistedEvents = eventStore?.events ?? [];

  const activationOptions = useMemo(() => {
    const values = new Set();
    values.add(parseActivation(substrates.find(
      (entry) => substrateName(entry) === selectedSubstrate,
    )?.activations));

    for (const event of persistedEvents) {
      values.add(parseActivation(event?.activation));
    }

    values.add(selectedActivation);
    return [...values].filter(Number.isFinite).sort((a, b) => a - b);
  }, [substrates, selectedSubstrate, persistedEvents, selectedActivation]);

  const scopeKey = useCallback(
    (network) =>
      `${selectedSubstrate}:${selectedActivation}:${networkId(network)}:${FLOW}`,
    [selectedSubstrate, selectedActivation],
  );

  const loadBase = useCallback(async ({ silent = false } = {}) => {
    requestRef.current?.abort();
    const controller = new AbortController();
    requestRef.current = controller;
    const requestId = ++requestIdRef.current;

    if (!silent) setLoading(true);
    setNetworkError("");
    setStateError("");
    setEventError("");

    try {
      const [networkResult, substrateResult] = await Promise.all([
        apiRequest("/networks", { signal: controller.signal }),
        apiRequest("/wallets", { signal: controller.signal }),
      ]);

      if (requestId !== requestIdRef.current) return;

      const nextNetworks = entriesOf(networkResult, ["networks"]);
      const nextSubstrates = entriesOf(substrateResult, ["substrates"]);

      setNetworks(nextNetworks);
      setSubstrates(nextSubstrates);

      const currentSubstrate = selectedSubstrate;
      const validSubstrate = nextSubstrates.some(
        (entry) => substrateName(entry) === currentSubstrate,
      );
      const nextSubstrate = validSubstrate
        ? currentSubstrate
        : substrateName(nextSubstrates[0]);

      if (nextSubstrate && nextSubstrate !== currentSubstrate) {
        setSelectedSubstrate(nextSubstrate);
      }

      const currentPath = selectedPath;
      const validPath = nextNetworks.some(
        (entry) => pathIdentifier(entry) === currentPath,
      );
      if (!validPath && nextNetworks.length) {
        setSelectedPath(pathIdentifier(nextNetworks[0]));
      }

      setLastRefresh(new Date());
    } catch (error) {
      if (error?.name !== "AbortError" && requestId === requestIdRef.current) {
        setNetworkError(error.message || "Unable to load network paths.");
      }
    } finally {
      if (requestId === requestIdRef.current) setLoading(false);
    }
  }, [selectedSubstrate, selectedPath]);

  const loadPersistentData = useCallback(async (name) => {
    if (!name) {
      setSubstrateState(null);
      setEventStore(null);
      return;
    }

    const encoded = encodeURIComponent(name);
    const [stateResult, eventsResult] = await Promise.allSettled([
      apiRequest(`/wallets/${encoded}`),
      apiRequest(`/wallets/${encoded}/events`),
    ]);

    if (stateResult.status === "fulfilled") {
      setSubstrateState(stateResult.value);
      setStateError("");
    } else {
      setStateError(stateResult.reason?.message || "Persistent state unavailable.");
    }

    if (eventsResult.status === "fulfilled") {
      const events = entriesOf(eventsResult.value, ["events"]);
      setEventStore({ ...eventsResult.value, events });
      setEventError("");
      const activations = events.map((event) => parseActivation(event.activation));
      if (activations.length) {
        setSelectedActivation((current) =>
          Math.max(current, ...activations),
        );
      }
    } else {
      setEventError(eventsResult.reason?.message || "Persistent event store unavailable.");
    }
  }, []);

  const fetchMempool = useCallback(async (network, { silent = false } = {}) => {
    const id = networkId(network);
    if (!selectedSubstrate || !id) return;

    const key = scopeKey(network);
    mempoolControllersRef.current.get(key)?.abort();

    const controller = new AbortController();
    mempoolControllersRef.current.set(key, controller);

    setMempoolErrors((current) => ({ ...current, [key]: "" }));
    if (!silent) setMempoolLoading((current) => ({ ...current, [key]: true }));

    const path =
      `/wallets/${encodeURIComponent(selectedSubstrate)}` +
      `/activations/${selectedActivation}` +
      `/networks/${encodeURIComponent(id)}/mempool?flow=${encodeURIComponent(FLOW)}`;

    try {
      const result = await apiRequest(path, { signal: controller.signal });
      if (mempoolControllersRef.current.get(key) !== controller) return;

      setMempools((current) => ({ ...current, [key]: result }));
      setMempoolErrors((current) => ({ ...current, [key]: "" }));
    } catch (error) {
      if (error?.name === "AbortError") return;
      if (mempoolControllersRef.current.get(key) !== controller) return;

      setMempoolErrors((current) => ({
        ...current,
        [key]: error.message || "Unable to read the inbound miner mempool.",
      }));
    } finally {
      if (mempoolControllersRef.current.get(key) === controller) {
        mempoolControllersRef.current.delete(key);
        setMempoolLoading((current) => ({ ...current, [key]: false }));
      }
    }
  }, [selectedSubstrate, selectedActivation, scopeKey]);

  const loadRuntimeStatus = useCallback(async (network) => {
    const id = networkId(network);
    if (!selectedSubstrate || !id) return;

    const key = scopeKey(network);
    const path =
      `/wallets/${encodeURIComponent(selectedSubstrate)}` +
      `/activations/${selectedActivation}` +
      `/networks/${encodeURIComponent(id)}/observation?flow=${encodeURIComponent(FLOW)}`;

    try {
      const result = await apiRequest(path);
      setRuntimeStatuses((current) => ({ ...current, [key]: result }));
      setRuntimeErrors((current) => ({ ...current, [key]: "" }));
    } catch (error) {
      setRuntimeStatuses((current) => ({ ...current, [key]: null }));
      setRuntimeErrors((current) => ({
        ...current,
        [key]: error.message || "Runtime status unavailable.",
      }));
    }
  }, [selectedSubstrate, selectedActivation, scopeKey]);

  const startInbound = useCallback(async (network) => {
    const id = networkId(network);
    if (!selectedSubstrate || !id) return;

    const key = scopeKey(network);
    setRuntimeLoading((current) => ({ ...current, [key]: true }));
    setRuntimeErrors((current) => ({ ...current, [key]: "" }));

    const path =
      `/wallets/${encodeURIComponent(selectedSubstrate)}` +
      `/activations/${selectedActivation}` +
      `/networks/${encodeURIComponent(id)}/observation`;

    try {
      await apiRequest(path, {
        method: "POST",
        body: { flow: FLOW },
      });

      await loadRuntimeStatus(network);
      const isOpen = expandedMempools[key];
      if (isOpen) await fetchMempool(network);
    } catch (error) {
      setRuntimeErrors((current) => ({
        ...current,
        [key]: error.message || "Unable to start the inbound runtime.",
      }));
    } finally {
      setRuntimeLoading((current) => ({ ...current, [key]: false }));
    }
  }, [
    selectedSubstrate,
    selectedActivation,
    scopeKey,
    loadRuntimeStatus,
    fetchMempool,
    expandedMempools,
  ]);

  const toggleMempool = useCallback(async (network) => {
    const key = scopeKey(network);
    const nextOpen = !expandedMempools[key];

    setExpandedMempools((current) => ({ ...current, [key]: nextOpen }));

    if (nextOpen) {
      await Promise.all([
        fetchMempool(network),
        loadRuntimeStatus(network),
      ]);
    }
  }, [scopeKey, expandedMempools, fetchMempool, loadRuntimeStatus]);

  useEffect(() => {
    loadBase();
    return () => {
      requestRef.current?.abort();
      for (const controller of mempoolControllersRef.current.values()) {
        controller.abort();
      }
    };
  }, [loadBase]);

  useEffect(() => {
    if (!selectedSubstrate) return;
    loadPersistentData(selectedSubstrate);
  }, [selectedSubstrate, loadPersistentData]);

  useEffect(() => {
    setMempools({});
    setMempoolErrors({});
    setMempoolLoading({});
    setRuntimeStatuses({});
    setRuntimeErrors({});
    setExpandedMempools({});
  }, [selectedSubstrate, selectedActivation]);

  useEffect(() => {
    if (!autoRefresh) return undefined;

    const interval = window.setInterval(() => {
      loadBase({ silent: true });
      if (selectedSubstrate) {
        loadPersistentData(selectedSubstrate);
      }

      networks.forEach((network) => {
        const key = scopeKey(network);
        if (expandedMempools[key]) {
          fetchMempool(network, { silent: true });
        }
      });
    }, REFRESH_INTERVAL_MS);

    return () => window.clearInterval(interval);
  }, [
    autoRefresh,
    loadBase,
    loadPersistentData,
    selectedSubstrate,
    networks,
    expandedMempools,
    scopeKey,
    fetchMempool,
  ]);

  const selectedHost = substrates.find(
    (entry) => substrateName(entry) === selectedSubstrate,
  );

  const selectedEvent = eventForActivation(persistedEvents, selectedActivation);

  const refreshAll = () => {
    loadBase();
    if (selectedSubstrate) loadPersistentData(selectedSubstrate);
    networks.forEach((network) => {
      const key = scopeKey(network);
      if (expandedMempools[key]) fetchMempool(network);
    });
  };

  return (
    <main className="min-h-screen w-full min-w-0 bg-zinc-50 text-zinc-950 dark:bg-zinc-950 dark:text-zinc-50">
      <div className="mx-auto w-full max-w-7xl px-3 py-5 sm:px-5 sm:py-8 lg:px-8">
        <header className="mb-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-700 dark:text-emerald-400">
                QTM · Bitcoin runtime
              </p>
              <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
                Network paths
              </h1>
              <p className={`mt-2 max-w-2xl text-xs leading-5 sm:text-sm ${MUTED}`}>
                Each path has its own persistent event view and its own live
                inbound miner memory pool. Persistent records and live
                transactions are read from separate sources.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={refreshAll} className={BUTTON_PRIMARY}>
                Refresh
              </button>
              <button
                type="button"
                onClick={() => setAutoRefresh((value) => !value)}
                aria-pressed={autoRefresh}
                className={BUTTON}
              >
                Auto refresh: {autoRefresh ? "On" : "Off"}
              </button>
              <a
                href={selectedSubstrate
                  ? `/?substrate=${encodeURIComponent(selectedSubstrate)}`
                  : "/"}
                className={BUTTON}
              >
                QTM workspace
              </a>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <Badge>{networks.length} registered paths</Badge>
            <Badge>{substrates.length} substrates</Badge>
            <Badge tone="live">Inbound flow: Receive</Badge>
            <Badge>{lastRefresh ? `Updated ${lastRefresh.toLocaleTimeString()}` : "Waiting for data"}</Badge>
          </div>
        </header>

        {networkError && (
          <div className={`${PANEL} mb-4 p-3`}>
            <ErrorText>{networkError}</ErrorText>
          </div>
        )}

        <section className={`${PANEL} mb-5 p-3 sm:p-4`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold">Persistent substrate</h2>
              <p className={`mt-1 text-[11px] ${MUTED}`}>
                Event records are loaded from the substrate event store.
              </p>
            </div>
            <Badge tone={eventStore ? "live" : "neutral"}>
              {eventStore ? `${persistedEvents.length} persisted events` : "Event store"}
            </Badge>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_12rem]">
            <label className="block min-w-0">
              <span className={`mb-1.5 block text-[10px] font-semibold uppercase tracking-wide ${MUTED}`}>
                Substrate
              </span>
              <select
                value={selectedSubstrate}
                onChange={(event) => setSelectedSubstrate(event.target.value)}
                disabled={loading || substrates.length === 0}
                className="h-10 w-full rounded-xl border border-zinc-300 bg-white px-3 text-xs outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-950"
              >
                {!substrates.length && <option value="">{loading ? "Loading…" : "No substrates"}</option>}
                {substrates.map((entry) => {
                  const name = substrateName(entry);
                  return <option key={name} value={name}>{name}</option>;
                })}
              </select>
            </label>

            <label className="block min-w-0">
              <span className={`mb-1.5 block text-[10px] font-semibold uppercase tracking-wide ${MUTED}`}>
                Activation
              </span>
              <select
                value={selectedActivation}
                onChange={(event) => setSelectedActivation(parseActivation(event.target.value))}
                className="h-10 w-full rounded-xl border border-zinc-300 bg-white px-3 text-xs outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 dark:border-zinc-700 dark:bg-zinc-950"
              >
                {activationOptions.map((activation) => (
                  <option key={activation} value={activation}>{activation}</option>
                ))}
              </select>
            </label>
          </div>

          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
            <Value label="Substrate" value={substrateState?.name ?? selectedHost?.name ?? selectedSubstrate} />
            <Value label="Dimension" value={substrateState?.dimension ?? "—"} />
            <Value label="Commitment" value={substrateState?.commitment ?? "—"} mono />
          </div>

          {(stateError || eventError) && (
            <div className="mt-3 space-y-1">
              <ErrorText>{stateError}</ErrorText>
              <ErrorText>{eventError}</ErrorText>
            </div>
          )}
        </section>

        <section className="mb-5">
          <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold">Bitcoin network paths</h2>
              <p className={`mt-1 text-[11px] ${MUTED}`}>
                Select a path to highlight it. Each Bitcoin card owns its own inbound pool panel.
              </p>
            </div>
            <span className={`text-[10px] ${MUTED}`}>
              {selectedPath ? `Selected: ${selectedPath}` : "No path selected"}
            </span>
          </div>

          {loading && networks.length === 0 ? (
            <div className={`${PANEL} p-8 text-center text-xs ${MUTED}`}>
              Loading registered network paths…
            </div>
          ) : networks.length === 0 ? (
            <div className={`${PANEL} p-8 text-center text-xs ${MUTED}`}>
              No registered network paths were returned by qtm-api.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
              {networks.map((network, index) => {
                const identifier = pathIdentifier(network);
                const key = scopeKey(network);
                const event = eventForActivation(persistedEvents, selectedActivation);

                return (
                  <NetworkCard
                    key={`${networkId(network)}-${identifier}-${index}`}
                    network={network}
                    selected={identifier === selectedPath}
                    onSelect={() => setSelectedPath(identifier)}
                    event={event}
                    activation={selectedActivation}
                    eventLoading={!eventStore && !eventError}
                    eventError={eventError}
                    mempoolOpen={Boolean(expandedMempools[key])}
                    onToggleMempool={() => toggleMempool(network)}
                    mempoolData={mempools[key]}
                    mempoolLoading={Boolean(mempoolLoading[key])}
                    mempoolError={mempoolErrors[key]}
                    onRefreshMempool={() => fetchMempool(network)}
                    runtimeLoading={Boolean(runtimeLoading[key])}
                    runtimeStatus={runtimeStatuses[key]}
                    runtimeError={runtimeErrors[key]}
                    onStart={() => startInbound(network)}
                  />
                );
              })}
            </div>
          )}
        </section>

        <section className={`${PANEL} p-3 sm:p-4`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold">Persistent event records</h2>
              <p className={`mt-1 text-[11px] ${MUTED}`}>
                Full substrate event history from GET /wallets/:name/events.
              </p>
            </div>
            <Badge>{persistedEvents.length} records</Badge>
          </div>

          {persistedEvents.length ? (
            <div className="mt-3 space-y-2">
              {persistedEvents.map((event, index) => (
                <details
                  key={`${event.record ?? event.activation ?? "event"}-${index}`}
                  className="rounded-xl border border-zinc-200 dark:border-zinc-800"
                  open={parseActivation(event.activation) === selectedActivation}
                >
                  <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-2 px-3 py-3 text-xs">
                    <span className="font-semibold">
                      {event.kind ?? event.type ?? "Event"} · activation {event.activation ?? "—"}
                    </span>
                    <span className={MUTED}>
                      dimension {event.dimension ?? "—"}
                    </span>
                  </summary>
                  <div className="grid grid-cols-2 gap-2 border-t border-zinc-200 p-3 dark:border-zinc-800 sm:grid-cols-3">
                    <Value label="Record" value={event.record ?? "—"} mono />
                    <Value label="Structural value" value={event.structural_value} />
                    <Value label="Retained mass" value={event.retained_mass} />
                    <Value label="Depth objects" value={event.depth_objects} />
                  </div>
                </details>
              ))}
            </div>
          ) : (
            <p className={`py-6 text-center text-xs ${MUTED}`}>
              {eventError || "No persistent event records are available."}
            </p>
          )}
        </section>

        <footer className={`mt-6 border-t border-zinc-200 pt-4 text-[10px] leading-5 dark:border-zinc-800 ${MUTED}`}>
          QTM Network · Persistent event store · Flow-scoped inbound Bitcoin mempool · qtm-api
        </footer>
      </div>
    </main>
  );
}
