/**
 * Fixed synthetic Home scenarios. Financial values below are snapshots from
 * the existing backend engine; the browser only projects those exact outputs
 * into display values and chart coordinates. The feature test compares every
 * snapshot field with the backend engine so engine changes cannot go stale
 * silently.
 */

export const LIVING_FIXED_PARAMS = {
  unitCostThb: 1300,
  unitCostSatang: "130000",
  availableStock: 150,
  targetProfitThb: 70000,
  targetProfitSatang: "7000000",
  baselineProfitThb: 70000,
  baselineProfitSatang: "7000000",
} as const;

export const LIVING_MOTION_PRESETS = {
  scenarioDurationMs: 5000,
  dataTransitionMs: 800,
  holdDurationMs: 4200,
  fullCycleMs: 50000,
  motionEase: [0.42, 0, 0.58, 1] as const,
  echartsEase: "cubicInOut" as const,
} as const;

type ExactRatio = { readonly numerator: string; readonly denominator: string };
type FeasibilityBounds =
  | { readonly kind: "FINITE"; readonly minimum: string; readonly maximum: string }
  | { readonly kind: "EMPTY"; readonly reason: string };

interface LivingScenarioSnapshot {
  readonly id: string;
  readonly titleTh: string;
  readonly titleEn: string;
  readonly unitPriceSatang: string;
  readonly salesQuantity: number;
  readonly engine: {
    readonly analysis: {
      readonly revenueSatang: string;
      readonly cogsSatang: string;
      readonly grossProfitSatang: string;
      readonly grossMargin: ExactRatio | null;
    };
    readonly feasibility: {
      readonly status: "FEASIBLE" | "INFEASIBLE";
      readonly bounds: FeasibilityBounds;
    };
    readonly inversePricing: {
      readonly status: "FEASIBLE" | "INFEASIBLE";
      readonly minimumRequiredUnitPriceSatang: string | null;
    };
    readonly comparisonDeltaGrossProfitSatang: string;
    readonly sensitivityDeltaGrossProfitSatang: string;
  };
}

/** Exact outputs captured from evaluate() in apps/backend/src/engine/simulation.ts. */
export const HOME_LIVING_ENGINE_SNAPSHOTS = [
  {
    id: "baseline",
    titleTh: "กรณีฐาน",
    titleEn: "Baseline",
    unitPriceSatang: "200000",
    salesQuantity: 100,
    engine: {
      analysis: { revenueSatang: "20000000", cogsSatang: "13000000", grossProfitSatang: "7000000", grossMargin: { numerator: "7", denominator: "20" } },
      feasibility: { status: "FEASIBLE", bounds: { kind: "FINITE", minimum: "100", maximum: "150" } },
      inversePricing: { status: "FEASIBLE", minimumRequiredUnitPriceSatang: "200000" },
      comparisonDeltaGrossProfitSatang: "0",
      sensitivityDeltaGrossProfitSatang: "1000000",
    },
  },
  {
    id: "promotion",
    titleTh: "โปรโมชัน",
    titleEn: "Promotion",
    unitPriceSatang: "180000",
    salesQuantity: 120,
    engine: {
      analysis: { revenueSatang: "21600000", cogsSatang: "15600000", grossProfitSatang: "6000000", grossMargin: { numerator: "5", denominator: "18" } },
      feasibility: { status: "FEASIBLE", bounds: { kind: "FINITE", minimum: "140", maximum: "150" } },
      inversePricing: { status: "FEASIBLE", minimumRequiredUnitPriceSatang: "188334" },
      comparisonDeltaGrossProfitSatang: "-1000000",
      sensitivityDeltaGrossProfitSatang: "1200000",
    },
  },
  {
    id: "higher-price",
    titleTh: "เพิ่มราคา",
    titleEn: "Higher price",
    unitPriceSatang: "220000",
    salesQuantity: 80,
    engine: {
      analysis: { revenueSatang: "17600000", cogsSatang: "10400000", grossProfitSatang: "7200000", grossMargin: { numerator: "9", denominator: "22" } },
      feasibility: { status: "FEASIBLE", bounds: { kind: "FINITE", minimum: "78", maximum: "150" } },
      inversePricing: { status: "FEASIBLE", minimumRequiredUnitPriceSatang: "217500" },
      comparisonDeltaGrossProfitSatang: "200000",
      sensitivityDeltaGrossProfitSatang: "800000",
    },
  },
  {
    id: "discount-sellout",
    titleTh: "ลดราคาขายหมด",
    titleEn: "Discount sellout",
    unitPriceSatang: "170000",
    salesQuantity: 150,
    engine: {
      analysis: { revenueSatang: "25500000", cogsSatang: "19500000", grossProfitSatang: "6000000", grossMargin: { numerator: "4", denominator: "17" } },
      feasibility: { status: "INFEASIBLE", bounds: { kind: "EMPTY", reason: "MINIMUM_QUANTITY_EXCEEDS_MAXIMUM" } },
      inversePricing: { status: "FEASIBLE", minimumRequiredUnitPriceSatang: "176667" },
      comparisonDeltaGrossProfitSatang: "-1000000",
      sensitivityDeltaGrossProfitSatang: "1500000",
    },
  },
  {
    id: "premium-price",
    titleTh: "ราคาพรีเมียม",
    titleEn: "Premium price",
    unitPriceSatang: "250000",
    salesQuantity: 60,
    engine: {
      analysis: { revenueSatang: "15000000", cogsSatang: "7800000", grossProfitSatang: "7200000", grossMargin: { numerator: "12", denominator: "25" } },
      feasibility: { status: "FEASIBLE", bounds: { kind: "FINITE", minimum: "59", maximum: "150" } },
      inversePricing: { status: "FEASIBLE", minimumRequiredUnitPriceSatang: "246667" },
      comparisonDeltaGrossProfitSatang: "200000",
      sensitivityDeltaGrossProfitSatang: "600000",
    },
  },
  {
    id: "unit-breakeven",
    titleTh: "เท่าทุนต่อชิ้น",
    titleEn: "Unit break-even",
    unitPriceSatang: "130000",
    salesQuantity: 100,
    engine: {
      analysis: { revenueSatang: "13000000", cogsSatang: "13000000", grossProfitSatang: "0", grossMargin: { numerator: "0", denominator: "1" } },
      feasibility: { status: "INFEASIBLE", bounds: { kind: "EMPTY", reason: "GROSS_PROFIT_TARGET_WITH_ZERO_UNIT_PROFIT" } },
      inversePricing: { status: "FEASIBLE", minimumRequiredUnitPriceSatang: "200000" },
      comparisonDeltaGrossProfitSatang: "-7000000",
      sensitivityDeltaGrossProfitSatang: "1000000",
    },
  },
  {
    id: "negative-profit",
    titleTh: "ขาดทุนต่อชิ้น",
    titleEn: "Negative profit",
    unitPriceSatang: "120000",
    salesQuantity: 100,
    engine: {
      analysis: { revenueSatang: "12000000", cogsSatang: "13000000", grossProfitSatang: "-1000000", grossMargin: { numerator: "-1", denominator: "12" } },
      feasibility: { status: "INFEASIBLE", bounds: { kind: "EMPTY", reason: "NO_NON_NEGATIVE_QUANTITY_SATISFIES_TARGETS" } },
      inversePricing: { status: "FEASIBLE", minimumRequiredUnitPriceSatang: "200000" },
      comparisonDeltaGrossProfitSatang: "-8000000",
      sensitivityDeltaGrossProfitSatang: "1000000",
    },
  },
  {
    id: "low-volume",
    titleTh: "ยอดขายต่ำ",
    titleEn: "Low sales volume",
    unitPriceSatang: "200000",
    salesQuantity: 50,
    engine: {
      analysis: { revenueSatang: "10000000", cogsSatang: "6500000", grossProfitSatang: "3500000", grossMargin: { numerator: "7", denominator: "20" } },
      feasibility: { status: "FEASIBLE", bounds: { kind: "FINITE", minimum: "100", maximum: "150" } },
      inversePricing: { status: "FEASIBLE", minimumRequiredUnitPriceSatang: "270000" },
      comparisonDeltaGrossProfitSatang: "-3500000",
      sensitivityDeltaGrossProfitSatang: "500000",
    },
  },
  {
    id: "full-stock",
    titleTh: "ขายเต็มสต็อก",
    titleEn: "Full stock sold",
    unitPriceSatang: "200000",
    salesQuantity: 150,
    engine: {
      analysis: { revenueSatang: "30000000", cogsSatang: "19500000", grossProfitSatang: "10500000", grossMargin: { numerator: "7", denominator: "20" } },
      feasibility: { status: "FEASIBLE", bounds: { kind: "FINITE", minimum: "100", maximum: "150" } },
      inversePricing: { status: "FEASIBLE", minimumRequiredUnitPriceSatang: "176667" },
      comparisonDeltaGrossProfitSatang: "3500000",
      sensitivityDeltaGrossProfitSatang: "1500000",
    },
  },
  {
    id: "zero-sales",
    titleTh: "ไม่มียอดขาย",
    titleEn: "Zero sales",
    unitPriceSatang: "200000",
    salesQuantity: 0,
    engine: {
      analysis: { revenueSatang: "0", cogsSatang: "0", grossProfitSatang: "0", grossMargin: null },
      feasibility: { status: "FEASIBLE", bounds: { kind: "FINITE", minimum: "100", maximum: "150" } },
      inversePricing: { status: "INFEASIBLE", minimumRequiredUnitPriceSatang: null },
      comparisonDeltaGrossProfitSatang: "-7000000",
      sensitivityDeltaGrossProfitSatang: "0",
    },
  },
] as const satisfies readonly LivingScenarioSnapshot[];

export type SemanticStatus = "POSITIVE" | "NEGATIVE" | "ZERO" | "UNKNOWN" | "INFEASIBLE";

export interface LivingScenario {
  id: string;
  index: number;
  indexLabel: string;
  titleTh: string;
  titleEn: string;
  unitPriceThb: number;
  salesQuantity: number;
  revenueThb: number;
  cogsThb: number;
  grossProfitThb: number;
  grossProfitStatus: "POSITIVE" | "NEGATIVE" | "ZERO";
  grossMarginPct: number | null;
  grossMarginLabel: string;
  grossMarginStatus: "POSITIVE" | "NEGATIVE" | "ZERO" | "UNKNOWN";
  profitDeltaVsBaselineThb: number;
  profitDeltaStatus: "POSITIVE" | "NEGATIVE" | "ZERO";
  feasibility:
    | { status: "FEASIBLE"; minQuantity: number; maxQuantity: number; label: string }
    | { status: "INFEASIBLE"; reasonTh: string; label: string };
  requiredPrice:
    | { status: "FEASIBLE"; minPriceSatang: string; minPriceThb: number; label: string }
    | { status: "INFEASIBLE"; reasonTh: string; label: string };
  sensitivityPer100Thb: number;
  sensitivityLabel: string;
}

const FEASIBILITY_REASON_TH: Readonly<Record<string, string>> = {
  MINIMUM_QUANTITY_EXCEEDS_MAXIMUM: "ปริมาณขั้นต่ำเกินสต็อก",
  GROSS_PROFIT_TARGET_WITH_ZERO_UNIT_PROFIT: "กำไรต่อชิ้นเป็น 0",
  NO_NON_NEGATIVE_QUANTITY_SATISFIES_TARGETS: "กำไรต่อชิ้นไม่เป็นบวก",
};

function wholeThbFromSatang(satang: string): number {
  const amount = BigInt(satang);
  if (amount % 100n !== 0n) throw new RangeError("Home chart values must be whole THB");
  const thb = amount / 100n;
  if (thb > BigInt(Number.MAX_SAFE_INTEGER) || thb < BigInt(Number.MIN_SAFE_INTEGER)) {
    throw new RangeError("Home chart value exceeds safe display precision");
  }
  return Number(thb);
}

function thbFromSatang(satang: string): number {
  const amount = BigInt(satang);
  if (amount > BigInt(Number.MAX_SAFE_INTEGER) || amount < BigInt(Number.MIN_SAFE_INTEGER)) {
    throw new RangeError("Home price exceeds safe display precision");
  }
  return Number(amount) / 100;
}

function formatSatang(satang: string): string {
  const amount = BigInt(satang);
  const sign = amount < 0n ? "−" : "";
  const absolute = amount < 0n ? -amount : amount;
  const whole = (absolute / 100n).toLocaleString("en-US");
  const fraction = absolute % 100n;
  return `฿${sign}${whole}${fraction === 0n ? "" : `.${fraction.toString().padStart(2, "0")}`}`;
}

function formatMarginPercent(ratio: ExactRatio | null): { value: number | null; label: string; status: LivingScenario["grossMarginStatus"] } {
  if (ratio === null) return { value: null, label: "ไม่นิยาม", status: "UNKNOWN" };
  const numerator = BigInt(ratio.numerator);
  const denominator = BigInt(ratio.denominator);
  const absoluteNumerator = numerator < 0n ? -numerator : numerator;
  const scaled = absoluteNumerator * 10_000n;
  const quotient = scaled / denominator;
  const rounded = (scaled % denominator) * 2n >= denominator ? 1n : 0n;
  const hundredths = quotient + rounded;
  const percent = `${(hundredths / 100n).toString()}.${(hundredths % 100n).toString().padStart(2, "0")}%`;
  const status = numerator > 0n ? "POSITIVE" : numerator < 0n ? "NEGATIVE" : "ZERO";
  return {
    value: Number(numerator) * 100 / Number(denominator),
    label: `${numerator < 0n ? "−" : ""}${percent}`,
    status,
  };
}

function statusFromInteger(value: string): "POSITIVE" | "NEGATIVE" | "ZERO" {
  const amount = BigInt(value);
  return amount > 0n ? "POSITIVE" : amount < 0n ? "NEGATIVE" : "ZERO";
}

function formatSensitivity(satang: string): string {
  const amountThb = wholeThbFromSatang(satang);
  if (amountThb === 0) return "฿0";
  const sign = amountThb < 0 ? "−" : "+";
  const magnitude = Math.abs(amountThb);
  return magnitude % 1000 === 0
    ? `${sign}฿${(magnitude / 1000).toLocaleString("en-US")}k`
    : `${sign}฿${magnitude.toLocaleString("en-US")}`;
}

function presentScenario(snapshot: LivingScenarioSnapshot, index: number): LivingScenario {
  const { analysis, feasibility, inversePricing, comparisonDeltaGrossProfitSatang, sensitivityDeltaGrossProfitSatang } = snapshot.engine;
  const margin = formatMarginPercent(analysis.grossMargin);
  const price = inversePricing.minimumRequiredUnitPriceSatang;
  let feasibilityView: LivingScenario["feasibility"];
  if (feasibility.status === "FEASIBLE" && feasibility.bounds.kind === "FINITE") {
    const minQuantity = Number(BigInt(feasibility.bounds.minimum));
    const maxQuantity = Number(BigInt(feasibility.bounds.maximum));
    feasibilityView = {
      status: "FEASIBLE",
      minQuantity,
      maxQuantity,
      label: `${minQuantity}–${maxQuantity}`,
    };
  } else {
    const reason = feasibility.bounds.kind === "EMPTY" ? feasibility.bounds.reason : "UNKNOWN_FEASIBILITY";
    feasibilityView = {
      status: "INFEASIBLE",
      reasonTh: FEASIBILITY_REASON_TH[reason] ?? "ไม่เป็นไปตามเป้าหมาย",
      label: "เป็นไปไม่ได้",
    };
  }

  const requiredPrice: LivingScenario["requiredPrice"] = price === null
    ? { status: "INFEASIBLE", reasonTh: "จำนวนขายเป็น 0 ชิ้น", label: "เป็นไปไม่ได้" }
    : {
        status: "FEASIBLE",
        minPriceSatang: price,
        minPriceThb: thbFromSatang(price),
        label: formatSatang(price),
      };

  return {
    id: snapshot.id,
    index,
    indexLabel: String(index + 1).padStart(2, "0"),
    titleTh: snapshot.titleTh,
    titleEn: snapshot.titleEn,
    unitPriceThb: wholeThbFromSatang(snapshot.unitPriceSatang),
    salesQuantity: snapshot.salesQuantity,
    revenueThb: wholeThbFromSatang(analysis.revenueSatang),
    cogsThb: wholeThbFromSatang(analysis.cogsSatang),
    grossProfitThb: wholeThbFromSatang(analysis.grossProfitSatang),
    grossProfitStatus: statusFromInteger(analysis.grossProfitSatang),
    grossMarginPct: margin.value,
    grossMarginLabel: margin.label,
    grossMarginStatus: margin.status,
    profitDeltaVsBaselineThb: wholeThbFromSatang(comparisonDeltaGrossProfitSatang),
    profitDeltaStatus: statusFromInteger(comparisonDeltaGrossProfitSatang),
    feasibility: feasibilityView,
    requiredPrice,
    sensitivityPer100Thb: wholeThbFromSatang(sensitivityDeltaGrossProfitSatang),
    sensitivityLabel: formatSensitivity(sensitivityDeltaGrossProfitSatang),
  };
}

export const HOME_LIVING_SCENARIOS: readonly LivingScenario[] = HOME_LIVING_ENGINE_SNAPSHOTS.map(presentScenario);

export function formatSignedThb(amount: number): string {
  if (amount === 0) return "฿0";
  const sign = amount < 0 ? "−" : "+";
  return `${sign}฿${Math.abs(amount).toLocaleString("en-US")}`;
}

export function formatUnsignedThb(amount: number): string {
  const sign = amount < 0 ? "−" : "";
  return `${sign}฿${Math.abs(amount).toLocaleString("en-US")}`;
}
