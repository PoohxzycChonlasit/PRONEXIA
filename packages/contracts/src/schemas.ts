import { z } from "zod";

const UNSIGNED_INTEGER = /^(0|[1-9]\d*)$/;
const SIGNED_INTEGER = /^(0|-?[1-9]\d*)$/;
const MAX_INPUT_DIGITS = 100;
const MAX_UNIT_PRICE_SATANG = 1_000_000_000_000n;

function integerString(pattern: RegExp, label: string) {
  return z
    .string()
    .max(MAX_INPUT_DIGITS + 1, `${label} is too long`)
    .regex(pattern, `${label} must be a canonical integer string`);
}

function atMost(value: string, maximum: bigint) {
  try {
    return BigInt(value) <= maximum;
  } catch {
    return false;
  }
}

export const NonNegativeMoneySchema = integerString(UNSIGNED_INTEGER, "Money");
export const UnitMoneySchema = NonNegativeMoneySchema.refine(
  (value) => atMost(value, MAX_UNIT_PRICE_SATANG),
  "Unit price and cost must not exceed 1,000,000,000,000 satang",
);

export const SignedMoneySchema = integerString(SIGNED_INTEGER, "Money");
export const NonNegativeIntegerSchema = z.number().int().safe().min(0).max(1_000_000_000);

const StockSchema = z
  .strictObject({
    units: NonNegativeIntegerSchema,
    compatible: z.boolean(),
  })
  .nullable();

const ContextSchema = z.strictObject({
  currency: z.literal("THB"),
  taxBasis: z.literal("EX_VAT"),
  horizonDays: z.number().int().min(1).max(366),
  productLabel: z.string().trim().max(120).nullable(),
  source: z.enum(["MANUAL", "DEMO"]),
  quantityEvidence: z.enum(["ASSUMPTION", "REPORTED_OBSERVATION"]),
});

const FinancialCaseInputSchema = z.strictObject({
  unitPriceSatang: UnitMoneySchema,
  unitCostSatang: UnitMoneySchema.nullable(),
  salesQuantity: NonNegativeIntegerSchema,
  availableStock: StockSchema,
});

const checkAssumedStock = (
  quantity: number,
  stock: { units: number; compatible: boolean } | null,
  quantityEvidence: "ASSUMPTION" | "REPORTED_OBSERVATION",
  context: z.RefinementCtx,
) => {
  if (
    quantityEvidence === "ASSUMPTION" &&
    stock?.compatible === true &&
    quantity > stock.units
  ) {
    context.addIssue({
      code: "custom",
      path: ["availableStock"],
      message: "Assumed sales cannot exceed compatible available stock",
    });
  }
};

export const AnalysisInputSchema = z.strictObject({
  analysisType: z.literal("ANALYSIS"),
  context: ContextSchema,
  unitPriceSatang: UnitMoneySchema,
  unitCostSatang: UnitMoneySchema.nullable(),
  salesQuantity: NonNegativeIntegerSchema,
  availableStock: StockSchema,
}).superRefine((input, context) =>
  checkAssumedStock(input.salesQuantity, input.availableStock, input.context.quantityEvidence, context),
);

const ScenarioPricingSchema = z.discriminatedUnion("type", [
  z.strictObject({ type: z.literal("DIRECT"), unitPriceSatang: UnitMoneySchema }),
  z.strictObject({ type: z.literal("DISCOUNT_BPS"), basisPoints: z.number().int().min(0).max(10_000) }),
]);

export const ComparisonInputSchema = z.strictObject({
  analysisType: z.literal("COMPARISON"),
  context: ContextSchema,
  baseline: FinancialCaseInputSchema,
  scenario: z.strictObject({
    pricing: ScenarioPricingSchema,
    unitCostSatang: UnitMoneySchema.nullable(),
    salesQuantity: NonNegativeIntegerSchema,
    availableStock: StockSchema,
  }),
}).superRefine((input, context) => {
  checkAssumedStock(input.baseline.salesQuantity, input.baseline.availableStock, input.context.quantityEvidence, context);
  checkAssumedStock(input.scenario.salesQuantity, input.scenario.availableStock, input.context.quantityEvidence, context);
});

export const FeasibilityInputSchema = z.strictObject({
  analysisType: z.literal("FEASIBILITY"),
  context: ContextSchema,
  unitPriceSatang: UnitMoneySchema,
  unitCostSatang: UnitMoneySchema.nullable(),
  availableStock: z.number().int().safe().min(0).max(1_000_000_000).nullable(),
  minimumRevenueSatang: NonNegativeMoneySchema.nullable(),
  minimumGrossProfitSatang: SignedMoneySchema.nullable(),
});

export const EvaluationInputSchema = z.discriminatedUnion("analysisType", [
  AnalysisInputSchema,
  ComparisonInputSchema,
  FeasibilityInputSchema,
]);

export const RatioSchema = z
  .strictObject({
    numerator: SignedMoneySchema,
    denominator: integerString(UNSIGNED_INTEGER, "Ratio denominator"),
  })
  .superRefine((ratio, context) => {
    try {
      const numerator = BigInt(ratio.numerator);
      const denominator = BigInt(ratio.denominator);
      if (denominator <= 0n) {
        context.addIssue({ code: "custom", message: "Ratio denominator must be positive" });
        return;
      }
      let a = numerator < 0n ? -numerator : numerator;
      let b = denominator;
      while (b !== 0n) [a, b] = [b, a % b];
      if (a !== 1n) {
        context.addIssue({ code: "custom", message: "Ratio must be reduced to canonical form" });
      }
    } catch {
      context.addIssue({ code: "custom", message: "Ratio values must be integers" });
    }
  });

const UnavailableMetricSchema = z.strictObject({
  metric: z.string().min(1).max(40),
  reason: z.string().min(1).max(80),
});

export const FinancialResultSchema = z.strictObject({
  unitPriceSatang: UnitMoneySchema,
  unitCostSatang: UnitMoneySchema.nullable(),
  salesQuantity: NonNegativeIntegerSchema,
  revenueSatang: NonNegativeMoneySchema,
  cogsSatang: NonNegativeMoneySchema.nullable(),
  grossProfitSatang: SignedMoneySchema.nullable(),
  grossMargin: RatioSchema.nullable(),
  remainingStock: NonNegativeIntegerSchema.nullable(),
  completeness: z.enum(["COMPLETE", "PARTIAL"]),
  unavailable: z.array(UnavailableMetricSchema),
});

const DeltaResultSchema = z.strictObject({
  revenueSatang: SignedMoneySchema,
  revenueRelative: RatioSchema.nullable(),
  cogsSatang: SignedMoneySchema.nullable(),
  grossProfitSatang: SignedMoneySchema.nullable(),
  grossProfitRelative: RatioSchema.nullable(),
  grossMarginPercentagePoints: RatioSchema.nullable(),
  remainingStock: z.number().int().nullable(),
});

const BoundResultSchema = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("FINITE"), minimum: integerString(UNSIGNED_INTEGER, "Quantity bound"), maximum: integerString(UNSIGNED_INTEGER, "Quantity bound") }),
  z.strictObject({ kind: z.literal("UNBOUNDED"), minimum: integerString(UNSIGNED_INTEGER, "Quantity bound") }),
  z.strictObject({ kind: z.literal("UNKNOWN"), minimum: integerString(UNSIGNED_INTEGER, "Quantity bound").nullable(), maximum: integerString(UNSIGNED_INTEGER, "Quantity bound").nullable() }),
  z.strictObject({ kind: z.literal("EMPTY"), reason: z.string().min(1).max(80) }),
]);

export const EvaluationResultSchema = z.discriminatedUnion("analysisType", [
  z.strictObject({ analysisType: z.literal("ANALYSIS"), result: FinancialResultSchema }),
  z.strictObject({
    analysisType: z.literal("COMPARISON"),
    resolvedScenarioPriceSatang: UnitMoneySchema,
    baseline: FinancialResultSchema,
    scenario: FinancialResultSchema,
    delta: DeltaResultSchema,
  }),
  z.strictObject({
    analysisType: z.literal("FEASIBILITY"),
    status: z.enum(["FEASIBLE", "INFEASIBLE", "NOT_EVALUATED"]),
    completeness: z.enum(["COMPLETE", "PARTIAL"]),
    bounds: BoundResultSchema,
    knownConstraints: z.array(z.string().min(1).max(80)),
    limitations: z.array(z.string().min(1).max(160)),
  }),
]);

export const EvaluationEnvelopeSchema = z
  .strictObject({
    requestId: z.string().uuid(),
    modelVersion: z.literal("1.0.0"),
    schemaVersion: z.literal(1),
    inputSnapshot: EvaluationInputSchema,
    resultSnapshot: EvaluationResultSchema,
  })
  .superRefine((envelope, context) => {
    if (envelope.inputSnapshot.analysisType !== envelope.resultSnapshot.analysisType) {
      context.addIssue({ code: "custom", message: "Input and result analysis types must match" });
    }
  });

export const EvaluateRequestSchema = z.strictObject({
  requestId: z.string().uuid(),
  input: EvaluationInputSchema,
});

export const SaveRequestSchema = z.strictObject({
  saveRequestId: z.string().uuid(),
  title: z.string().trim().min(1).max(120).nullable(),
  evaluation: EvaluationEnvelopeSchema,
});

export const HistoryQuerySchema = z.strictObject({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  cursor: z.string().max(512).optional(),
});

export const ExperimentRecordSchema = z.strictObject({
  id: z.string().uuid(),
  saveRequestId: z.string().uuid(),
  title: z.string().nullable(),
  analysisType: z.enum(["ANALYSIS", "COMPARISON", "FEASIBILITY"]),
  modelVersion: z.string().min(1).max(64),
  schemaVersion: z.number().int().positive(),
  inputSnapshot: EvaluationInputSchema,
  resultSnapshot: EvaluationResultSchema,
  createdAt: z.string().datetime(),
});

export const HistoryResponseSchema = z.strictObject({
  items: z.array(ExperimentRecordSchema),
  nextCursor: z.string().nullable(),
});

export const HealthResponseSchema = z.strictObject({
  status: z.literal("ok"),
  database: z.enum(["available", "unavailable"]),
});

export const ApiErrorSchema = z.strictObject({
  error: z.strictObject({
    code: z.string().min(1).max(80),
    message: z.string().min(1).max(200),
    requestId: z.string().uuid(),
    details: z.array(z.strictObject({ field: z.string().max(100), reason: z.string().max(120) })).optional(),
  }),
});

export type AnalysisInput = z.infer<typeof AnalysisInputSchema>;
export type ComparisonInput = z.infer<typeof ComparisonInputSchema>;
export type FeasibilityInput = z.infer<typeof FeasibilityInputSchema>;
export type EvaluationInput = z.infer<typeof EvaluationInputSchema>;
export type FinancialResult = z.infer<typeof FinancialResultSchema>;
export type EvaluationResult = z.infer<typeof EvaluationResultSchema>;
export type EvaluationEnvelope = z.infer<typeof EvaluationEnvelopeSchema>;
export type ExperimentRecord = z.infer<typeof ExperimentRecordSchema>;
