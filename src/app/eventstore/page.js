"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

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
  
  signing: ({ name, activation, network, commitment }) => [
    "GET",
    `/wallets/${encodeURIComponent(name)}/activations/${encodeURIComponent(activation)}/networks/${encodeURIComponent(network)}/wirepacket/${encodeURIComponent(commitment)}/signing`,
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
  "inline-flex items-center justify-center rounded-lg border px-3 py-1.5 text-xs font-medium transition focus:outline-none focus:ring-2 focus:ring-zinc-400/40 disabled:pointer-events-none disabled:opacity-40";
const btnNeutral = `${btn} border-zinc-200 bg-white text-zinc-800 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800`;
const btnPrimary = `${btn} border-zinc-900 bg-zinc-900 text-white hover:bg-zinc-800 dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200`;
const btnSuccess = `${btn} border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-900/70 dark:bg-emerald-950/60 dark:text-emerald-300`;
const btnError = `${btn} border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 dark:border-rose-900/70 dark:bg-rose-950/60 dark:text-rose-300`;
const card =
  "rounded-xl border border-zinc-200/90 bg-white p-4 dark:border-zinc-800/90 dark:bg-zinc-900/90";
const subCard =
  "rounded-lg border border-zinc-200/80 bg-zinc-50/70 p-3 dark:border-zinc-800 dark:bg-zinc-950/60";
const metricBox =
  "rounded-lg border border-zinc-200/80 bg-zinc-50 px-3 py-2.5 dark:border-zinc-800 dark:bg-zinc-950/70";
const errText = "text-xs font-medium text-rose-600 dark:text-rose-300";
const okText = "text-xs font-medium text-emerald-600 dark:text-emerald-300";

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

function SubmissionPsbtPanel({
  data,
  inputs,
  packets,
  loading,
  error,
}) {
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
  const hasInputs = inputList.length > 0;
  const hasOutputs = outputList.length > 0;
  const fee =
    hasInputs && hasOutputs
      ? inputTotal - outputTotal
      : null;

  return (
    <div className={`mt-3 space-y-3 ${subCard}`}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold">
          Persisted PSBT
        </span>
        {data && (
          <span className="text-[11px] tabular-nums text-zinc-500">
            {data.byte_length.toLocaleString()} bytes
          </span>
        )}
      </div>
      {loading ? (
        <p className="text-xs text-zinc-500">
          Loading PSBT…
        </p>
      ) : error ? (
        <p className={errText}>{error}</p>
      ) : data ? (
        <>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              ["Inputs", inputList.length],
              ["Outputs", outputList.length],
              ["Input value", `${inputTotal.toString()} sat`],
              ["Output value", `${outputTotal.toString()} sat`],
            ].map(([label, value]) => (
              <div key={label} className={metricBox}>
                <div className="text-[11px] text-zinc-500">
                  {label}
                </div>
                <div className="mt-1 break-all text-sm font-semibold tabular-nums">
                  {value}
                </div>
              </div>
            ))}
          </div>
          {fee !== null && (
            <div className={metricBox}>
              <div className="text-[11px] text-zinc-500">
                Input minus output value
              </div>
              <div className="mt-1 text-sm font-semibold tabular-nums">
                {fee.toString()} sat
              </div>
            </div>
          )}
          <div>
            <div className="mb-1 text-[11px] font-medium text-zinc-500">
              PSBT serialized bytes · hexadecimal
            </div>
            <pre className="max-h-72 overflow-auto whitespace-pre-wrap break-all rounded-lg border border-zinc-200 bg-white p-2.5 font-mono text-[11px] leading-relaxed dark:border-zinc-800 dark:bg-zinc-900">
              {data.hex}
            </pre>
          </div>
        </>
      ) : null}
    </div>
  );
}

const activationId = (event) =>
  event?.activation ?? event?.id ?? event?.sequence ?? event?.event ?? null;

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

function JsonPanel({ title, value, error }) {
  const [copied, setCopied] = useState(false);
  if (value == null && !error) return null;
  const formatted =
    typeof value === "string" ? value : JSON.stringify(value, null, 2);

  async function copy() {
    try {
      await navigator.clipboard.writeText(formatted);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className={`mt-3 ${subCard}`}>
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-200">
          {title}
        </span>
        {!error && (
          <button
            type="button"
            onClick={copy}
            className="rounded px-2 py-0.5 text-[11px] font-medium text-zinc-500 hover:bg-zinc-200/70 dark:hover:bg-zinc-800"
          >
            {copied ? "Copied" : "Copy"}
          </button>
        )}
      </div>
      {error ? (
        <p className={`whitespace-pre-wrap ${errText}`}>{error}</p>
      ) : (
        <>
          <pre className="max-h-72 overflow-auto whitespace-pre-wrap break-all rounded-lg border border-zinc-200 bg-white p-2.5 font-mono text-xs leading-relaxed text-zinc-800 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200">
            {formatted}
          </pre>
          {typeof value !== "string" && (
            <details className="mt-2">
              <summary className="cursor-pointer select-none text-[11px] font-medium text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300">
                JSON details
              </summary>
              <pre className="mt-1.5 max-h-48 overflow-auto whitespace-pre-wrap break-all rounded-lg border border-zinc-200 bg-white p-2.5 font-mono text-[11px] dark:border-zinc-800 dark:bg-zinc-900">
                {formatted}
              </pre>
            </details>
          )}
        </>
      )}
    </div>
  );
}

function SubmissionInputsPanel({ items, loading, error }) {
  if (!loading && !error && !Array.isArray(items)) return null;
  const list = Array.isArray(items) ? items : [];

  return (
    <div className={`mt-3 ${subCard}`}>
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-200">
          Persisted inputs
        </span>
        <div className="flex items-center gap-1.5">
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
          <span className="ml-1 text-[11px] tabular-nums text-zinc-500">
            {loading ? "Loading…" : `${list.length} input(s)`}
          </span>
        </div>
      </div>
      {error ? (
        <p className={`whitespace-pre-wrap ${errText}`}>{error}</p>
      ) : loading ? (
        <p className="text-xs text-zinc-500">Loading submission inputs…</p>
      ) : !list.length ? (
        <p className="text-xs text-zinc-500">
          No persisted input records found for this submission.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-zinc-200 text-[11px] text-zinc-500 dark:border-zinc-800">
                {[
                  "Index",
                  "Prevout (txid:vout)",
                  "Value (sat)",
                  "ScriptSig",
                  "Witness",
                  "Sequence",
                ].map((label) => (
                  <th
                    key={label}
                    className="px-2 py-1.5 font-medium first:pl-0 last:pr-0"
                  >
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
                    className="border-b border-zinc-100 last:border-0 dark:border-zinc-800/60"
                  >
                    <td className="py-1.5 pr-2 tabular-nums text-zinc-500">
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
                    <td className="py-1.5 pl-2 font-mono text-[11px] tabular-nums">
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
  );
}

function WirePacketsPanel({
  data,
  error,
  maxEvents,
  inputsBySubmission,
  inputsLoadingBySubmission,
  inputsErrorBySubmission,
  onLoadSubmissionInputs,
  psbtBySubmission,
  psbtLoadingBySubmission,
  psbtErrorBySubmission,
  onLoadSubmissionPsbt,
}) {
  if (!data && !error) return null;
  if (error) return <JsonPanel title="WirePackets" error={error} />;
  const entries = Array.isArray(data?.submissions) ? data.submissions : [];
  const budgetMax = parseMaxEvents(
    data?.budget ?? { max_events: maxEvents }
  );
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
    <div className={`mt-3 space-y-3 ${subCard}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-200">
          Submissions · Budget 1–{budgetMax}
        </span>
        <div className="flex flex-wrap items-center gap-1.5 text-[11px] tabular-nums text-zinc-600 dark:text-zinc-400">
          <span className="rounded-md border border-zinc-200 bg-white px-2 py-0.5 dark:border-zinc-800 dark:bg-zinc-900">
            {unitCount} units
          </span>
          <span className="rounded-md border border-zinc-200 bg-white px-2 py-0.5 dark:border-zinc-800 dark:bg-zinc-900">
            {persistedCount}/{submissionCount} persisted
          </span>
          <span className="rounded-md border border-zinc-200 bg-white px-2 py-0.5 dark:border-zinc-800 dark:bg-zinc-900">
            {packetCount} packets
          </span>
          <span className="rounded-md border border-zinc-200 bg-white px-2 py-0.5 dark:border-zinc-800 dark:bg-zinc-900">
            {bytes.toLocaleString()} B
          </span>
          <button
            type="button"
            className={btnNeutral}
            disabled={!persistedIds.length}
            onClick={() => onLoadSubmissionInputs(persistedIds)}
          >
            Packets input
          </button>
        </div>
      </div>
      <div className="rounded-lg border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900">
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
          className="mt-2 h-2 w-full overflow-hidden rounded-full bg-zinc-100 ring-1 ring-inset ring-zinc-200/80 dark:bg-zinc-950 dark:ring-zinc-800"
        >
          <div
            className="h-full rounded-full bg-blue-600 transition-[width] duration-300 dark:bg-blue-500"
            style={{ width: `${percent}%` }}
          />
        </div>
        <div className="mt-2 space-y-1 text-xs text-zinc-500">
          <p>
            Persisted:{" "}
            <span className="font-mono text-zinc-700 dark:text-zinc-300">
              {compactIds(persistedIds)}
            </span>
          </p>
          <p>
            Missing:{" "}
            <span className="font-mono text-zinc-700 dark:text-zinc-300">
              {compactIds(missingIds)}
            </span>
          </p>
        </div>
      </div>
      {!entries.length ? (
        <p className="text-xs text-zinc-500">
          No unit budget submissions returned for this response.
        </p>
      ) : (
        <div className="space-y-2.5">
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

            return (
              <div
                key={`unit-${unit}-submission-${submission}-${idx}`}
                className="rounded-lg border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900"
              >
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                        Unit {unit} ·{" "}
                        {structural ? "Structural unit (0)" : `Submission #${submission}`}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                          structural
                            ? "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
                            : persisted
                              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                              : "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
                        }`}
                      >
                        {structural ? "Structural · No file" : persisted ? "Persisted" : "Missing"}
                      </span>
                    </div>
                    {entry?.path && (
                      <div className="mt-0.5 truncate font-mono text-[11px] text-zinc-500">
                        {entry.path}
                      </div>
                    )}
                  </div>
                  <div className="flex gap-1.5 text-[11px] tabular-nums text-zinc-500">
                    <span>{Number(entry?.bytes || 0).toLocaleString()} B</span>
                    <span>·</span>
                    <span>
                      {entry?.packet_count ?? packets.length} packets
                    </span>
                  </div>
                </div>
                {structural ? (
                  <p className="text-xs text-zinc-500">
                    Unit 0 is structural; no submission file is persisted.
                  </p>
                ) : !persisted ? (
                  <p className="text-xs text-zinc-500">
                    No persisted file for submission #{submission}.
                  </p>
                ) : !packets.length ? (
                  <p className="text-xs text-zinc-500">
                    Persisted file contains no decoded packets.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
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
                              className="px-2 py-1.5 font-medium first:pl-0 last:pr-0"
                            >
                              {label}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {packets.map((packet, pIdx) => (
                          <tr
                            key={`${unit}-${submission}-${packet.txid}-${packet.vout}-${pIdx}`}
                            className="border-b border-zinc-100 last:border-0 dark:border-zinc-800/60"
                          >
                            <td className="py-1.5 pr-2 tabular-nums text-zinc-400">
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
                              className="max-w-[10rem] truncate py-1.5 pl-2 font-mono text-[11px]"
                              title={packet.commitment}
                            >
                              {packet.commitment || "—"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                {persisted && hasSubmissionId && (
                  <div className="mt-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        className={btnNeutral}
                        disabled={subPsbtLoading}
                        onClick={() =>
                          onLoadSubmissionPsbt(submission, packets)
                        }
                      >
                        {subPsbtLoading ? "Loading PSBT…" : "View PSBT"}
                      </button>
                    </div>
                    <SubmissionPsbtPanel
                      data={subPsbt}
                      inputs={subPsbt?.inputs}
                      packets={subPsbt?.packets}
                      loading={subPsbtLoading}
                      error={subPsbtError}
                    />
                    <SubmissionInputsPanel
                      items={subInputs}
                      loading={subInputsLoading}
                      error={subInputsError}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
      <details className="text-[11px] text-zinc-500">
        <summary className="cursor-pointer select-none hover:text-zinc-700 dark:hover:text-zinc-300">
          Raw aggregate response
        </summary>
        <pre className="mt-1.5 max-h-44 overflow-auto whitespace-pre-wrap break-all rounded-lg border border-zinc-200 bg-white p-2 font-mono text-[11px] dark:border-zinc-800 dark:bg-zinc-900">
          {JSON.stringify(data, null, 2)}
        </pre>
      </details>
    </div>
  );
}

function EventMetrics({ event }) {
  return (
    <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
      {[
        ["Dimension", event?.dimension],
        ["Retained Mass", event?.retained_mass],
        ["Delta", event?.delta],
      ].map(([label, value]) => (
        <div key={label} className={metricBox}>
          <div className="text-[11px] text-zinc-500">{label}</div>
          <div className="mt-0.5 break-all text-base font-semibold tabular-nums">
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
    onSigning,
    onNetworkBoard,
  } = props;
  const [logData, setLogData] = useState(null);
  const [logError, setLogError] = useState("");
  const [packetData, setPacketData] = useState(null);
  const [packetError, setPacketError] = useState("");
  const [inputsBySubmission, setInputsBySubmission] = useState({});
  const [inputsLoadingBySubmission, setInputsLoadingBySubmission] = useState({});
  const [inputsErrorBySubmission, setInputsErrorBySubmission] = useState({});

  const [psbtBySubmission, setPsbtBySubmission] = useState({});
  const [psbtLoadingBySubmission, setPsbtLoadingBySubmission] = useState({});
  const [psbtErrorBySubmission, setPsbtErrorBySubmission] = useState({});

  const [observationFlow, setObservationFlow] = useState("receive");
  
  const [transactionBySubmission, setTransactionBySubmission] = useState({});
  const [transactionLoadingBySubmission, setTransactionLoadingBySubmission] = useState({});
  const [transactionErrorBySubmission, setTransactionErrorBySubmission] = useState({});

  const [signingData, setSigningData] = useState(null);
  const [signingError, setSigningError] = useState("");
  const [boardData, setBoardData] = useState(null);
  const [boardError, setBoardError] = useState("");
  const [panelBusy, setPanelBusy] = useState("");

  const submissionCommitments = useMemo(
  () =>
    (packetData?.submissions || [])
      .filter(
        (entry) =>
          Number(entry?.unit) > 0 &&
          entry?.persisted === true &&
          Number(entry?.submission) > 0
      )
      .flatMap((entry) => {
        const submission = Number(entry.submission);

        return (Array.isArray(entry?.packets) ? entry.packets : [])
          .filter((packet) => packet?.commitment)
          .map((packet) => ({
            submission,
            commitment: packet.commitment,
            unit: Number(entry.unit),
          }));
      }),
  [packetData]
);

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
              e?.message || `Failed to load inputs for submission #${submission}.`,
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
    if (!Number.isSafeInteger(submission) || submission <= 0) {
      return;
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
          e?.message || `Failed to load PSBT for submission #${submission}.`,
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

  try {
    const transaction = await onSubmissionTransaction(submission);

    setTransactionBySubmission((prev) => ({
      ...prev,
      [submission]: transaction,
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

  const running = Boolean(minerStatus?.running);
  const maxEvents = parseMaxEvents(budget);

  return (
    <article className={card}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <h3 className="truncate text-sm font-semibold">{network}</h3>
          <p className="text-xs text-zinc-500">
            Act {activeClip?.activation?.id} ·{" "}
            <span className="font-mono">{activeClip?.substrate?.name}</span>
          </p>
        </div>
        <span
          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
            running
              ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/70 dark:bg-emerald-950/60 dark:text-emerald-300"
              : "border-zinc-200 bg-zinc-100 text-zinc-600 dark:border-zinc-800 dark:bg-zinc-800/80 dark:text-zinc-400"
          }`}
        >
          {running ? "Running" : minerStatus ? "Stopped" : "Unknown"}
        </span>
      </div>
      <div className={`mt-3 ${subCard}`}>
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold">Event budget</span>
          <span
            className={`text-[11px] ${
              budget?.configured
                ? "text-emerald-700 dark:text-emerald-300"
                : "text-zinc-500"
            }`}
          >
            {budget?.configured ? `Persisted (1–${maxEvents})` : "Default (1–1)"}
          </span>
        </div>
        <div className="mt-2.5 grid grid-cols-2 gap-2">
          {[
            ["min_events", "Min events", 0],
            ["max_events", "Max events", 1],
          ].map(([field, label, min]) => (
            <label key={field} className="text-[11px] text-zinc-500">
              {label}
              <input
                type="number"
                min={min}
                step="1"
                inputMode="numeric"
                value={budget?.[field] ?? "1"}
                onChange={(e) => onBudgetChange(network, field, e.target.value)}
                className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs tabular-nums text-zinc-900 outline-none focus:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
              />
            </label>
          ))}
        </div>
        <div className="mt-2.5 flex items-center justify-between gap-2">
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
     <div className={`mt-3 ${subCard}`}>
  <div className="flex items-center justify-between gap-2">
    <span className="text-xs font-semibold">BitMiner</span>
    {minerStatus?.pid != null && (
      <span className="font-mono text-[11px] text-zinc-500">
        PID {minerStatus.pid}
      </span>
    )}
  </div>

  <label className="mt-2.5 block text-[11px] font-medium text-zinc-500">
    Observation flow
    <select
      value={observationFlow}
      disabled={minerBusy || running}
      onChange={(e) => setObservationFlow(e.target.value)}
      className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-2 text-xs text-zinc-900 outline-none focus:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
    >
      <option value="receive">Receive</option>
      <option value="change">Change</option>
    </select>
  </label>

  <div className="mt-2.5 flex flex-wrap gap-2">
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
      onClick={onStop}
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
      className={`mt-2 ${
        /fail|error|unable|invalid/i.test(minerMessage)
          ? errText
          : okText
      }`}
    >
      {minerMessage}
    </p>
  )}

  {minerStatus?.error && !running && (
    <p className={`mt-1.5 whitespace-pre-wrap ${errText}`}>
      {minerStatus.error}
    </p>
  )}

  {minerStatus && (
    <div className="mt-2 space-y-0.5 text-[11px] text-zinc-500">
      <div>
        State: {running ? "running" : "stopped"} · Activation:{" "}
        {minerStatus.activation ?? activeClip?.activation?.id}
      </div>
      <div className="truncate font-mono" title={minerStatus.log_path}>
        Log: {minerStatus.log_path || "—"}
      </div>
    </div>
  )}
</div>
      <div className={`mt-3 ${subCard}`}>
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold">Observation & payloads</span>
          {panelBusy && (
            <span className="text-[11px] text-zinc-500">
              Loading {panelBusy}…
            </span>
          )}
        </div>
        <div className="mt-2.5 flex flex-wrap gap-1.5">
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
            disabled={!!panelBusy}
            onClick={() =>
              runPanel(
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
              )
            }
          >
            WirePackets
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
          {commitments.map((commitment) => (
            <button
              key={commitment}
              type="button"
              className={`${btnNeutral} font-mono`}
              disabled={!!panelBusy}
              onClick={() =>
                runPanel(
                  "signing",
                  () => onSigning(commitment),
                  setSigningData,
                  setSigningError,
                  "signing"
                )
              }
            >
              Sign {commitment.slice(0, 8)}
            </button>
          ))}
        </div>
        <JsonPanel title="Observation log" value={logData} error={logError} />
        <WirePacketsPanel
          data={packetData}
          error={packetError}
          maxEvents={maxEvents}
          inputsBySubmission={inputsBySubmission}
          inputsLoadingBySubmission={inputsLoadingBySubmission}
          inputsErrorBySubmission={inputsErrorBySubmission}
          onLoadSubmissionInputs={loadSubmissionInputs}
          psbtBySubmission={psbtBySubmission}
          psbtLoadingBySubmission={psbtLoadingBySubmission}
          psbtErrorBySubmission={psbtErrorBySubmission}
          onLoadSubmissionPsbt={loadSubmissionPsbt}
        />
        <JsonPanel title="Signing data" value={signingData} error={signingError} />
        <JsonPanel
          title="Network payload board"
          value={boardData}
          error={boardError}
        />
      </div>
      <EventMetrics event={activeClip?.event} />
    </article>
  );
}

export default function Home() {
  const [substrates, setSubstrates] = useState([]);
  const [events, setEvents] = useState([]);
  const [activeClip, setActiveClip] = useState(null);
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
  const [loadingNetworks, setLoadingNetworks] = useState(false);
  const [error, setError] = useState("");

  const selectedSubstrate = useMemo(
    () =>
      activeClip
        ? substrates.find((s) => s.name === activeClip.substrate.name) || null
        : null,
    [activeClip, substrates]
  );

  const activations = useMemo(
    () => events.map(activationId).filter((id) => id != null).map(String),
    [events]
  );

  const activeActivation =
    activeClip?.activation?.id != null
      ? String(activeClip.activation.id)
      : "";

  const activeNetworks = Array.isArray(activeClip?.network)
    ? activeClip.network
    : [];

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

  const loadContext = useCallback(
    async (substrate, activation) => {
      setLoadingNetworks(true);
      setBudgets({});
      setBudgetMessages({});
      setMinerStatuses({});
      setMinerMessages({});
      setActivationBoard(null);
      setActivationBoardError("");
      try {
        const [networkData, budgetData] = await Promise.all([
          req(ROUTES.networks({ name: substrate.name, activation })),
          req(ROUTES.budgets({ name: substrate.name, activation })),
        ]);
        const event = networkData?.event;
        if (
          !Array.isArray(networkData?.networks) ||
          !event ||
          event.dimension == null ||
          event.retained_mass == null ||
          event.delta == null
        ) {
          throw new Error("Invalid activation network/event response.");
        }
        const networks = networkData.networks.filter(
          (network) => typeof network === "string" && network
        );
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
        setActiveClip({
          substrate: { name: substrate.name },
          activation: { id: activation },
          network: networks,
          event,
        });
        setBudgets(mapped);
        await Promise.allSettled(
          networks.map((network) =>
            refreshStatus(substrate.name, activation, network)
          )
        );
      } catch (e) {
        setError(e.message || "Failed to load activation context.");
        setActiveClip({
          substrate: { name: substrate.name },
          activation: { id: activation },
          network: [],
          event: null,
        });
      } finally {
        setLoadingNetworks(false);
      }
    },
    [refreshStatus]
  );

  const selectSubstrate = useCallback(
    async (name) => {
      const substrate = substrates.find((item) => item.name === name);
      if (!substrate) return;
      setError("");
      setEvents([]);
      setActiveClip(null);
      setLoadingEvents(true);
      try {
        const data = await req(ROUTES.events({ name: substrate.name }));
        const list = Array.isArray(data)
          ? data
          : data?.events || data?.activations || [];
        setEvents(list);
        const latest = [...list]
          .reverse()
          .find((event) => activationId(event) != null);
        if (latest) await loadContext(substrate, activationId(latest));
      } catch (e) {
        setError(e.message || "Failed to load activations.");
      } finally {
        setLoadingEvents(false);
      }
    },
    [substrates, loadContext]
  );

  const selectActivation = useCallback(
    async (id) => {
      if (!selectedSubstrate || !id) return;
      const event = events.find(
        (item) => String(activationId(item)) === String(id)
      );
      if (!event) return;
      setError("");
      await loadContext(selectedSubstrate, activationId(event));
    },
    [selectedSubstrate, events, loadContext]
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
            name: activeClip.substrate.name,
            activation: activeClip.activation.id,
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
      const name = activeClip.substrate.name;
      const activation = activeClip.activation.id;
      const key = `${name}:${activation}:${network}`;
      setMinerBusy((prev) => ({ ...prev, [key]: true }));
      try {
        const result = await req(
  action === "start"
    ? ROUTES.minerStart({ name, activation, network })
    : ROUTES.minerStop({ name, activation, network }),
  action === "start" ? { flow } : undefined
);
        setMinerMessages((prev) => ({
          ...prev,
          [key]:
            result?.message || (action === "start" ? "Started" : "Stopped"),
        }));
        await refreshStatus(name, activation, network);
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
    async (network, kind, extra) => {
      if (!activeClip) return null;
      const args = {
        name: activeClip.substrate.name,
        activation: activeClip.activation.id,
        network,
      };
      if (kind === "log") return req(ROUTES.log(args));
      if (kind === "packets") return req(ROUTES.wirepackets(args));
      if (kind === "inputs") {
        return req(ROUTES.submissionInputs({ ...args, submission: extra }));
      }
      if (kind === "psbt") {
        return reqBytes(
          ROUTES.submissionPsbt({ ...args, submission: extra })
        );
      }
      if (kind === "signing") {
        return req(ROUTES.signing({ ...args, commitment: extra }));
      }
      if (kind === "board") return req(ROUTES.networkBoard(args));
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
            name: activeClip.substrate.name,
            activation: activeClip.activation.id,
          })
        )
      );
    } catch (e) {
      setActivationBoardError(e.message || "Failed to load payload board.");
    } finally {
      setActivationBoardBusy(false);
    }
  }, [activeClip]);

  return (
    <main className="min-h-screen bg-zinc-50 px-3 py-5 font-sans text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100 sm:px-6 sm:py-7">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-4">
        <header className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h1 className="text-xl font-semibold tracking-tight">Event Store</h1>
            <p className="text-xs text-zinc-500">
              Activations, budgets, BitMiner controls, and persisted submissions.
            </p>
          </div>
          {activeClip && (
            <div className="rounded-lg border border-zinc-200 bg-white px-3 py-1 text-xs dark:border-zinc-800 dark:bg-zinc-900">
              <span className="font-mono">{activeClip.substrate.name}</span>
              <span className="mx-1.5 text-zinc-400">/</span>
              <span className="font-medium tabular-nums">
                Act {activeClip.activation.id}
              </span>
            </div>
          )}
        </header>
        <section className={card}>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-xs font-medium text-zinc-600 dark:text-zinc-400">
              Substrate
              <select
                value={activeClip?.substrate?.name || ""}
                disabled={loadingSubstrates}
                onChange={(e) => selectSubstrate(e.target.value)}
                className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 outline-none focus:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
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
            <label className="flex flex-col gap-1 text-xs font-medium text-zinc-600 dark:text-zinc-400">
              Activation
              <select
                value={activeActivation}
                disabled={
                  loadingEvents ||
                  loadingNetworks ||
                  !selectedSubstrate ||
                  !activations.length
                }
                onChange={(e) => selectActivation(e.target.value)}
                className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 outline-none focus:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
              >
                <option value="">
                  {loadingEvents
                    ? "Loading…"
                    : !activations.length
                      ? "No activations"
                      : "Select activation"}
                </option>
                {activations.map((id) => (
                  <option key={id} value={id}>
                    Activation {id}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {(loadingSubstrates || loadingEvents || loadingNetworks) && (
            <p className="mt-2.5 text-xs text-zinc-500">
              Syncing state from API…
            </p>
          )}
          {error && <p className={`mt-2.5 ${errText}`}>{error}</p>}
        </section>
        {activeClip && (
          <section className={card}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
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
            <EventMetrics event={activeClip.event} />
            <JsonPanel
              title="Activation payload board"
              value={activationBoard}
              error={activationBoardError}
            />
          </section>
        )}
        {activeClip && !loadingNetworks && (
          <section className="space-y-3">
            <div>
              <h2 className="text-sm font-semibold">Network contexts</h2>
              <p className="text-xs text-zinc-500">
                Budgets, BitMiner controls, and persisted submissions.
              </p>
            </div>
            {activeNetworks.length ? (
              <div className="grid gap-4 md:grid-cols-2">
                {activeNetworks.map((network) => {
                  const key = `${activeClip.substrate.name}:${activeClip.activation.id}:${network}`;
                  return (
                    <NetworkCard
                      key={key}
                      network={network}
                      activeClip={activeClip}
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
                          activeClip.substrate.name,
                          activeClip.activation.id,
                          network
                        ).catch((e) =>
                          setMinerMessages((prev) => ({
                            ...prev,
                            [key]: e.message,
                          }))
                        )
                      }
                      onLog={() => fetchPanel(network, "log")}
                      onPackets={() => fetchPanel(network, "packets")}
                      onSubmissionInputs={(submission) =>
                        fetchPanel(network, "inputs", submission)
                      }
                      onSubmissionPsbt={(submission) =>
                        fetchPanel(network, "psbt", submission)
                      }
                      onSigning={(commitment) =>
                        fetchPanel(network, "signing", commitment)
                      }
                      onNetworkBoard={() => fetchPanel(network, "board")}
                    />
                  );
                })}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-zinc-300 p-4 text-xs text-zinc-500 dark:border-zinc-800">
                No networks registered for this activation.
              </div>
            )}
          </section>
        )}
      </div>
    </main>
  );
}
