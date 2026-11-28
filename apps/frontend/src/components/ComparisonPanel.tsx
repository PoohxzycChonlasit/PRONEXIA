"use client";

import { useRef, useState } from "react";
import type { EvaluationEnvelope } from "@pronexia/contracts";
import { formatRatioPercent, formatSatangToThb, parseThbToSatangString } from "../lib/format";

export function ComparisonPanel() {
  const [basePrice, setBasePrice] = useState("2000");
  const [baseCost, setBaseCost] = useState("1300");
  const [baseQty, setBaseQty] = useState("100");
  const [baseStock, setBaseStock] = useState("150");

  const [pricingType, setPricingType] = useState<"DIRECT" | "DISCOUNT_BPS">("DIRECT");
  const [scenPrice, setScenPrice] = useState("1800");
  const [discountPct, setDiscountPct] = useState("10");
  const [scenCost, setScenCost] = useState("1300");
  const [scenQty, setScenQty] = useState("120");
  const [scenStock, setScenStock] = useState("150");

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [envelope, setEnvelope] = useState<EvaluationEnvelope | null>(null);
  const latestRequestIdRef = useRef<string | null>(null);

  function invalidatePending() {
    latestRequestIdRef.current = null;
  }

  function loadSsdComparisonDemo() {
    invalidatePending();
    setErrorMessage(null);
    setBasePrice("2000");
    setBaseCost("1300");
    setBaseQty("100");
    setBaseStock("150");
    setPricingType("DIRECT");
    setScenPrice("1800");
    setScenCost("1300");
    setScenQty("120");
    setScenStock("150");
  }

  async function handleCompare(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage(null);

    const bPrice = parseThbToSatangString(basePrice);
    const bCost = baseCost.trim() === "" ? null : parseThbToSatangString(baseCost);
    const sCost = scenCost.trim() === "" ? null : parseThbToSatangString(scenCost);
    if (!bPrice || BigInt(bPrice) <= 0n) {
      setErrorMessage("Baseline unit price must be a positive THB amount.");
      return;
    }
    if (baseCost.trim() !== "" && (!bCost || BigInt(bCost) <= 0n)) {
      setErrorMessage("Baseline unit cost must be a positive THB amount or blank.");
      return;
    }
    if (scenCost.trim() !== "" && (!sCost || BigInt(sCost) <= 0n)) {
      setErrorMessage("Scenario unit cost must be a positive THB amount or blank.");
      return;
    }
    if (!/^\d+$/.test(baseQty.trim()) || !/^\d+$/.test(scenQty.trim())) {
      setErrorMessage("Sales quantities must be non-negative whole numbers.");
      return;
    }

    let pricingPayload: { type: "DIRECT"; unitPriceSatang: string } | { type: "DISCOUNT_BPS"; basisPoints: number };
    if (pricingType === "DIRECT") {
      const sp = parseThbToSatangString(scenPrice);
      if (!sp || BigInt(sp) <= 0n) {
        setErrorMessage("Scenario unit price must be a positive THB amount.");
        return;
      }
      pricingPayload = { type: "DIRECT", unitPriceSatang: sp };
    } else {
      const pct = Number(discountPct.trim());
      if (!Number.isFinite(pct) || pct < 0 || pct > 100) {
        setErrorMessage("Discount percentage must be between 0 and 100.");
        return;
      }
      pricingPayload = { type: "DISCOUNT_BPS", basisPoints: Math.round(pct * 100) };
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
            analysisType: "COMPARISON",
            context: {
              currency: "THB",
              taxBasis: "EX_VAT",
              horizonDays: 30,
              productLabel: "Scenario Comparison",
              source: "MANUAL",
              quantityEvidence: "ASSUMPTION",
            },
            baseline: {
              unitPriceSatang: bPrice,
              unitCostSatang: bCost,
              salesQuantity: Number(baseQty.trim()),
              availableStock: baseStock.trim() ? { units: Number(baseStock.trim()), compatible: true } : null,
            },
            scenario: {
              pricing: pricingPayload,
              unitCostSatang: sCost,
              salesQuantity: Number(scenQty.trim()),
              availableStock: scenStock.trim() ? { units: Number(scenStock.trim()), compatible: true } : null,
            },
          },
        }),
      });
      const data = await res.json();
      if (latestRequestIdRef.current !== requestId) return;
      if (!res.ok) {
        setErrorMessage(data?.error?.message || "Comparison failed.");
        return;
      }
      setEnvelope(data as EvaluationEnvelope);
    } catch {
      if (latestRequestIdRef.current === requestId) setErrorMessage("Unable to reach the evaluation gateway.");
    } finally {
      if (latestRequestIdRef.current === requestId) setLoading(false);
    }
  }

  const comp = envelope?.resultSnapshot.analysisType === "COMPARISON" ? envelope.resultSnapshot : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={loadSsdComparisonDemo}
          className="rounded border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
        >
          Load SSD Comparison Demo
        </button>
      </div>

      <form onSubmit={handleCompare} className="grid gap-6 md:grid-cols-2">
        <div className="space-y-3 rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-medium text-slate-900">Baseline</h2>
          <label className="block text-sm">
            <span className="text-slate-700">Unit Price (THB)</span>
            <input type="text" value={basePrice} onChange={(e) => { setBasePrice(e.target.value); invalidatePending(); }} className="mt-1 w-full rounded border border-slate-300 px-3 py-1.5" />
          </label>
          <label className="block text-sm">
            <span className="text-slate-700">Unit Cost (THB, blank = unknown)</span>
            <input type="text" value={baseCost} onChange={(e) => { setBaseCost(e.target.value); invalidatePending(); }} className="mt-1 w-full rounded border border-slate-300 px-3 py-1.5" />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-sm">
              <span className="text-slate-700">Sales Qty</span>
              <input type="text" value={baseQty} onChange={(e) => { setBaseQty(e.target.value); invalidatePending(); }} className="mt-1 w-full rounded border border-slate-300 px-3 py-1.5" />
            </label>
            <label className="block text-sm">
              <span className="text-slate-700">Stock</span>
              <input type="text" value={baseStock} onChange={(e) => { setBaseStock(e.target.value); invalidatePending(); }} className="mt-1 w-full rounded border border-slate-300 px-3 py-1.5" />
            </label>
          </div>
        </div>

        <div className="space-y-3 rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-medium text-slate-900">Scenario</h2>
          <div className="flex gap-4 text-sm">
            <label className="flex items-center gap-1.5">
              <input type="radio" checked={pricingType === "DIRECT"} onChange={() => { setPricingType("DIRECT"); invalidatePending(); }} />
              Direct Price
            </label>
            <label className="flex items-center gap-1.5">
              <input type="radio" checked={pricingType === "DISCOUNT_BPS"} onChange={() => { setPricingType("DISCOUNT_BPS"); invalidatePending(); }} />
              Discount %
            </label>
          </div>
          {pricingType === "DIRECT" ? (
            <label className="block text-sm">
              <span className="text-slate-700">Scenario Unit Price (THB)</span>
              <input type="text" value={scenPrice} onChange={(e) => { setScenPrice(e.target.value); invalidatePending(); }} className="mt-1 w-full rounded border border-slate-300 px-3 py-1.5" />
            </label>
          ) : (
            <label className="block text-sm">
              <span className="text-slate-700">Discount (%)</span>
              <input type="text" value={discountPct} onChange={(e) => { setDiscountPct(e.target.value); invalidatePending(); }} className="mt-1 w-full rounded border border-slate-300 px-3 py-1.5" />
            </label>
          )}
          <label className="block text-sm">
            <span className="text-slate-700">Scenario Unit Cost (THB, blank = unknown)</span>
            <input type="text" value={scenCost} onChange={(e) => { setScenCost(e.target.value); invalidatePending(); }} className="mt-1 w-full rounded border border-slate-300 px-3 py-1.5" />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-sm">
              <span className="text-slate-700">Sales Qty</span>
              <input type="text" value={scenQty} onChange={(e) => { setScenQty(e.target.value); invalidatePending(); }} className="mt-1 w-full rounded border border-slate-300 px-3 py-1.5" />
            </label>
            <label className="block text-sm">
              <span className="text-slate-700">Stock</span>
              <input type="text" value={scenStock} onChange={(e) => { setScenStock(e.target.value); invalidatePending(); }} className="mt-1 w-full rounded border border-slate-300 px-3 py-1.5" />
            </label>
          </div>
        </div>

        <div className="md:col-span-2">
          {errorMessage && (
            <div role="alert" className="mb-3 rounded border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {errorMessage}
            </div>
          )}
          <button type="submit" disabled={loading} className="w-full rounded bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50">
            {loading ? "Comparing..." : "Compare Scenarios"}
          </button>
        </div>
      </form>

      {comp && (
        <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="mb-3 text-lg font-medium text-slate-900">Comparison Results</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-slate-600">
                  <th className="py-2">Metric</th>
                  <th className="py-2">Baseline</th>
                  <th className="py-2">Scenario</th>
                  <th className="py-2">Delta</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="py-2 text-slate-600">Revenue</td>
                  <td className="py-2 font-medium">{formatSatangToThb(comp.baseline.revenueSatang)}</td>
                  <td className="py-2 font-medium">{formatSatangToThb(comp.scenario.revenueSatang)}</td>
                  <td className="py-2">{formatSatangToThb(comp.delta.revenueSatang)}</td>
                </tr>
                <tr>
                  <td className="py-2 text-slate-600">Gross Profit</td>
                  <td className="py-2 font-medium" data-testid="comp-base-profit">
                    {comp.baseline.grossProfitSatang !== null ? formatSatangToThb(comp.baseline.grossProfitSatang) : "Unknown"}
                  </td>
                  <td className="py-2 font-medium" data-testid="comp-scen-profit">
                    {comp.scenario.grossProfitSatang !== null ? formatSatangToThb(comp.scenario.grossProfitSatang) : "Unknown"}
                  </td>
                  <td className="py-2" data-testid="comp-delta-profit">
                    {comp.delta.grossProfitSatang !== null ? formatSatangToThb(comp.delta.grossProfitSatang) : "Unknown"}
                    {comp.delta.grossProfitRelative ? ` (${comp.delta.grossProfitRelative.numerator}/${comp.delta.grossProfitRelative.denominator})` : ""}
                  </td>
                </tr>
                <tr>
                  <td className="py-2 text-slate-600">Gross Margin</td>
                  <td className="py-2 font-medium">
                    {comp.baseline.grossMargin ? formatRatioPercent(comp.baseline.grossMargin) : "Undefined"}
                  </td>
                  <td className="py-2 font-medium" data-testid="comp-scen-margin">
                    {comp.scenario.grossMargin ? formatRatioPercent(comp.scenario.grossMargin) : "Undefined"}
                  </td>
                  <td className="py-2">
                    {comp.delta.grossMarginPercentagePoints
                      ? `${comp.delta.grossMarginPercentagePoints.numerator}/${comp.delta.grossMarginPercentagePoints.denominator} pp`
                      : "N/A"}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
