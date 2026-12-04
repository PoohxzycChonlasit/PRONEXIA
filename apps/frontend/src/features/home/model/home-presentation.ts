import {
  formatExactPercentagePoints,
  formatPercentagePoints,
  formatRatioPercent,
} from "../../../lib/format";
import type { HomeDemoSnapshot } from "./home-demo.js";

type HomeRatio = { numerator: string; denominator: string };

export type HomeDecisionCaseView = {
  price: string;
  assumedQuantity: string;
  revenue: string;
  cogs: string;
  grossProfit: string;
  grossMargin: string;
  grossMarginRatio: string;
  cogsWidth: string;
  grossProfitWidth: string;
};

export type HomeProofRow = {
  label: string;
  baseline: string;
  promotion: string;
  delta: string;
  exactRelativeChange?: string;
};

export type HomeProofMap = {
  baseline: HomeDecisionCaseView;
  promotion: HomeDecisionCaseView;
  delta: {
    revenue: string;
    grossProfit: string;
    grossMarginPercentagePoints: NonNullable<HomeDemoSnapshot["delta"]["grossMarginPercentagePoints"]>;
  };
};

export type HomeProofView = { map: HomeProofMap; rows: readonly HomeProofRow[] };

const thb = new Intl.NumberFormat("th-TH", {
  style: "currency",
  currency: "THB",
  maximumFractionDigits: 0,
});
const integer = new Intl.NumberFormat("th-TH", { maximumFractionDigits: 0 });

function formatWholeThb(satang: string | null): string {
  if (satang === null) return "ไม่ทราบ";
  const value = BigInt(satang);
  if (value % 100n !== 0n) throw new RangeError("Home proof amounts must be whole THB");
  return thb.format(value / 100n);
}

function formatSignedThbDelta(satang: string | null): string {
  if (satang === null) return "ไม่ทราบ";
  const value = BigInt(satang);
  if (value === 0n) return formatWholeThb("0");
  const sign = value < 0n ? "−" : "+";
  return `${sign}${formatWholeThb((value < 0n ? -value : value).toString())}`;
}

function formatPercent(ratio: HomeRatio | null): string {
  if (ratio === null) return "—";
  const percent = formatRatioPercent(ratio).split(" ", 1)[0] ?? "—";
  return percent.startsWith("-") ? `−${percent.slice(1)}` : percent;
}

function formatRelativeChange(delta: bigint, baseline: string | null): string {
  if (baseline === null || BigInt(baseline) === 0n) return "—";
  const percent = formatPercent({ numerator: delta.toString(), denominator: baseline });
  return delta > 0n ? `+${percent}` : percent;
}

function formatSnapshotRelative(ratio: HomeRatio | null): string | null {
  if (ratio === null) return null;
  const percent = formatPercent(ratio);
  return BigInt(ratio.numerator) > 0n ? `+${percent}` : percent;
}

function formatDeltaWithRelative(satang: string | null, relative: HomeRatio | null): string {
  if (satang === null) return "ไม่ทราบ";
  const amount = formatSignedThbDelta(satang);
  const percentage = formatSnapshotRelative(relative);
  return percentage === null ? amount : `${amount} (${percentage})`;
}

function formatExactRatio(ratio: HomeRatio | null): string {
  if (ratio === null) return "—";
  const numerator = ratio.numerator.startsWith("-")
    ? `−${ratio.numerator.slice(1)}`
    : ratio.numerator;
  return `${numerator}/${ratio.denominator}`;
}

function formatQuantity(value: number): string {
  return integer.format(BigInt(value));
}

function formatQuantityDelta(delta: bigint): string {
  if (delta === 0n) return "0";
  return `${delta > 0n ? "+" : "−"}${integer.format(delta > 0n ? delta : -delta)}`;
}

function formatShare(value: string | null, maximumRevenue: bigint): string {
  if (value === null || maximumRevenue <= 0n) return "0.0%";
  const amount = BigInt(value);
  const bounded = amount < 0n ? 0n : amount > maximumRevenue ? maximumRevenue : amount;
  const tenths = (bounded * 1_000n + maximumRevenue / 2n) / maximumRevenue;
  return `${tenths / 10n}.${tenths % 10n}%`;
}

export function getHomeProofView(snapshot: HomeDemoSnapshot): HomeProofView {
  const { baseline, scenario, delta } = snapshot;
  const marginDelta = delta.grossMarginPercentagePoints;
  if (marginDelta === null) throw new Error("Home comparison requires known gross margins");
  const baselinePrice = baseline.unitPriceSatang;
  const promotionPrice = scenario.unitPriceSatang;
  const baselineCost = baseline.unitCostSatang;
  const promotionCost = scenario.unitCostSatang;
  const maximumRevenue = BigInt(baseline.revenueSatang) > BigInt(scenario.revenueSatang)
    ? BigInt(baseline.revenueSatang)
    : BigInt(scenario.revenueSatang);
  const priceDelta = baselinePrice === null || promotionPrice === null
    ? null
    : BigInt(promotionPrice) - BigInt(baselinePrice);
  const costDelta = baselineCost === null || promotionCost === null
    ? null
    : BigInt(promotionCost) - BigInt(baselineCost);
  const quantityDelta = BigInt(scenario.salesQuantity) - BigInt(baseline.salesQuantity);

  const toCaseView = (id: "baseline" | "promotion"): HomeDecisionCaseView => {
    const item = id === "baseline" ? baseline : scenario;
    return {
      price: formatWholeThb(item.unitPriceSatang),
      assumedQuantity: formatQuantity(item.salesQuantity),
      revenue: formatWholeThb(item.revenueSatang),
      cogs: formatWholeThb(item.cogsSatang),
      grossProfit: formatWholeThb(item.grossProfitSatang),
      grossMargin: formatPercent(item.grossMargin),
      grossMarginRatio: item.grossMargin === null
        ? "—"
        : `${item.grossMargin.numerator}/${item.grossMargin.denominator}`,
      cogsWidth: formatShare(item.cogsSatang, maximumRevenue),
      grossProfitWidth: formatShare(item.grossProfitSatang, maximumRevenue),
    };
  };

  const map: HomeProofMap = {
    baseline: toCaseView("baseline"),
    promotion: toCaseView("promotion"),
    delta: {
      revenue: formatSignedThbDelta(delta.revenueSatang),
      grossProfit: formatSignedThbDelta(delta.grossProfitSatang),
      grossMarginPercentagePoints: marginDelta,
    },
  };

  const rows: readonly HomeProofRow[] = [
    {
      label: "ราคาขายต่อชิ้น",
      baseline: formatWholeThb(baselinePrice),
      promotion: formatWholeThb(promotionPrice),
      delta: priceDelta === null
        ? "ไม่ทราบ"
        : `${formatSignedThbDelta(priceDelta.toString())} (${formatRelativeChange(priceDelta, baselinePrice)})`,
    },
    {
      label: "ต้นทุนต่อชิ้น",
      baseline: formatWholeThb(baselineCost),
      promotion: formatWholeThb(promotionCost),
      delta: costDelta === null
        ? "ไม่ทราบ"
        : `${formatSignedThbDelta(costDelta.toString())} (${formatRelativeChange(costDelta, baselineCost)})`,
    },
    {
      label: "จำนวนขาย (สมมติ)",
      baseline: `${formatQuantity(baseline.salesQuantity)} ชิ้น`,
      promotion: `${formatQuantity(scenario.salesQuantity)} ชิ้น`,
      delta: `${formatQuantityDelta(quantityDelta)} ชิ้น (${formatRelativeChange(quantityDelta, baseline.salesQuantity.toString())})`,
    },
    {
      label: "รายรับ",
      baseline: map.baseline.revenue,
      promotion: map.promotion.revenue,
      delta: formatDeltaWithRelative(delta.revenueSatang, delta.revenueRelative),
      ...(delta.revenueRelative === null ? {} : { exactRelativeChange: formatExactRatio(delta.revenueRelative) }),
    },
    {
      label: "ต้นทุนขาย",
      baseline: map.baseline.cogs,
      promotion: map.promotion.cogs,
      delta: formatDeltaWithRelative(delta.cogsSatang, delta.cogsRelative ?? null),
    },
    {
      label: "กำไรขั้นต้น",
      baseline: map.baseline.grossProfit,
      promotion: map.promotion.grossProfit,
      delta: `${map.delta.grossProfit} (${formatExactRatio(delta.grossProfitRelative)})`,
    },
    {
      label: "อัตรากำไรขั้นต้น",
      baseline: map.baseline.grossMarginRatio === "—"
        ? "—"
        : `${map.baseline.grossMargin} (${map.baseline.grossMarginRatio})`,
      promotion: map.promotion.grossMarginRatio === "—"
        ? "—"
        : `${map.promotion.grossMargin} (${map.promotion.grossMarginRatio})`,
      delta: delta.grossMarginPercentagePoints === null
        ? "—"
        : `${formatPercentagePoints(delta.grossMarginPercentagePoints)} · ${formatExactPercentagePoints(delta.grossMarginPercentagePoints)}`,
    },
  ];

  return { map, rows };
}
