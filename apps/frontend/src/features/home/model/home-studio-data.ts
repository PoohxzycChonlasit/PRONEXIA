import { HOME_DEMO_SNAPSHOT } from "./home-demo";
import { getHomeProofView } from "./home-presentation";
import {
  HOME_LIVING_SCENARIOS,
  LIVING_FIXED_PARAMS,
  type LivingScenario,
} from "./home-living-scenarios";

function getScenario(id: string): LivingScenario {
  const scenario = HOME_LIVING_SCENARIOS.find((item) => item.id === id);
  if (!scenario) throw new Error(`Missing Home reference scenario: ${id}`);
  return scenario;
}

function wholeThbFromSatang(satang: string): number {
  const amount = BigInt(satang);
  if (amount % 100n !== 0n) {
    throw new RangeError("Home chart coordinates must be whole THB");
  }
  const thb = amount / 100n;
  if (thb > BigInt(Number.MAX_SAFE_INTEGER) || thb < BigInt(Number.MIN_SAFE_INTEGER)) {
    throw new RangeError("Home chart coordinate exceeds safe display precision");
  }
  return Number(thb);
}

const proof = getHomeProofView(HOME_DEMO_SNAPSHOT);
const baseline = getScenario("baseline");
const promotion = getScenario("promotion");
const higherPrice = getScenario("higher-price");
const fixedVolumePriceCases = ["negative-profit", "unit-breakeven", "baseline"]
  .map(getScenario)
  .sort((left, right) => left.unitPriceThb - right.unitPriceThb);

if (baseline.feasibility.status !== "FEASIBLE" || promotion.feasibility.status !== "FEASIBLE") {
  throw new Error("Home reference scenarios require feasible quantity bounds");
}
if (baseline.requiredPrice.status !== "FEASIBLE") {
  throw new Error("Home baseline requires a feasible inverse-price boundary");
}

export const HOME_STUDIO_REFERENCE = {
  proof,
  baseline: {
    scenario: baseline,
    chart: {
      revenue: wholeThbFromSatang(HOME_DEMO_SNAPSHOT.baseline.revenueSatang),
      cogs: wholeThbFromSatang(HOME_DEMO_SNAPSHOT.baseline.cogsSatang),
      grossProfit: wholeThbFromSatang(HOME_DEMO_SNAPSHOT.baseline.grossProfitSatang),
    },
  },
  promotion: {
    scenario: promotion,
    chart: {
      revenue: wholeThbFromSatang(HOME_DEMO_SNAPSHOT.scenario.revenueSatang),
      cogs: wholeThbFromSatang(HOME_DEMO_SNAPSHOT.scenario.cogsSatang),
      grossProfit: wholeThbFromSatang(HOME_DEMO_SNAPSHOT.scenario.grossProfitSatang),
    },
  },
  higherPrice,
  feasibility: {
    scenario: promotion,
    minQuantity: promotion.feasibility.minQuantity,
    maxQuantity: promotion.feasibility.maxQuantity,
  },
  inversePricing: {
    scenario: baseline,
    minPriceThb: baseline.requiredPrice.minPriceThb,
    unitCostThb: LIVING_FIXED_PARAMS.unitCostThb,
  },
  fixedVolumePriceCases,
} as const;
