import type {
  ComparisonInput,
  EvaluationInput,
  EvaluationResult,
  FinancialResult,
  FeasibilityInput,
} from "@pronexia/contracts";
import { CURRENT_MODEL_VERSION } from "@pronexia/contracts";
import { addRatios, ceilDiv, discountPrice, floorDiv, ratio, subtractRatios } from "./integer.js";

type CaseInput = {
  unitPriceSatang: string;
  unitCostSatang: string | null;
  salesQuantity: number;
  availableStock: { units: number; compatible: boolean } | null;
};

function evaluateCase(
  input: CaseInput,
  quantityEvidence: "ASSUMPTION" | "REPORTED_OBSERVATION",
): FinancialResult {
  const price = BigInt(input.unitPriceSatang);
  const quantity = BigInt(input.salesQuantity);
  const cost = input.unitCostSatang === null ? null : BigInt(input.unitCostSatang);
  const revenue = price * quantity;
  const cogs = cost === null ? (quantity === 0n ? 0n : null) : cost * quantity;
  const grossProfit = cogs === null ? null : revenue - cogs;
  const stock = input.availableStock;
  const historicalExceedsCurrent =
    quantityEvidence === "REPORTED_OBSERVATION" && stock?.compatible === true && input.salesQuantity > stock.units;
  const remainingStock =
    stock?.compatible === true && !historicalExceedsCurrent ? stock.units - input.salesQuantity : null;
  const unavailable: FinancialResult["unavailable"] = [];

  if (cogs === null) unavailable.push({ metric: "cogs", reason: "UNIT_COST_UNKNOWN" });
  if (grossProfit === null) unavailable.push({ metric: "grossProfit", reason: "UNIT_COST_UNKNOWN" });
  if (revenue === 0n) unavailable.push({ metric: "grossMargin", reason: "ZERO_REVENUE" });
  else if (grossProfit === null) unavailable.push({ metric: "grossMargin", reason: "GROSS_PROFIT_UNKNOWN" });
  if (stock === null) unavailable.push({ metric: "remainingStock", reason: "STOCK_UNKNOWN" });
  else if (!stock.compatible) unavailable.push({ metric: "remainingStock", reason: "STOCK_CONTEXT_INCOMPATIBLE" });
  else if (historicalExceedsCurrent) unavailable.push({ metric: "remainingStock", reason: "HISTORICAL_SALES_EXCEED_CURRENT_STOCK" });

  return {
    unitPriceSatang: input.unitPriceSatang,
    unitCostSatang: input.unitCostSatang,
    salesQuantity: input.salesQuantity,
    revenueSatang: revenue.toString(),
    cogsSatang: cogs?.toString() ?? null,
    grossProfitSatang: grossProfit?.toString() ?? null,
    grossMargin: revenue === 0n || grossProfit === null ? null : ratio(grossProfit, revenue),
    remainingStock,
    completeness: cogs === null ? "PARTIAL" : "COMPLETE",
    unavailable,
  };
}

function compare(input: ComparisonInput): EvaluationResult {
  const baseline = evaluateCase(input.baseline, input.context.quantityEvidence);
  const scenarioPrice =
    input.scenario.pricing.type === "DIRECT"
      ? BigInt(input.scenario.pricing.unitPriceSatang)
      : discountPrice(BigInt(input.baseline.unitPriceSatang), input.scenario.pricing.basisPoints);
  const scenario = evaluateCase(
    {
      unitPriceSatang: scenarioPrice.toString(),
      unitCostSatang: input.scenario.unitCostSatang,
      salesQuantity: input.scenario.salesQuantity,
      availableStock: input.scenario.availableStock,
    },
    input.context.quantityEvidence,
  );

  const baselineRevenue = BigInt(baseline.revenueSatang);
  const scenarioRevenue = BigInt(scenario.revenueSatang);
  const baselineCogs = baseline.cogsSatang === null ? null : BigInt(baseline.cogsSatang);
  const scenarioCogs = scenario.cogsSatang === null ? null : BigInt(scenario.cogsSatang);
  const baselineGrossProfit = baseline.grossProfitSatang === null ? null : BigInt(baseline.grossProfitSatang);
  const scenarioGrossProfit = scenario.grossProfitSatang === null ? null : BigInt(scenario.grossProfitSatang);
  const deltaRevenue = scenarioRevenue - baselineRevenue;
  const deltaGrossProfit =
    baselineGrossProfit === null || scenarioGrossProfit === null
      ? null
      : scenarioGrossProfit - baselineGrossProfit;
  const marginDelta = subtractRatios(scenario.grossMargin, baseline.grossMargin);
  const marginDeltaPercentagePoints = marginDelta === null
    ? null
    : ratio(BigInt(marginDelta.numerator) * 100n, BigInt(marginDelta.denominator));

  return {
    analysisType: "COMPARISON",
    resolvedScenarioPriceSatang: scenarioPrice.toString(),
    baseline,
    scenario,
    delta: {
      revenueSatang: deltaRevenue.toString(),
      revenueRelative: baselineRevenue > 0n ? ratio(deltaRevenue, baselineRevenue) : null,
      cogsSatang:
        baselineCogs === null || scenarioCogs === null ? null : (scenarioCogs - baselineCogs).toString(),
      cogsRelative:
        baselineCogs === null || baselineCogs <= 0n || scenarioCogs === null
          ? null
          : ratio(scenarioCogs - baselineCogs, baselineCogs),
      grossProfitSatang: deltaGrossProfit?.toString() ?? null,
      grossProfitRelative:
        baselineGrossProfit === null || baselineGrossProfit <= 0n || deltaGrossProfit === null
          ? null
          : ratio(deltaGrossProfit, baselineGrossProfit),
      grossMarginPercentagePoints: marginDeltaPercentagePoints,
      remainingStock:
        baseline.remainingStock === null || scenario.remainingStock === null
          ? null
          : scenario.remainingStock - baseline.remainingStock,
    },
  };
}

function solveFeasibility(input: FeasibilityInput): EvaluationResult {
  const hasRevenueTarget = input.minimumRevenueSatang !== null;
  const hasProfitTarget = input.minimumGrossProfitSatang !== null;
  if (!hasRevenueTarget && !hasProfitTarget) {
    return {
      analysisType: "FEASIBILITY",
      status: "NOT_EVALUATED",
      completeness: "COMPLETE",
      bounds: { kind: "UNKNOWN", minimum: null, maximum: null },
      knownConstraints: [],
      limitations: ["NO_TARGET_SELECTED"],
      maxGrossProfitSatang: null,
      shortfallGrossProfitSatang: null,
    };
  }

  const price = BigInt(input.unitPriceSatang);
  let minimum = 0n;
  const stockConstraint = input.stockConstraint ?? (input.availableStock === null ? "UNKNOWN" : "APPLICABLE");
  const stockIsUnknown = stockConstraint === "UNKNOWN";
  const stockIsApplicable = stockConstraint === "APPLICABLE";
  let maximum = stockIsApplicable && input.availableStock !== null ? BigInt(input.availableStock) : null;
  const knownConstraints: string[] = [];
  const limitations: string[] = [];
  let unknownConstraint = false;
  let contradiction: string | null = null;

  if (hasRevenueTarget) {
    const target = BigInt(input.minimumRevenueSatang!);
    if (price === 0n && target > 0n) contradiction = "REVENUE_TARGET_WITH_ZERO_PRICE";
    else if (price > 0n) minimum = minimum > ceilDiv(target, price) ? minimum : ceilDiv(target, price);
    knownConstraints.push("MINIMUM_REVENUE");
  }

  if (hasProfitTarget) {
    const target = BigInt(input.minimumGrossProfitSatang!);
    if (input.unitCostSatang === null) {
      if (maximum !== 0n) {
        unknownConstraint = true;
        limitations.push("UNIT_COST_UNKNOWN_FOR_GROSS_PROFIT_TARGET");
      }
      if (target > 0n && maximum !== 0n) {
        if (price === 0n) contradiction = "GROSS_PROFIT_TARGET_WITH_ZERO_PRICE";
        else minimum = minimum > ceilDiv(target, price) ? minimum : ceilDiv(target, price);
      }
      knownConstraints.push("MAXIMUM_GROSS_PROFIT_BOUNDED_BY_ZERO_COST");
    } else {
      const unitProfit = price - BigInt(input.unitCostSatang);
      if (unitProfit > 0n) {
        const required = ceilDiv(target, unitProfit);
        minimum = minimum > required ? minimum : required;
      } else if (unitProfit < 0n) {
        const allowable = floorDiv(target, unitProfit);
        maximum = maximum === null || allowable < maximum ? allowable : maximum;
      } else if (target > 0n) {
        contradiction = "GROSS_PROFIT_TARGET_WITH_ZERO_UNIT_PROFIT";
      }
      knownConstraints.push("MINIMUM_GROSS_PROFIT");
    }
  }

  if (stockIsUnknown) {
    limitations.push("STOCK_UNKNOWN_BOUNDS_APPLY_ONLY_TO_KNOWN_CONSTRAINTS");
  }
  if (stockIsApplicable) {
    knownConstraints.push("AVAILABLE_STOCK");
  }

  if (maximum !== null && maximum < 0n) contradiction ??= "NO_NON_NEGATIVE_QUANTITY_SATISFIES_TARGETS";
  if (maximum !== null && minimum > maximum) contradiction ??= "MINIMUM_QUANTITY_EXCEEDS_MAXIMUM";

  const maxGrossProfit = stockIsApplicable && input.availableStock !== null && input.unitCostSatang !== null
    ? (() => {
        const unitProfit = price - BigInt(input.unitCostSatang);
        const stockProfit = unitProfit * BigInt(input.availableStock);
        return stockProfit > 0n ? stockProfit : 0n;
      })()
    : stockIsApplicable && input.availableStock === 0
      ? 0n
      : null;
  const shortfall = maxGrossProfit !== null && hasProfitTarget
    ? (BigInt(input.minimumGrossProfitSatang!) - maxGrossProfit > 0n
        ? BigInt(input.minimumGrossProfitSatang!) - maxGrossProfit
        : 0n)
    : null;

  if (maxGrossProfit !== null && hasProfitTarget && BigInt(input.minimumGrossProfitSatang!) > maxGrossProfit) {
    contradiction ??= "MAXIMUM_GROSS_PROFIT_BELOW_TARGET";
  }

  if (contradiction) {
    return {
      analysisType: "FEASIBILITY",
      status: "INFEASIBLE",
      completeness: unknownConstraint || stockIsUnknown ? "PARTIAL" : "COMPLETE",
      bounds: { kind: "EMPTY", reason: contradiction },
      knownConstraints,
      limitations,
      maxGrossProfitSatang: maxGrossProfit?.toString() ?? null,
      shortfallGrossProfitSatang: shortfall?.toString() ?? null,
    };
  }

  const partial = unknownConstraint || stockIsUnknown;
  const bounds = partial
    ? {
        kind: "UNKNOWN" as const,
        minimum: minimum.toString(),
        maximum: maximum?.toString() ?? null,
      }
    : maximum === null
      ? { kind: "UNBOUNDED" as const, minimum: minimum.toString() }
      : { kind: "FINITE" as const, minimum: minimum.toString(), maximum: maximum.toString() };

  return {
    analysisType: "FEASIBILITY",
    status: partial ? "PARTIAL" : "FEASIBLE",
    completeness: partial ? "PARTIAL" : "COMPLETE",
    bounds,
    knownConstraints,
    limitations,
    maxGrossProfitSatang: maxGrossProfit?.toString() ?? null,
    shortfallGrossProfitSatang: shortfall?.toString() ?? null,
  };
}

export { CURRENT_MODEL_VERSION };

export function evaluate(input: EvaluationInput): EvaluationResult {
  switch (input.analysisType) {
    case "ANALYSIS":
      return {
        analysisType: "ANALYSIS",
        result: evaluateCase(input, input.context.quantityEvidence),
      };
    case "COMPARISON":
      return compare(input);
    case "FEASIBILITY":
      return solveFeasibility(input);
  }
}

export function canonicalize(value: unknown): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(canonicalize).join(",")}]`;
  const entries = Object.entries(value as Record<string, unknown>).sort(([a], [b]) => a.localeCompare(b));
  return `{${entries.map(([key, item]) => `${JSON.stringify(key)}:${canonicalize(item)}`).join(",")}}`;
}

export function exactDeltaRatio(numerator: string, denominator: string): { numerator: string; denominator: string } | null {
  return ratio(BigInt(numerator), BigInt(denominator));
}

export { addRatios, subtractRatios };
