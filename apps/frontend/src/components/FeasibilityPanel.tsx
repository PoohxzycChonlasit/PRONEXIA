"use client";

import { useRef, useState } from "react";
import type { EvaluationEnvelope } from "@pronexia/contracts";
import { parseSignedThbToSatangString, parseThbToSatangString } from "../lib/format";

export function FeasibilityPanel() {
  const [unitPrice, setUnitPrice] = useState("1800");
  const [unitCost, setUnitCost] = useState("1300");
  const [costUnknown, setCostUnknown] = useState(false);
  const [stock, setStock] = useState("150");
  const [minRevenue, setMinRevenue] = useState("");
  const [minProfit, setMinProfit] = useState("70000");

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [envelope, setEnvelope] = useState<EvaluationEnvelope | null>(null);
  const latestRequestIdRef = useRef<string | null>(null);

  function invalidatePending() {
    latestRequestIdRef.current = null;
  }

  function loadFeasibilityDemo() {
    invalidatePending();
    setErrorMessage(null);
    setUnitPrice("1800");
    setUnitCost("1300");
    setCostUnknown(false);
    setStock("150");
    setMinRevenue("");
    setMinProfit("70000");
  }

  async function handleSolve(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage(null);

    const priceSatang = parseThbToSatangString(unitPrice);
    if (!priceSatang || BigInt(priceSatang) <= 0n) {
      setErrorMessage("Unit price must be a positive THB amount.");
      return;
    }

    let costSatang: string | null = null;
    if (!costUnknown) {
      costSatang = parseThbToSatangString(unitCost);
      if (!costSatang || BigInt(costSatang) <= 0n) {
        setErrorMessage("Unit cost must be a positive THB amount or marked unknown.");
        return;
      }
    }

    let stockVal: number | null = null;
    if (stock.trim() !== "") {
      if (!/^\d+$/.test(stock.trim())) {
        setErrorMessage("Available stock must be a non-negative whole number or blank.");
        return;
      }
      stockVal = Number(stock.trim());
    }

    let minRevSatang: string | null = null;
    if (minRevenue.trim() !== "") {
      minRevSatang = parseThbToSatangString(minRevenue);
      if (!minRevSatang) {
        setErrorMessage("Minimum revenue target must be a non-negative THB amount.");
        return;
      }
    }

    let minProfSatang: string | null = null;
    if (minProfit.trim() !== "") {
      minProfSatang = parseSignedThbToSatangString(minProfit);
      if (!minProfSatang) {
        setErrorMessage("Minimum gross profit target must be a valid THB amount (signed allowed).");
        return;
      }
    }

    const requestId = crypto.randomUUID();
    latestRequestIdRef.current = requestId;
    setLoading(true);

    try {
      const res = await fetch("/api/v1/decisions/evaluate", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          requestId,
          input: {
            analysisType: "FEASIBILITY",
            context: {
              currency: "THB",
              taxBasis: "EX_VAT",
              horizonDays: 30,
              productLabel: "Target Feasibility",
              source: "MANUAL",
              quantityEvidence: "ASSUMPTION",
            },
            unitPriceSatang: priceSatang,
            unitCostSatang: costSatang,
            availableStock: stockVal,
            minimumRevenueSatang: minRevSatang,
            minimumGrossProfitSatang: minProfSatang,
          },
        }),
      });
      const data = await res.json();
      if (latestRequestIdRef.current !== requestId) return;
      if (!res.ok) {
        setErrorMessage(data?.error?.message || "Feasibility evaluation failed.");
        return;
      }
      setEnvelope(data as EvaluationEnvelope);
    } catch {
      if (latestRequestIdRef.current === requestId) setErrorMessage("Unable to reach the evaluation gateway.");
    } finally {
      if (latestRequestIdRef.current === requestId) setLoading(false);
    }
  }

  const feas = envelope?.resultSnapshot.analysisType === "FEASIBILITY" ? envelope.resultSnapshot : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={loadFeasibilityDemo}
          className="rounded border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
        >
          Load Feasibility Demo (1,800 THB / Target 70,000 THB)
        </button>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <form onSubmit={handleSolve} className="space-y-4 rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-medium text-slate-900">Feasibility Constraints &amp; Targets</h2>
          <label className="block text-sm">
            <span className="text-slate-700">Unit Price (THB)</span>
            <input type="text" value={unitPrice} onChange={(e) => { setUnitPrice(e.target.value); invalidatePending(); }} className="mt-1 w-full rounded border border-slate-300 px-3 py-1.5" />
          </label>
          <div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-700">Unit Cost (THB)</span>
              <label className="flex items-center gap-1.5 text-xs text-slate-600">
                <input type="checkbox" checked={costUnknown} onChange={(e) => { setCostUnknown(e.target.checked); invalidatePending(); }} />
                Unknown
              </label>
            </div>
            <input type="text" disabled={costUnknown} value={costUnknown ? "" : unitCost} onChange={(e) => { setUnitCost(e.target.value); invalidatePending(); }} className="mt-1 w-full rounded border border-slate-300 px-3 py-1.5 disabled:bg-slate-100" />
          </div>
          <label className="block text-sm">
            <span className="text-slate-700">Available Stock (units, blank = unknown)</span>
            <input type="text" value={stock} onChange={(e) => { setStock(e.target.value); invalidatePending(); }} className="mt-1 w-full rounded border border-slate-300 px-3 py-1.5" />
          </label>
          <label className="block text-sm">
            <span className="text-slate-700">Minimum Revenue Target (THB, optional)</span>
            <input type="text" value={minRevenue} onChange={(e) => { setMinRevenue(e.target.value); invalidatePending(); }} placeholder="Optional" className="mt-1 w-full rounded border border-slate-300 px-3 py-1.5" />
          </label>
          <label className="block text-sm">
            <span className="text-slate-700">Minimum Gross Profit Target (THB, optional)</span>
            <input type="text" value={minProfit} onChange={(e) => { setMinProfit(e.target.value); invalidatePending(); }} placeholder="Optional" className="mt-1 w-full rounded border border-slate-300 px-3 py-1.5" />
          </label>

          {errorMessage && (
            <div role="alert" className="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {errorMessage}
            </div>
          )}
          <button type="submit" disabled={loading} className="w-full rounded bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50">
            {loading ? "Solving..." : "Solve Feasibility"}
          </button>
        </form>

        <section className="space-y-4 rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-medium text-slate-900">Feasible Quantity Interval</h2>
          {!feas ? (
            <p className="text-sm text-slate-500">Enter constraints and click Solve Feasibility.</p>
          ) : (
            <div className="space-y-3 text-sm">
              <div className="flex justify-between border-b border-slate-100 pb-2">
                <span className="text-slate-600">Status</span>
                <span className="font-semibold text-slate-900" data-testid="feas-status">{feas.status}</span>
              </div>
              <div className="flex justify-between border-b border-slate-100 pb-2">
                <span className="text-slate-600">Quantity Bounds</span>
                <span className="font-semibold text-slate-900" data-testid="feas-bounds">
                  {feas.bounds.kind === "FINITE" && `[${feas.bounds.minimum}, ${feas.bounds.maximum}]`}
                  {feas.bounds.kind === "UNBOUNDED" && `[${feas.bounds.minimum}, ∞)`}
                  {feas.bounds.kind === "EMPTY" && `Empty (${feas.bounds.reason})`}
                  {feas.bounds.kind === "UNKNOWN" && `Unknown (min: ${feas.bounds.minimum ?? "?"}, max: ${feas.bounds.maximum ?? "?"})`}
                </span>
              </div>
              <div className="rounded bg-slate-50 p-3 text-xs text-slate-600">
                <p className="font-medium text-slate-700">Constraints &amp; Limitations</p>
                <ul className="mt-1 list-disc space-y-1 pl-4">
                  <li>Mathematical feasibility only — not a demand forecast.</li>
                  {feas.limitations.map((lim, i) => (
                    <li key={i}>{lim}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
