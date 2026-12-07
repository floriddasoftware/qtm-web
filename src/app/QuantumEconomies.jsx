 "use client";

import { useMemo } from "react";

const panel =
  "min-w-0 overflow-hidden rounded-xl border border-zinc-200/80 bg-white/90 dark:border-zinc-800/80 dark:bg-zinc-900/80";

const muted = "text-zinc-500 dark:text-zinc-400";
const valueClass =
  "break-all text-right font-mono text-[12px] font-medium tabular-nums text-zinc-800 dark:text-zinc-100";

function asEntries(value) {
  if (!value) return [];
  if (Array.isArray(value)) return value.map((item, index) => [String(index), item]);
  if (typeof value === "object") return Object.entries(value);
  return [];
}

function numeric(value) {
  if (value == null || value === "") return null;

  try {
    const parsed = BigInt(String(value));
    return parsed >= 0n ? parsed : null;
  } catch {
    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
  }
}

function formatValue(value) {
  if (value == null || value === "") return "—";

  if (typeof value === "number" && !Number.isFinite(value)) {
    return "—";
  }

  if (typeof value === "object") {
    return "—";
  }

  const raw = String(value);

  if (/^\d+$/.test(raw)) {
    try {
      return BigInt(raw).toLocaleString();
    } catch {
      return raw;
    }
  }

  return raw;
}

function formatRatio(numerator, denominator) {
  const a = numeric(numerator);
  const b = numeric(denominator);

  if (a == null || b == null || b === 0n) return "—";

  const percentage = Number((a * 1000000n) / b) / 10000;

  return `${percentage.toFixed(2)}%`;
}

function shortHash(value, start = 10, end = 6) {
  if (typeof value !== "string" || !value) return "—";
  if (value.length <= start + end + 3) return value;
  return `${value.slice(0, start)}…${value.slice(-end)}`;
}

function getSlotEvent(slotMap, activeClip) {
  const activation = String(activeClip?.activation ?? "");
  if (!activation) return null;

  const events = asEntries(slotMap?.events);

  const matching = events
    .map(([id, event]) => ({
      id,
      event,
    }))
    .filter(({ event }) => {
      return String(event?.activation ?? "") === activation;
    });

  if (!matching.length) return null;

  // Prefer the event matching the active event commitment.
  const commitment = activeClip?.event?.commitment;

  if (commitment) {
    const exact = matching.find(
      ({ id, event }) =>
        id === commitment || event?.commitment === commitment
    );

    if (exact) return exact.event;
  }

  return matching[matching.length - 1].event;
}

function getSurface(slotMap, coordinate) {
  if (!coordinate) return null;

  const surfaces = asEntries(slotMap?.surfaces);

  const match = surfaces.find(([id, surface]) => {
    return (
      id === coordinate ||
      surface?.coordinate === coordinate
    );
  });

  return match?.[1] ?? null;
}

function MetricRow({ label, value, detail, accent }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] items-center gap-3 border-b border-zinc-100 px-3 py-2 last:border-b-0 dark:border-zinc-800/70">
      <div className="min-w-0">
        <div className="text-[11px] font-medium text-zinc-600 dark:text-zinc-300">
          {label}
        </div>
        {detail && (
          <div className={`mt-0.5 text-[10px] ${muted}`}>
            {detail}
          </div>
        )}
      </div>

      <div
        className={`${valueClass} ${
          accent === "green"
            ? "text-emerald-600 dark:text-emerald-400"
            : accent === "blue"
              ? "text-blue-600 dark:text-blue-400"
              : ""
        }`}
      >
        {value ?? "—"}
      </div>
    </div>
  );
}

function SectionTitle({ children, trailing }) {
  return (
    <div className="flex min-w-0 items-center justify-between gap-2 px-3 py-2">
      <h3 className="text-xs font-semibold text-zinc-800 dark:text-zinc-100">
        {children}
      </h3>
      {trailing && (
        <span className={`truncate text-[10px] ${muted}`}>
          {trailing}
        </span>
      )}
    </div>
  );
}

export default function QuantumEconomies({
  activeClip,
  activeEvent,
  slotMap,
  className = "",
}) {
  const model = useMemo(() => {
    if (!activeClip) return null;

    const slotEvent = getSlotEvent(slotMap, activeClip);

    // The persisted active event is authoritative for EventMap values.
    // The graph slot map supplies its graph-specific projection.
    const event = {
      ...(slotEvent ?? {}),
      ...(activeClip.event ?? {}),
      ...(activeEvent ?? {}),
    };

    const coordinate =
      event.coordinate ??
      event.coordinate_hex ??
      null;

    const surface = getSurface(slotMap, coordinate);

    const activationNetwork =
      slotMap?.activation_network?.[String(activeClip.activation)] ??
      slotMap?.activation_network?.[activeClip.activation] ??
      null;

    const network =
      event.network ??
      activationNetwork ??
      null;

    const totalNetwork = surface?.total_network ?? null;

    const depth = event.depth ?? activeClip.depth ?? null;

    const runtime =
      event.runtime ??
      event.timestamp ??
      event.created_at ??
      null;

    const span =
      event.span ??
      event.duration ??
      event.duration_ms ??
      null;

    const weight =
      event.weight ??
      event.volume ??
      event.retained_mass ??
      null;

    const structuralValue =
      event.structural_value ??
      event.structuralValue ??
      null;

    const retainedMass =
      event.retained_mass ??
      event.retainedMass ??
      null;

    const dimension =
      event.dimension ??
      event.coordinate_dimension ??
      null;

    const depthCount =
      depth?.object_count ??
      depth?.objects_count ??
      depth?.count ??
      null;

    const depthPath =
      typeof depth === "string"
        ? depth
        : depth?.path ?? null;

    const suppliedAllocation =
      event.allocation_ratio ??
      event.economy_ratio ??
      event.allocation?.ratio ??
      null;

    return {
      event,
      slotEvent,
      surface,
      coordinate,
      network,
      totalNetwork,
      activationNetwork,
      runtime,
      span,
      weight,
      structuralValue,
      retainedMass,
      dimension,
      depthCount,
      depthPath,
      suppliedAllocation,
      slotMapEventCount: asEntries(slotMap?.events).length,
      slotMapSurfaceCount: asEntries(slotMap?.surfaces).length,
    };
  }, [activeClip, activeEvent, slotMap]);

  if (!activeClip) return null;

  if (!model) return null;

  const event = model.event;

  const surfaceShare = formatRatio(
    model.network,
    model.totalNetwork
  );

  const allocation =
    model.suppliedAllocation != null
      ? formatValue(model.suppliedAllocation)
      : surfaceShare;

  const hasGraphEvent = Boolean(model.slotEvent);

  return (
    <section
      className={`${panel} ${className}`}
      aria-label="Quantum Economies active clip dimensions"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200/80 px-3 py-2.5 dark:border-zinc-800/80">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Quantum Economies
          </h2>
          <p className={`mt-0.5 truncate text-[10px] ${muted}`}>
            Active clip dimensions · EventMap projection
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <span className="rounded-md border border-zinc-200 px-2 py-1 text-[10px] font-medium text-zinc-600 dark:border-zinc-700 dark:text-zinc-300">
            Act {formatValue(activeClip.activation)}
          </span>

          <span
            className={`h-1.5 w-1.5 rounded-full ${
              hasGraphEvent ? "bg-emerald-500" : "bg-zinc-400"
            }`}
            title={
              hasGraphEvent
                ? "Slot-map event matched"
                : "No matching slot-map event"
            }
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-px bg-zinc-200/70 dark:bg-zinc-800/80 sm:grid-cols-4">
        <div className="min-w-0 bg-white px-3 py-2.5 dark:bg-zinc-900">
          <div className={`text-[10px] ${muted}`}>Dimension</div>
          <div className="mt-1 truncate text-base font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
            {formatValue(model.dimension)}
          </div>
        </div>

        <div className="min-w-0 bg-white px-3 py-2.5 dark:bg-zinc-900">
          <div className={`text-[10px] ${muted}`}>Retained mass</div>
          <div className="mt-1 truncate text-base font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
            {formatValue(model.retainedMass)}
          </div>
        </div>

        <div className="min-w-0 bg-white px-3 py-2.5 dark:bg-zinc-900">
          <div className={`text-[10px] ${muted}`}>Network</div>
          <div className="mt-1 truncate text-base font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
            {formatValue(model.network)}
          </div>
        </div>

        <div className="min-w-0 bg-white px-3 py-2.5 dark:bg-zinc-900">
          <div className={`text-[10px] ${muted}`}>Delta</div>
          <div className="mt-1 truncate text-base font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
            {formatValue(event.delta)}
          </div>
        </div>
      </div>

      <div className="grid gap-2 p-2 sm:grid-cols-2">
        <div className={panel}>
          <SectionTitle trailing="Post-transition state">
            State dimensions
          </SectionTitle>

          <MetricRow
            label="Substrate"
            value={activeClip.substrate || "—"}
          />

          <MetricRow
            label="Activation"
            value={formatValue(activeClip.activation)}
          />

          <MetricRow
            label="Dimension"
            value={formatValue(model.dimension)}
            detail="Post-transition coordinate dimension"
          />

          <MetricRow
            label="Structural value"
            value={formatValue(model.structuralValue)}
          />

          <MetricRow
            label="Retained mass (E)"
            value={formatValue(model.retainedMass)}
            detail="Retained state mass"
          />

          <MetricRow
            label="Depth objects"
            value={formatValue(model.depthCount)}
            detail={model.depthPath || "Not supplied by active event"}
          />

          <MetricRow
            label="Weight / volume"
            value={formatValue(model.weight)}
            detail={
              model.weight != null && model.weight === model.retainedMass
                ? "Using retained mass"
                : "Runtime-provided value"
            }
          />
        </div>

        <div className={panel}>
          <SectionTitle trailing="Graph slot map">
            Economy allocation
          </SectionTitle>

          <MetricRow
            label="Event network"
            value={formatValue(model.network)}
          />

          <MetricRow
            label="Surface total network"
            value={formatValue(model.totalNetwork)}
          />

          <MetricRow
            label="Surface network share"
            value={surfaceShare}
            detail="Event network ÷ matching surface total"
            accent="green"
          />

          <MetricRow
            label="Allocation ratio"
            value={allocation}
            detail={
              model.suppliedAllocation != null
                ? "Supplied by event runtime"
                : "Derived from slot-map surface totals"
            }
            accent="green"
          />

          <MetricRow
            label="Sigma"
            value={formatValue(event.sigma)}
          />

          <MetricRow
            label="Scale"
            value={formatValue(
              typeof event.scale === "object"
                ? JSON.stringify(event.scale)
                : event.scale
            )}
          />

          <MetricRow
            label="Span / duration"
            value={formatValue(model.span)}
          />

          <MetricRow
            label="Runtime"
            value={formatValue(model.runtime)}
          />
        </div>
      </div>

      <div className="border-t border-zinc-200/80 px-3 py-2 dark:border-zinc-800/80">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <div className="min-w-0">
            <div className={`text-[10px] ${muted}`}>
              Event commitment
            </div>
            <div className="mt-0.5 break-all font-mono text-[10px] text-zinc-700 dark:text-zinc-300">
              {shortHash(event.commitment)}
            </div>
          </div>

          <div className="min-w-0">
            <div className={`text-[10px] ${muted}`}>
              Surface coordinate
            </div>
            <div className="mt-0.5 break-all font-mono text-[10px] text-zinc-700 dark:text-zinc-300">
              {shortHash(model.coordinate)}
            </div>
          </div>
        </div>

        <div className={`mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[10px] ${muted}`}>
          <span>Graph events: {model.slotMapEventCount}</span>
          <span>Graph surfaces: {model.slotMapSurfaceCount}</span>
          <span>{hasGraphEvent ? "Slot-map matched" : "EventMap only"}</span>
        </div>
      </div>
    </section>
  );
}
