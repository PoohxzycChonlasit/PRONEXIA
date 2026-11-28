"use client";

import { useRef, useState } from "react";
import type { EvaluationEnvelope } from "@pronexia/contracts";
import { formatRatioPercent, formatSatangToThb, parseThbToSatangString } from "../lib/format";
import { ComparisonPanel } from "./ComparisonPanel";
import { FeasibilityPanel } from "./FeasibilityPanel";

type FormSource = "MANUAL" | "DEMO";
type StudioMode = "ANALYSIS" | "COMPARISON" | "FEASIBILITY";

export function DecisionStudio() {
  const [mode, setMode] = useState<StudioMode>("ANALYSIS");
  const [productLabel, setProductLabel] = useState("");
  const [unitPriceThb, setUnitPriceThb] = useState("");
  const [unitCostThb, setUnitCostThb] = useState("");
  const [costUnknown, setCostUnknown] = useState(false);
  const [salesQuantity, setSalesQuantity] = useState("");
  const [availableStock, setAvailableStock] = useState("");
  const [horizonDays, setHorizonDays] = useState("30");
  const [quantityEvidence, setQuantityEvidence] = useState<"ASSUMPTION" | "REPORTED_OBSERVATION">("ASSUMPTION");
  const [source, setSource] = useState<FormSource>("MANUAL");

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [envelope, setEnvelope] = useState<EvaluationEnvelope | null>(null);

  const latestRequestIdRef = useRef<string | null>(null);

  function loadDemo(preset: "ssd" | "discounted") {
    setSource("DEMO");
    setErrorMessage(null);
    setCostUnknown(false);
    setQuantityEvidence("ASSUMPTION");
    setHorizonDays("30");
    if (preset === "ssd") {
      setProductLabel("SSD 1TB NVMe (Synthetic Demo)");
      setUnitPriceThb("2000");
      setUnitCostThb("1300");
      setSalesQuantity("100");
      setAvailableStock("120");
    } else {
      setProductLabel("SSD 1TB NVMe — Discounted (Synthetic Demo)");
      setUnitPriceThb("1800");
      setUnitCostThb("1300");
      setSalesQuantity("120");
      setAvailableStock("120");
    }
  }

  async function handleEvaluate(event: React.FormEvent) {
    event.preventDefault();
    setErrorMessage(null);

    const unitPriceSatang = parseThbToSatangString(unitPriceThb);
    if (!unitPriceSatang || BigInt(unitPriceSatang) <= 0n) {
      setErrorMessage("Unit selling price must be a positive THB amount with at most 2 decimal places.");
      return;
    }

    let unitCostSatang: string | null = null;
    if (!costUnknown) {
      unitCostSatang = parseThbToSatangString(unitCostThb);
      if (!unitCostSatang || BigInt(unitCostSatang) <= 0n) {
        setErrorMessage("Unit cost must be a positive THB amount (up to 2 decimals), or mark it as unknown.");
        return;
      }
    }

    if (!/^\d+$/.test(salesQuantity.trim())) {
      setErrorMessage("Assumed sales quantity must be a non-negative whole number.");
      return;
    }
    const qty = Number(salesQuantity.trim());

    let stockObj: { units: number; compatible: boolean } | null = null;
    if (availableStock.trim() !== "") {
      if (!/^\d+$/.test(availableStock.trim())) {
        setErrorMessage("Stock on hand must be a non-negative whole number or left blank.");
        return;
      }
      stockObj = { units: Number(availableStock.trim()), compatible: true };
    }

    if (!/^\d+$/.test(horizonDays.trim())) {
      setErrorMessage("Horizon days must be a whole number between 1 and 366.");
      return;
    }
    const horizon = Number(horizonDays.trim());

    const requestId = crypto.randomUUID();
    latestRequestIdRef.current = requestId;
    setLoading(true);

    try {
      const response = await fetch("/api/v1/decisions/evaluate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          requestId,
          input: {
            analysisType: "ANALYSIS",
            context: {
              currency: "THB",
              taxBasis: "EX_VAT",
              horizonDays: horizon,
              productLabel: productLabel.trim() || null,
              source,
              quantityEvidence,
            },
            unitPriceSatang,
            unitCostSatang,
            salesQuantity: qty,
            availableStock: stockObj,
          },
        }),
      });

      const data = await response.json();
      if (latestRequestIdRef.current !== requestId) {
        return;
      }

      if (!response.ok) {
        const msg = data?.error?.message || "Evaluation failed.";
        const detail = data?.error?.details?.[0]?.reason;
        setErrorMessage(detail ? `${msg}: ${detail}` : msg);
        return;
      }

      setEnvelope(data as EvaluationEnvelope);
    } catch {
      if (latestRequestIdRef.current === requestId) {
        setErrorMessage("Unable to reach the evaluation gateway.");
      }
    } finally {
      if (latestRequestIdRef.current === requestId) {
        setLoading(false);
      }
    }
  }

  const analysisResult =
    envelope && envelope.resultSnapshot.analysisType === "ANALYSIS" ? envelope.resultSnapshot.result : null;

  return (
    <main className="mx-auto max-w-4xl px-4 py-8">
      <header className="mb-6 border-b border-slate-200 pb-4">
        <h1 className="text-2xl font-semibold text-slate-900">PRONEXIA Decision Studio</h1>
        <p className="mt-1 text-sm text-slate-600">
          Deterministic financial evaluation (THB, ex-VAT). Assumed quantities are simulation inputs, not demand forecasts.
        </p>
        <nav className="mt-4 flex flex-wrap gap-2" aria-label="Simulation modes">
          {(
            [
              ["ANALYSIS", "Financial Analysis"],
              ["COMPARISON", "Scenario Comparison"],
              ["FEASIBILITY", "Target Feasibility"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setMode(key)}
              className={`rounded px-3 py-1.5 text-sm font-medium ${
                mode === key ? "bg-slate-900 text-white" : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
              }`}
            >
              {label}
            </button>
          ))}
        </nav>
      </header>

      {mode === "COMPARISON" ? (
        <ComparisonPanel />
      ) : mode === "FEASIBILITY" ? (
        <FeasibilityPanel />
      ) : (
        <>

      <div className="mb-6 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => loadDemo("ssd")}
          className="rounded border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
        >
          Load Synthetic Demo (SSD Reference)
        </button>
        <button
          type="button"
          onClick={() => loadDemo("discounted")}
          className="rounded border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
        >
          Load Synthetic Demo (Discounted)
        </button>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <form onSubmit={handleEvaluate} className="space-y-4 rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-medium text-slate-900">Inputs</h2>

          <div>
            <label htmlFor="productLabel" className="block text-sm font-medium text-slate-700">
              Product Label (optional)
            </label>
            <input
              id="productLabel"
              type="text"
              value={productLabel}
              onChange={(e) => {
                setProductLabel(e.target.value);
                setSource("MANUAL");
              }}
              placeholder="e.g. SSD 1TB NVMe"
              className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="unitPriceThb" className="block text-sm font-medium text-slate-700">
              Unit Selling Price (THB)
            </label>
            <input
              id="unitPriceThb"
              type="text"
              inputMode="decimal"
              value={unitPriceThb}
              onChange={(e) => {
                setUnitPriceThb(e.target.value);
                setSource("MANUAL");
              }}
              placeholder="2000"
              className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="unitCostThb" className="block text-sm font-medium text-slate-700">
                Unit Cost (THB)
              </label>
              <label className="flex items-center gap-1.5 text-xs text-slate-600">
                <input
                  type="checkbox"
                  checked={costUnknown}
                  onChange={(e) => setCostUnknown(e.target.checked)}
                />
                Unit cost unknown
              </label>
            </div>
            <input
              id="unitCostThb"
              type="text"
              inputMode="decimal"
              disabled={costUnknown}
              value={costUnknown ? "" : unitCostThb}
              onChange={(e) => {
                setUnitCostThb(e.target.value);
                setSource("MANUAL");
              }}
              placeholder={costUnknown ? "Unknown" : "1300"}
              className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100"
            />
          </div>

          <div>
            <label htmlFor="salesQuantity" className="block text-sm font-medium text-slate-700">
              Assumed Sales Quantity (units)
            </label>
            <input
              id="salesQuantity"
              type="text"
              inputMode="numeric"
              value={salesQuantity}
              onChange={(e) => {
                setSalesQuantity(e.target.value);
                setSource("MANUAL");
              }}
              placeholder="100"
              className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="availableStock" className="block text-sm font-medium text-slate-700">
                Stock on Hand (optional)
              </label>
              <input
                id="availableStock"
                type="text"
                inputMode="numeric"
                value={availableStock}
                onChange={(e) => setAvailableStock(e.target.value)}
                placeholder="120"
                className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="horizonDays" className="block text-sm font-medium text-slate-700">
                Horizon (days)
              </label>
              <input
                id="horizonDays"
                type="text"
                inputMode="numeric"
                value={horizonDays}
                onChange={(e) => setHorizonDays(e.target.value)}
                className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="quantityEvidence" className="block text-sm font-medium text-slate-700">
              Quantity Basis
            </label>
            <select
              id="quantityEvidence"
              value={quantityEvidence}
              onChange={(e) => setQuantityEvidence(e.target.value as "ASSUMPTION" | "REPORTED_OBSERVATION")}
              className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="ASSUMPTION">Assumed quantity (simulation)</option>
              <option value="REPORTED_OBSERVATION">Reported historical observation</option>
            </select>
          </div>

          {errorMessage && (
            <div role="alert" className="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {errorMessage}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
          >
            {loading ? "Evaluating..." : "Evaluate"}
          </button>
        </form>

        <section className="space-y-4 rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-medium text-slate-900">Financial Results</h2>

          {!analysisResult ? (
            <p className="text-sm text-slate-500">Enter inputs or load a synthetic demo, then click Evaluate.</p>
          ) : (
            <div className="space-y-3 text-sm">
              <div className="flex justify-between border-b border-slate-100 pb-2">
                <span className="text-slate-600">Revenue</span>
                <span className="font-semibold text-slate-900" data-testid="result-revenue">
                  {formatSatangToThb(analysisResult.revenueSatang)}
                </span>
              </div>
              <div className="flex justify-between border-b border-slate-100 pb-2">
                <span className="text-slate-600">Cost of Goods Sold (COGS)</span>
                <span className="font-semibold text-slate-900" data-testid="result-cogs">
                  {analysisResult.cogsSatang !== null ? formatSatangToThb(analysisResult.cogsSatang) : "Unknown"}
                </span>
              </div>
              <div className="flex justify-between border-b border-slate-100 pb-2">
                <span className="text-slate-600">Gross Profit</span>
                <span className="font-semibold text-slate-900" data-testid="result-gross-profit">
                  {analysisResult.grossProfitSatang !== null
                    ? formatSatangToThb(analysisResult.grossProfitSatang)
                    : "Unknown"}
                </span>
              </div>
              <div className="flex justify-between border-b border-slate-100 pb-2">
                <span className="text-slate-600">Gross Margin</span>
                <span className="font-semibold text-slate-900" data-testid="result-gross-margin">
                  {analysisResult.grossMargin !== null
                    ? formatRatioPercent(analysisResult.grossMargin)
                    : "Undefined"}
                </span>
              </div>
              <div className="flex justify-between border-b border-slate-100 pb-2">
                <span className="text-slate-600">Remaining Stock</span>
                <span className="font-medium text-slate-900">
                  {analysisResult.remainingStock !== null ? `${analysisResult.remainingStock} units` : "Not specified"}
                </span>
              </div>

              <div className="rounded bg-slate-50 p-3 text-xs text-slate-600">
                <p className="font-medium text-slate-700">Assumptions &amp; Limitations</p>
                <ul className="mt-1 list-disc space-y-1 pl-4">
                  <li>Gross profit is not net profit (operating expenses and taxes are excluded).</li>
                  <li>Completeness: {analysisResult.completeness}.</li>
                  {analysisResult.unavailable.map((item) => (
                    <li key={item.metric}>
                      {item.metric}: {item.reason}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </section>
      </div>
        </>
      )}
    </main>
  );
}
