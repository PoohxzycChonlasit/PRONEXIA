import type {
  ComparisonInput,
  EvaluationInput,
  EvaluationResult,
  FinancialResult,
  FeasibilityInput,
  InversePricingInput,
  SensitivityInput,
  SensitivityPointResult,
  SensitivityResult,
} from "@pronexia/contracts";
import { CURRENT_MODEL_VERSION } from "@pronexia/contracts";
import { addRatios, ceilDiv, discountPrice, floorDiv, ratio, subtractRatios } from "./integer.js";

type CaseInput = {
  unitPriceSatang: string | null;
  unitCostSatang: string | null;
  salesQuantity: number;
  availableStock: { units: number; compatible: boolean } | null;
};

type CaseOptions = {
  allowUnpricedZeroQuantity?: boolean;
  includeStockMetrics?: boolean;
};

type InverseFinancialResult = Omit<FinancialResult, "unitPriceSatang"> & { unitPriceSatang: string | null };

function evaluateCase(
  input: CaseInput & { unitPriceSatang: string },
  quantityEvidence: "ASSUMPTION" | "REPORTED_OBSERVATION",
  options?: CaseOptions,
): FinancialResult;
function evaluateCase(
  input: CaseInput & { unitPriceSatang: null },
  quantityEvidence: "ASSUMPTION" | "REPORTED_OBSERVATION",
  options: CaseOptions & { allowUnpricedZeroQuantity: true },
): InverseFinancialResult;

function evaluateCase(
  input: CaseInput,
  quantityEvidence: "ASSUMPTION" | "REPORTED_OBSERVATION",
  options: CaseOptions = {},
): FinancialResult | InverseFinancialResult {
  if (input.unitPriceSatang === null && (!options.allowUnpricedZeroQuantity || input.salesQuantity !== 0)) {
    throw new RangeError("An unpriced case requires zero quantity");
  }
  const price = input.unitPriceSatang === null ? 0n : BigInt(input.unitPriceSatang);
  const quantity = BigInt(input.salesQuantity);
  const cost = input.unitCostSatang === null ? null : BigInt(input.unitCostSatang);
  const revenue = price * quantity;
  const cogs = cost === null ? (quantity === 0n ? 0n : null) : cost * quantity;
  const grossProfit = cogs === null ? null : revenue - cogs;
  const stock = options.includeStockMetrics === false ? null : input.availableStock;
  const historicalExceedsCurrent =
    quantityEvidence === "REPORTED_OBSERVATION" && stock?.compatible === true && input.salesQuantity > stock.units;
  const remainingStock =
    stock?.compatible === true && !historicalExceedsCurrent ? stock.units - input.salesQuantity : null;
  const unavailable: FinancialResult["unavailable"] = [];

  if (cogs === null) unavailable.push({ metric: "cogs", reason: "UNIT_COST_UNKNOWN" });
  if (grossProfit === null) unavailable.push({ metric: "grossProfit", reason: "UNIT_COST_UNKNOWN" });
  if (revenue === 0n) unavailable.push({ metric: "grossMargin", reason: "ZERO_REVENUE" });
  else if (grossProfit === null) unavailable.push({ metric: "grossMargin", reason: "GROSS_PROFIT_UNKNOWN" });
  if (options.includeStockMetrics !== false) {
    if (stock === null) unavailable.push({ metric: "remainingStock", reason: "STOCK_UNKNOWN" });
    else if (!stock.compatible) unavailable.push({ metric: "remainingStock", reason: "STOCK_CONTEXT_INCOMPATIBLE" });
    else if (historicalExceedsCurrent) unavailable.push({ metric: "remainingStock", reason: "HISTORICAL_SALES_EXCEED_CURRENT_STOCK" });
  }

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

const MAX_SUPPORTED_UNIT_PRICE_SATANG = 1_000_000_000_000n;

type PriceEndpointReason =
  | "NONNEGATIVE_PRICE_FLOOR"
  | "USER_MINIMUM_PRICE"
  | "GROSS_PROFIT_TARGET"
  | "USER_MAXIMUM_PRICE"
  | "SUPPORTED_PRICE_CAP";
type EmptyPriceIntervalReason =
  | "POSITIVE_TARGET_WITH_ZERO_QUANTITY"
  | "MINIMUM_PRICE_EXCEEDS_USER_MAXIMUM"
  | "MINIMUM_PRICE_EXCEEDS_SUPPORTED_CAP"
  | "TARGET_EXCEEDS_MAXIMUM_POSSIBLE_GROSS_PROFIT";

type PriceEndpoint = { satang: string; reasons: PriceEndpointReason[] };
type BusinessPriceInterval =
  | { kind: "FINITE"; minimum: PriceEndpoint; maximum: PriceEndpoint }
  | { kind: "UNBOUNDED"; minimum: PriceEndpoint }
  | { kind: "EMPTY"; reason: EmptyPriceIntervalReason; minimum: PriceEndpoint | null; maximum: PriceEndpoint | null }
  | { kind: "UNKNOWN"; reason: "UNIT_COST_UNKNOWN_FOR_INVERSE_PRICING" }
  | { kind: "NOT_EVALUATED"; reason: "NO_TARGET_SELECTED" };
type SupportedPriceEndpoint = PriceEndpoint;
type SupportedPriceInterval =
  | { kind: "FINITE"; minimum: SupportedPriceEndpoint; maximum: SupportedPriceEndpoint }
  | { kind: "EMPTY"; reason: EmptyPriceIntervalReason; minimum: SupportedPriceEndpoint | null; maximum: SupportedPriceEndpoint | null }
  | { kind: "UNKNOWN"; reason: "UNIT_COST_UNKNOWN_FOR_INVERSE_PRICING" }
  | { kind: "NOT_EVALUATED"; reason: "NO_TARGET_SELECTED" };

type EndpointCandidate = { value: bigint; reason: PriceEndpointReason };

function maximumPriceEndpoint(candidates: EndpointCandidate[]): PriceEndpoint {
  const value = candidates.reduce((maximum, candidate) => candidate.value > maximum ? candidate.value : maximum, candidates[0]!.value);
  return {
    satang: value.toString(),
    reasons: candidates.filter((candidate) => candidate.value === value).map((candidate) => candidate.reason),
  };
}

function minimumPriceEndpoint(candidates: EndpointCandidate[]): PriceEndpoint {
  const value = candidates.reduce((minimum, candidate) => candidate.value < minimum ? candidate.value : minimum, candidates[0]!.value);
  return {
    satang: value.toString(),
    reasons: candidates.filter((candidate) => candidate.value === value).map((candidate) => candidate.reason),
  };
}

function businessLowerEndpoint(input: InversePricingInput, minimumRequiredPrice?: bigint): PriceEndpoint {
  const candidates: EndpointCandidate[] = [
    { value: 0n, reason: "NONNEGATIVE_PRICE_FLOOR" },
  ];
  if (input.minimumUnitPriceSatang !== null && input.minimumUnitPriceSatang !== undefined) {
    candidates.push({ value: BigInt(input.minimumUnitPriceSatang), reason: "USER_MINIMUM_PRICE" });
  }
  if (minimumRequiredPrice !== undefined) {
    candidates.push({ value: minimumRequiredPrice, reason: "GROSS_PROFIT_TARGET" });
  }
  return maximumPriceEndpoint(candidates);
}

function userMaximumEndpoint(value: bigint): PriceEndpoint {
  return { satang: value.toString(), reasons: ["USER_MAXIMUM_PRICE"] };
}

function supportedMaximumEndpoint(userMaximum: bigint | null): PriceEndpoint {
  const candidates: EndpointCandidate[] = [];
  if (userMaximum !== null) candidates.push({ value: userMaximum, reason: "USER_MAXIMUM_PRICE" });
  candidates.push({ value: MAX_SUPPORTED_UNIT_PRICE_SATANG, reason: "SUPPORTED_PRICE_CAP" });
  return minimumPriceEndpoint(candidates);
}

function supportedEndpoint(endpoint: PriceEndpoint): SupportedPriceEndpoint {
  return { satang: endpoint.satang, reasons: endpoint.reasons };
}

function solveInversePricing(input: InversePricingInput): EvaluationResult {
  const targetValue = input.minimumGrossProfitSatang;
  if (targetValue === null) {
    return {
      analysisType: "INVERSE_PRICING",
      status: "NOT_EVALUATED",
      completeness: "COMPLETE",
      businessFeasible: null,
      supportedFeasible: null,
      minimumRequiredUnitPriceSatang: null,
      recommendedUnitPriceSatang: null,
      businessPriceInterval: { kind: "NOT_EVALUATED", reason: "NO_TARGET_SELECTED" },
      supportedPriceInterval: { kind: "NOT_EVALUATED", reason: "NO_TARGET_SELECTED" },
      grossProfitSurplusSatang: null,
      grossProfitShortfallSatang: null,
      result: null,
      limitations: ["NO_TARGET_SELECTED"],
    };
  }

  const target = BigInt(targetValue);
  const businessMaximum = input.maximumUnitPriceSatang === null || input.maximumUnitPriceSatang === undefined
    ? null
    : BigInt(input.maximumUnitPriceSatang);
  const upperSupportedEndpoint = supportedMaximumEndpoint(businessMaximum);
  const upperSupported = BigInt(upperSupportedEndpoint.satang);

  if (input.salesQuantity === 0) {
    const businessFeasible = target <= 0n;
    const lowerBusinessEndpoint = businessLowerEndpoint(input);
    const upperBusinessEndpoint = businessMaximum === null ? null : userMaximumEndpoint(businessMaximum);
    const businessPriceInterval: BusinessPriceInterval = !businessFeasible
      ? { kind: "EMPTY", reason: "POSITIVE_TARGET_WITH_ZERO_QUANTITY", minimum: null, maximum: null }
      : upperBusinessEndpoint === null
        ? { kind: "UNBOUNDED", minimum: lowerBusinessEndpoint }
        : { kind: "FINITE", minimum: lowerBusinessEndpoint, maximum: upperBusinessEndpoint };
    const supportedFeasible = businessFeasible;
    const supportedPriceInterval: SupportedPriceInterval = !supportedFeasible
      ? { kind: "EMPTY", reason: "POSITIVE_TARGET_WITH_ZERO_QUANTITY", minimum: null, maximum: null }
      : {
          kind: "FINITE",
          minimum: supportedEndpoint(lowerBusinessEndpoint),
          maximum: upperSupportedEndpoint,
        };
    const result = evaluateCase(
      {
        unitPriceSatang: null,
        unitCostSatang: input.unitCostSatang,
        salesQuantity: 0,
        availableStock: null,
      },
      input.context.quantityEvidence,
      { allowUnpricedZeroQuantity: true, includeStockMetrics: false },
    );
    const limitations = businessFeasible
      ? []
      : ["POSITIVE_GROSS_PROFIT_TARGET_WITH_ZERO_QUANTITY"];
    const grossProfitSurplus = businessFeasible ? -target : 0n;
    const grossProfitShortfall = businessFeasible ? 0n : target;
    return {
      analysisType: "INVERSE_PRICING",
      status: businessFeasible ? "FEASIBLE" : "INFEASIBLE",
      completeness: "COMPLETE",
      businessFeasible,
      supportedFeasible,
      minimumRequiredUnitPriceSatang: null,
      recommendedUnitPriceSatang: null,
      businessPriceInterval,
      supportedPriceInterval,
      grossProfitSurplusSatang: grossProfitSurplus.toString(),
      grossProfitShortfallSatang: grossProfitShortfall.toString(),
      result,
      limitations,
    };
  }

  if (input.unitCostSatang === null) {
    const quantity = BigInt(input.salesQuantity);
    const businessImpossible = businessMaximum !== null && target > quantity * businessMaximum;
    const supportedImpossible = target > quantity * upperSupported;
    const businessPriceInterval: BusinessPriceInterval = businessImpossible
      ? {
          kind: "EMPTY",
          reason: "TARGET_EXCEEDS_MAXIMUM_POSSIBLE_GROSS_PROFIT",
          minimum: null,
          maximum: userMaximumEndpoint(businessMaximum!),
        }
      : { kind: "UNKNOWN", reason: "UNIT_COST_UNKNOWN_FOR_INVERSE_PRICING" };
    const supportedPriceInterval: SupportedPriceInterval = supportedImpossible
      ? {
          kind: "EMPTY",
          reason: "TARGET_EXCEEDS_MAXIMUM_POSSIBLE_GROSS_PROFIT",
          minimum: null,
          maximum: upperSupportedEndpoint,
        }
      : { kind: "UNKNOWN", reason: "UNIT_COST_UNKNOWN_FOR_INVERSE_PRICING" };
    return {
      analysisType: "INVERSE_PRICING",
      status: businessImpossible ? "INFEASIBLE" : "PARTIAL",
      completeness: "PARTIAL",
      businessFeasible: businessImpossible ? false : null,
      supportedFeasible: supportedImpossible ? false : null,
      minimumRequiredUnitPriceSatang: null,
      recommendedUnitPriceSatang: null,
      businessPriceInterval,
      supportedPriceInterval,
      grossProfitSurplusSatang: null,
      grossProfitShortfallSatang: null,
      result: null,
      limitations: businessImpossible || supportedImpossible
        ? ["TARGET_EXCEEDS_MAXIMUM_POSSIBLE_GROSS_PROFIT"]
        : ["UNIT_COST_UNKNOWN_FOR_INVERSE_PRICING"],
    };
  }

  const quantity = BigInt(input.salesQuantity);
  const cost = BigInt(input.unitCostSatang);
  const minimumRequiredPrice = cost + ceilDiv(target, quantity);
  const lowerBusinessEndpoint = businessLowerEndpoint(input, minimumRequiredPrice);
  const boundedMinimumPrice = BigInt(lowerBusinessEndpoint.satang);
  const upperBusinessEndpoint = businessMaximum === null ? null : userMaximumEndpoint(businessMaximum);
  const businessFeasible = businessMaximum === null || boundedMinimumPrice <= businessMaximum;
  const businessPriceInterval: BusinessPriceInterval = !businessFeasible
    ? {
        kind: "EMPTY",
        reason: "MINIMUM_PRICE_EXCEEDS_USER_MAXIMUM",
        minimum: lowerBusinessEndpoint,
        maximum: upperBusinessEndpoint,
      }
    : upperBusinessEndpoint === null
      ? { kind: "UNBOUNDED", minimum: lowerBusinessEndpoint }
      : { kind: "FINITE", minimum: lowerBusinessEndpoint, maximum: upperBusinessEndpoint };
  const supportedFeasible = businessFeasible && boundedMinimumPrice <= upperSupported;
  const supportedPriceInterval: SupportedPriceInterval = !businessFeasible
    ? {
        kind: "EMPTY",
        reason: "MINIMUM_PRICE_EXCEEDS_USER_MAXIMUM",
        minimum: null,
        maximum: upperSupportedEndpoint,
      }
    : !supportedFeasible
      ? {
          kind: "EMPTY",
          reason: "MINIMUM_PRICE_EXCEEDS_SUPPORTED_CAP",
          minimum: null,
          maximum: upperSupportedEndpoint,
        }
      : {
          kind: "FINITE",
          minimum: supportedEndpoint(lowerBusinessEndpoint),
          maximum: upperSupportedEndpoint,
        };
  const recommendedPrice = supportedFeasible ? lowerBusinessEndpoint.satang : null;
  const status = !businessFeasible ? "INFEASIBLE" : supportedFeasible ? "FEASIBLE" : "PARTIAL";
  const result = recommendedPrice === null
    ? null
    : evaluateCase(
        {
          unitPriceSatang: recommendedPrice,
          unitCostSatang: input.unitCostSatang,
          salesQuantity: input.salesQuantity,
          availableStock: null,
        },
        input.context.quantityEvidence,
        { includeStockMetrics: false },
      );

  let grossProfitSurplus: bigint | null = null;
  let grossProfitShortfall: bigint | null = null;
  if (result) {
    const grossProfit = BigInt(result.grossProfitSatang!);
    grossProfitSurplus = grossProfit > target ? grossProfit - target : 0n;
    grossProfitShortfall = 0n;
  } else {
    const relevantUpper = businessFeasible ? upperSupported : businessMaximum;
    if (relevantUpper !== null) {
      const boundaryResult = evaluateCase(
        {
          unitPriceSatang: relevantUpper.toString(),
          unitCostSatang: input.unitCostSatang,
          salesQuantity: input.salesQuantity,
          availableStock: null,
        },
        input.context.quantityEvidence,
        { includeStockMetrics: false },
      );
      const grossProfit = BigInt(boundaryResult.grossProfitSatang!);
      grossProfitSurplus = 0n;
      grossProfitShortfall = target > grossProfit ? target - grossProfit : 0n;
    }
  }

  const limitations: string[] = [];
  if (!businessFeasible) limitations.push("MINIMUM_REQUIRED_PRICE_EXCEEDS_BUSINESS_MAXIMUM");
  if (businessFeasible && !supportedFeasible) {
    if (minimumRequiredPrice > MAX_SUPPORTED_UNIT_PRICE_SATANG) {
      limitations.push("MINIMUM_REQUIRED_PRICE_OUTSIDE_SUPPORTED_DOMAIN");
    }
  }

  return {
    analysisType: "INVERSE_PRICING",
    status,
    completeness: "COMPLETE",
    businessFeasible,
    supportedFeasible,
    minimumRequiredUnitPriceSatang: minimumRequiredPrice.toString(),
    recommendedUnitPriceSatang: recommendedPrice,
    businessPriceInterval,
    supportedPriceInterval,
    grossProfitSurplusSatang: grossProfitSurplus?.toString() ?? null,
    grossProfitShortfallSatang: grossProfitShortfall?.toString() ?? null,
    result,
    limitations,
  };
}

function evaluateSensitivity(input: SensitivityInput): SensitivityResult {
  const baseline = evaluateCase(input.baseline, input.context.quantityEvidence);
  const baselineGP = BigInt(baseline.grossProfitSatang!);
  const target = input.minimumGrossProfitSatang === null ? null : BigInt(input.minimumGrossProfitSatang);
  const axis = input.sweep.axis;
  const sweepValues: Array<string | number> =
    input.sweep.axis === "SALES_QUANTITY" ? input.sweep.values : input.sweep.valuesSatang;

  let baselineIndex = -1;
  let hasUndefinedMargin = false;
  const points: SensitivityPointResult[] = sweepValues.map((axisValue, index) => {
    const pointCase =
      axis === "UNIT_PRICE"
        ? { ...input.baseline, unitPriceSatang: axisValue as string }
        : axis === "UNIT_COST"
          ? { ...input.baseline, unitCostSatang: axisValue as string }
          : { ...input.baseline, salesQuantity: axisValue as number };

    const isBaseline =
      axis === "UNIT_PRICE"
        ? axisValue === input.baseline.unitPriceSatang
        : axis === "UNIT_COST"
          ? axisValue === input.baseline.unitCostSatang
          : axisValue === input.baseline.salesQuantity;

    if (isBaseline) baselineIndex = index;

    const pointResult = evaluateCase(pointCase, input.context.quantityEvidence);
    if (pointResult.grossMargin === null) hasUndefinedMargin = true;

    const pointGP = BigInt(pointResult.grossProfitSatang!);
    const deltaGP = pointGP - baselineGP;
    const marginDelta = subtractRatios(pointResult.grossMargin, baseline.grossMargin);
    const deltaMarginPercentagePoints =
      marginDelta === null
        ? null
        : ratio(BigInt(marginDelta.numerator) * 100n, BigInt(marginDelta.denominator));

    let targetHeadroomSatang: string | null = null;
    let targetStatus: SensitivityPointResult["targetStatus"] = "NOT_SELECTED";
    if (target !== null) {
      const headroom = pointGP - target;
      targetHeadroomSatang = headroom.toString();
      targetStatus = headroom >= 0n ? "MET" : "NOT_MET";
    }

    return {
      axisValue,
      isBaseline,
      result: pointResult,
      deltaGrossProfitSatang: deltaGP.toString(),
      deltaMarginPercentagePoints,
      targetHeadroomSatang,
      targetStatus,
    };
  });

  const limitations: string[] = [
    "One-at-a-time deterministic sensitivity: non-swept assumptions remain fixed; no demand elasticity or forecasting is modeled.",
  ];
  if (input.baseline.availableStock === null) {
    limitations.push("Available stock is unknown; stock availability is not verified.");
  } else if (!input.baseline.availableStock.compatible) {
    limitations.push("Available stock context is incompatible; remaining stock is unavailable.");
  }
  if (hasUndefinedMargin) {
    limitations.push("Gross margin and margin delta are undefined where revenue is zero.");
  }

  return {
    analysisType: "SENSITIVITY",
    axis,
    baselineIndex,
    minimumGrossProfitSatang: input.minimumGrossProfitSatang,
    baseline,
    points,
    limitations,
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
    case "INVERSE_PRICING":
      return solveInversePricing(input);
    case "SENSITIVITY":
      return evaluateSensitivity(input);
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
