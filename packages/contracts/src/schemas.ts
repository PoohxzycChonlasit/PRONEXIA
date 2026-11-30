import { z } from "zod";

const UNSIGNED_INTEGER = /^(0|[1-9]\d*)$/;
const SIGNED_INTEGER = /^(0|-?[1-9]\d*)$/;
const MAX_INPUT_DIGITS = 100;
const MAX_DERIVED_INTEGER_CHARS = MAX_INPUT_DIGITS + 2;
const MAX_UNIT_PRICE_SATANG = 1_000_000_000_000n;

export const LEGACY_MODEL_VERSION = "1.0.0" as const;
export const PREVIOUS_MODEL_VERSION = "1.1.0" as const;
export const CURRENT_MODEL_VERSION = "1.2.0" as const;
export const SUPPORTED_MODEL_VERSIONS = [
  LEGACY_MODEL_VERSION,
  PREVIOUS_MODEL_VERSION,
  CURRENT_MODEL_VERSION,
] as const;

function integerString(pattern: RegExp, label: string, maximumCharacters = MAX_INPUT_DIGITS + 1) {
  return z
    .string()
    .max(maximumCharacters, `${label} is too long`)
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
export const DerivedSignedMoneySchema = integerString(SIGNED_INTEGER, "Derived money", MAX_DERIVED_INTEGER_CHARS);
export const DerivedNonNegativeMoneySchema = integerString(UNSIGNED_INTEGER, "Derived money", MAX_DERIVED_INTEGER_CHARS);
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
  stockConstraint: z.enum(["UNKNOWN", "APPLICABLE", "NOT_APPLICABLE"]).optional(),
  minimumRevenueSatang: NonNegativeMoneySchema.nullable(),
  minimumGrossProfitSatang: SignedMoneySchema.nullable(),
}).superRefine((input, context) => {
  if (input.stockConstraint === "APPLICABLE" && input.availableStock === null) {
    context.addIssue({ code: "custom", path: ["availableStock"], message: "Applicable stock requires a stock quantity" });
  }
  if (input.stockConstraint && input.stockConstraint !== "APPLICABLE" && input.availableStock !== null) {
    context.addIssue({ code: "custom", path: ["availableStock"], message: "Unknown or inapplicable stock cannot include a stock quantity" });
  }
});

/** Optional business bounds are supported unit prices; the mathematical threshold can exceed this capped input domain. */
export const InversePricingInputSchema = z.strictObject({
  analysisType: z.literal("INVERSE_PRICING"),
  context: ContextSchema,
  salesQuantity: NonNegativeIntegerSchema,
  unitCostSatang: UnitMoneySchema.nullable(),
  minimumGrossProfitSatang: SignedMoneySchema.nullable(),
  minimumUnitPriceSatang: UnitMoneySchema.nullish(),
  maximumUnitPriceSatang: UnitMoneySchema.nullish(),
}).superRefine((input, context) => {
  if (
    input.minimumUnitPriceSatang !== null &&
    input.minimumUnitPriceSatang !== undefined &&
    input.maximumUnitPriceSatang !== null &&
    input.maximumUnitPriceSatang !== undefined &&
    BigInt(input.minimumUnitPriceSatang) > BigInt(input.maximumUnitPriceSatang)
  ) {
    context.addIssue({
      code: "custom",
      path: ["maximumUnitPriceSatang"],
      message: "Minimum business price cannot exceed maximum business price",
    });
  }
});

export const EvaluationInputSchema = z.discriminatedUnion("analysisType", [
  AnalysisInputSchema,
  ComparisonInputSchema,
  FeasibilityInputSchema,
  InversePricingInputSchema,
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
  cogsRelative: RatioSchema.nullable().optional(),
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

const PriceEndpointReasonSchema = z.enum([
  "NONNEGATIVE_PRICE_FLOOR",
  "USER_MINIMUM_PRICE",
  "GROSS_PROFIT_TARGET",
  "USER_MAXIMUM_PRICE",
  "SUPPORTED_PRICE_CAP",
]);

const EmptyPriceIntervalReasonSchema = z.enum([
  "POSITIVE_TARGET_WITH_ZERO_QUANTITY",
  "MINIMUM_PRICE_EXCEEDS_USER_MAXIMUM",
  "MINIMUM_PRICE_EXCEEDS_SUPPORTED_CAP",
  "TARGET_EXCEEDS_MAXIMUM_POSSIBLE_GROSS_PROFIT",
]);

const BusinessPriceEndpointSchema = z.strictObject({
  satang: DerivedNonNegativeMoneySchema,
  reasons: z.array(PriceEndpointReasonSchema).min(1).max(5),
});

const SupportedPriceEndpointSchema = z.strictObject({
  satang: UnitMoneySchema,
  reasons: z.array(PriceEndpointReasonSchema).min(1).max(5),
});

const BusinessPriceIntervalSchema = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("FINITE"), minimum: BusinessPriceEndpointSchema, maximum: BusinessPriceEndpointSchema }),
  z.strictObject({ kind: z.literal("UNBOUNDED"), minimum: BusinessPriceEndpointSchema }),
  z.strictObject({
    kind: z.literal("EMPTY"),
    reason: EmptyPriceIntervalReasonSchema,
    minimum: BusinessPriceEndpointSchema.nullable(),
    maximum: BusinessPriceEndpointSchema.nullable(),
  }),
  z.strictObject({ kind: z.literal("UNKNOWN"), reason: z.literal("UNIT_COST_UNKNOWN_FOR_INVERSE_PRICING") }),
  z.strictObject({ kind: z.literal("NOT_EVALUATED"), reason: z.literal("NO_TARGET_SELECTED") }),
]);

const SupportedPriceIntervalSchema = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("FINITE"), minimum: SupportedPriceEndpointSchema, maximum: SupportedPriceEndpointSchema }),
  z.strictObject({
    kind: z.literal("EMPTY"),
    reason: EmptyPriceIntervalReasonSchema,
    minimum: SupportedPriceEndpointSchema.nullable(),
    maximum: SupportedPriceEndpointSchema.nullable(),
  }),
  z.strictObject({ kind: z.literal("UNKNOWN"), reason: z.literal("UNIT_COST_UNKNOWN_FOR_INVERSE_PRICING") }),
  z.strictObject({ kind: z.literal("NOT_EVALUATED"), reason: z.literal("NO_TARGET_SELECTED") }),
]);

const InverseFinancialResultSchema = FinancialResultSchema.extend({
  unitPriceSatang: UnitMoneySchema.nullable(),
});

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
    status: z.enum(["FEASIBLE", "INFEASIBLE", "PARTIAL", "NOT_EVALUATED"]),
    completeness: z.enum(["COMPLETE", "PARTIAL"]),
    bounds: BoundResultSchema,
    knownConstraints: z.array(z.string().min(1).max(80)),
    limitations: z.array(z.string().min(1).max(160)),
    maxGrossProfitSatang: NonNegativeMoneySchema.nullable().optional(),
    shortfallGrossProfitSatang: NonNegativeMoneySchema.nullable().optional(),
  }),
  z.strictObject({
    analysisType: z.literal("INVERSE_PRICING"),
    status: z.enum(["FEASIBLE", "INFEASIBLE", "PARTIAL", "NOT_EVALUATED"]),
    completeness: z.enum(["COMPLETE", "PARTIAL"]),
    businessFeasible: z.boolean().nullable(),
    supportedFeasible: z.boolean().nullable(),
    minimumRequiredUnitPriceSatang: DerivedSignedMoneySchema.nullable(),
    recommendedUnitPriceSatang: UnitMoneySchema.nullable(),
    businessPriceInterval: BusinessPriceIntervalSchema,
    supportedPriceInterval: SupportedPriceIntervalSchema,
    grossProfitSurplusSatang: DerivedNonNegativeMoneySchema.nullable(),
    grossProfitShortfallSatang: DerivedNonNegativeMoneySchema.nullable(),
    result: InverseFinancialResultSchema.nullable(),
    limitations: z.array(z.string().min(1).max(160)),
  }),
]);

function hasOwnField(value: object, field: string): boolean {
  return Object.prototype.hasOwnProperty.call(value, field);
}

function refineModelSnapshotShape(
  modelVersion: string,
  inputSnapshot: z.infer<typeof EvaluationInputSchema>,
  resultSnapshot: z.infer<typeof EvaluationResultSchema>,
  context: z.RefinementCtx,
) {
  const addIssue = (path: Array<string>, message: string) => {
    context.addIssue({ code: "custom", path, message });
  };
  const legacy = modelVersion === LEGACY_MODEL_VERSION;

  if (inputSnapshot.analysisType === "FEASIBILITY") {
    const hasStockConstraint = hasOwnField(inputSnapshot, "stockConstraint");
    if (legacy && hasStockConstraint) {
      addIssue(["inputSnapshot", "stockConstraint"], "Legacy model cannot store stock constraint intent");
    }
  }

  if (inputSnapshot.analysisType === "INVERSE_PRICING" && modelVersion !== CURRENT_MODEL_VERSION) {
    addIssue(["inputSnapshot", "analysisType"], "Inverse pricing requires the current model");
  }
  if (resultSnapshot.analysisType === "INVERSE_PRICING" && modelVersion !== CURRENT_MODEL_VERSION) {
    addIssue(["resultSnapshot", "analysisType"], "Inverse pricing requires the current model");
  }

  if (resultSnapshot.analysisType === "COMPARISON") {
    const hasCogsRelative = hasOwnField(resultSnapshot.delta, "cogsRelative");
    if (legacy && hasCogsRelative) {
      addIssue(["resultSnapshot", "delta", "cogsRelative"], "Legacy model cannot store COGS relative delta");
    } else if (!legacy && (!hasCogsRelative || resultSnapshot.delta.cogsRelative === undefined)) {
      addIssue(["resultSnapshot", "delta", "cogsRelative"], "Current model requires COGS relative delta");
    }
  }

  if (resultSnapshot.analysisType === "FEASIBILITY") {
    const hasMaximum = hasOwnField(resultSnapshot, "maxGrossProfitSatang");
    const hasShortfall = hasOwnField(resultSnapshot, "shortfallGrossProfitSatang");
    if (legacy) {
      if (hasMaximum) addIssue(["resultSnapshot", "maxGrossProfitSatang"], "Legacy model cannot store gross-profit capacity");
      if (hasShortfall) addIssue(["resultSnapshot", "shortfallGrossProfitSatang"], "Legacy model cannot store gross-profit shortfall");
      if (resultSnapshot.status === "PARTIAL") {
        addIssue(["resultSnapshot", "status"], "Legacy model cannot store partial feasibility status");
      }
    } else {
      if (!hasMaximum || resultSnapshot.maxGrossProfitSatang === undefined) {
        addIssue(["resultSnapshot", "maxGrossProfitSatang"], "Current model requires gross-profit capacity");
      }
      if (!hasShortfall || resultSnapshot.shortfallGrossProfitSatang === undefined) {
        addIssue(["resultSnapshot", "shortfallGrossProfitSatang"], "Current model requires gross-profit shortfall");
      }
    }
  }
}

function refineInversePricingSnapshotPair(
  inputSnapshot: z.infer<typeof EvaluationInputSchema>,
  resultSnapshot: z.infer<typeof EvaluationResultSchema>,
  context: z.RefinementCtx,
) {
  if (inputSnapshot.analysisType !== "INVERSE_PRICING" || resultSnapshot.analysisType !== "INVERSE_PRICING") return;
  const addIssue = (path: Array<string>, message: string) => {
    context.addIssue({ code: "custom", path, message });
  };
  const businessIntervalKind = resultSnapshot.businessPriceInterval.kind;
  const expectedBusinessFeasible = businessIntervalKind === "FINITE" || businessIntervalKind === "UNBOUNDED"
    ? true
    : businessIntervalKind === "EMPTY" ? false : null;
  const supportedIntervalKind = resultSnapshot.supportedPriceInterval.kind;
  const expectedSupportedFeasible = supportedIntervalKind === "FINITE"
    ? true
    : supportedIntervalKind === "EMPTY" ? false : null;
  if (resultSnapshot.businessFeasible !== expectedBusinessFeasible) {
    addIssue(["resultSnapshot", "businessFeasible"], "Business feasibility must match its price interval");
  }
  if (resultSnapshot.supportedFeasible !== expectedSupportedFeasible) {
    addIssue(["resultSnapshot", "supportedFeasible"], "Supported feasibility must match its price interval");
  }

  const targetMissing = inputSnapshot.minimumGrossProfitSatang === null;
  if ((targetMissing) !== (resultSnapshot.status === "NOT_EVALUATED")) {
    addIssue(["resultSnapshot", "status"], "A missing target must be not evaluated");
  }
  if (targetMissing && resultSnapshot.completeness !== "COMPLETE") {
    addIssue(["resultSnapshot", "completeness"], "A missing target is fully evaluated as not selected");
  }
  if (targetMissing && (businessIntervalKind !== "NOT_EVALUATED" || supportedIntervalKind !== "NOT_EVALUATED")) {
    addIssue(["resultSnapshot", "businessPriceInterval"], "A missing target must not produce price intervals");
  }
  if (!targetMissing && (businessIntervalKind === "NOT_EVALUATED" || supportedIntervalKind === "NOT_EVALUATED")) {
    addIssue(["resultSnapshot", "businessPriceInterval"], "A selected target must produce price interval states");
  }

  if (resultSnapshot.recommendedUnitPriceSatang !== null) {
    if (inputSnapshot.salesQuantity === 0) {
      addIssue(["resultSnapshot", "recommendedUnitPriceSatang"], "Zero quantity cannot recommend a price");
    }
    if (supportedIntervalKind !== "FINITE" || resultSnapshot.supportedPriceInterval.minimum.satang !== resultSnapshot.recommendedUnitPriceSatang) {
      addIssue(["resultSnapshot", "recommendedUnitPriceSatang"], "Recommendation must be the supported interval minimum");
    }
    if (resultSnapshot.result?.unitPriceSatang !== resultSnapshot.recommendedUnitPriceSatang) {
      addIssue(["resultSnapshot", "result", "unitPriceSatang"], "Recommended price must match the evaluated price");
    }
  } else if (resultSnapshot.result !== null) {
    if (inputSnapshot.salesQuantity > 0 || resultSnapshot.result.unitPriceSatang !== null) {
      addIssue(["resultSnapshot", "result"], "Only zero quantity may report exact totals without a recommended price");
    }
  }

  const costUnknownAtPositiveQuantity = inputSnapshot.salesQuantity > 0 && inputSnapshot.unitCostSatang === null && !targetMissing;
  if (costUnknownAtPositiveQuantity || targetMissing) {
    if (resultSnapshot.grossProfitSurplusSatang !== null || resultSnapshot.grossProfitShortfallSatang !== null) {
      addIssue(["resultSnapshot", "grossProfitSurplusSatang"], "Unknown or unselected targets cannot report exact surplus or shortfall");
    }
    if (costUnknownAtPositiveQuantity && resultSnapshot.completeness !== "PARTIAL") {
      addIssue(["resultSnapshot", "completeness"], "Unknown cost at positive quantity is incomplete");
    }
  } else {
    if (resultSnapshot.grossProfitSurplusSatang === null || resultSnapshot.grossProfitShortfallSatang === null) {
      addIssue(["resultSnapshot", "grossProfitShortfallSatang"], "Known-cost inverse pricing requires exact surplus and shortfall values");
    } else if (BigInt(resultSnapshot.grossProfitSurplusSatang) > 0n && BigInt(resultSnapshot.grossProfitShortfallSatang) > 0n) {
      addIssue(["resultSnapshot", "grossProfitSurplusSatang"], "Surplus and shortfall cannot both be positive");
    }
  }

  if (inputSnapshot.salesQuantity === 0 && !targetMissing) {
    const expectedStatus = BigInt(inputSnapshot.minimumGrossProfitSatang!) <= 0n ? "FEASIBLE" : "INFEASIBLE";
    if (resultSnapshot.status !== expectedStatus || resultSnapshot.completeness !== "COMPLETE") {
      addIssue(["resultSnapshot", "status"], "Zero-quantity status and completeness must match the signed target");
    }
    const financialResult = resultSnapshot.result;
    if (
      !financialResult || financialResult.unitPriceSatang !== null || financialResult.revenueSatang !== "0" ||
      financialResult.cogsSatang !== "0" || financialResult.grossProfitSatang !== "0" || financialResult.grossMargin !== null
    ) {
      addIssue(["resultSnapshot", "result"], "Zero quantity must preserve exact zero totals without a price recommendation");
    }
  } else if (!targetMissing && inputSnapshot.unitCostSatang === null) {
    const expectedStatus = businessIntervalKind === "EMPTY" ? "INFEASIBLE" : "PARTIAL";
    if (resultSnapshot.status !== expectedStatus || resultSnapshot.completeness !== "PARTIAL") {
      addIssue(["resultSnapshot", "status"], "Unknown cost must produce partial completeness and a status matching business feasibility");
    }
  } else if (!targetMissing) {
    const expectedStatus = businessIntervalKind === "EMPTY"
      ? "INFEASIBLE"
      : supportedIntervalKind === "FINITE" ? "FEASIBLE" : "PARTIAL";
    if (businessIntervalKind === "UNKNOWN" || supportedIntervalKind === "UNKNOWN" ||
      resultSnapshot.status !== expectedStatus || resultSnapshot.completeness !== "COMPLETE") {
      addIssue(["resultSnapshot", "status"], "Known-cost status and completeness must match the resolved price intervals");
    }
  }
}

export const EvaluationEnvelopeSchema = z
  .strictObject({
    requestId: z.string().uuid(),
    modelVersion: z.enum(SUPPORTED_MODEL_VERSIONS),
    schemaVersion: z.literal(1),
    inputSnapshot: EvaluationInputSchema,
    resultSnapshot: EvaluationResultSchema,
  })
  .superRefine((envelope, context) => {
    if (envelope.inputSnapshot.analysisType !== envelope.resultSnapshot.analysisType) {
      context.addIssue({ code: "custom", message: "Input and result analysis types must match" });
    }
    refineModelSnapshotShape(envelope.modelVersion, envelope.inputSnapshot, envelope.resultSnapshot, context);
    refineInversePricingSnapshotPair(envelope.inputSnapshot, envelope.resultSnapshot, context);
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

export const ExperimentIdSchema = z.string().uuid();

export const ExperimentSummarySchema = z.strictObject({
  id: ExperimentIdSchema,
  saveRequestId: z.string().uuid(),
  title: z.string().trim().min(1).max(120).nullable(),
  analysisType: z.enum(["ANALYSIS", "COMPARISON", "FEASIBILITY", "INVERSE_PRICING"]),
  modelVersion: z.string().min(1).max(64),
  schemaVersion: z.number().int().positive(),
  createdAt: z.string().datetime(),
});

export const HistoryQuerySchema = z.strictObject({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  cursor: z.string().max(512).optional(),
});

export const ExperimentRecordSchema = z.strictObject({
  id: ExperimentIdSchema,
  saveRequestId: z.string().uuid(),
  title: z.string().trim().min(1).max(120).nullable(),
  analysisType: z.enum(["ANALYSIS", "COMPARISON", "FEASIBILITY", "INVERSE_PRICING"]),
  modelVersion: z.enum(SUPPORTED_MODEL_VERSIONS),
  schemaVersion: z.literal(1),
  inputSnapshot: EvaluationInputSchema,
  resultSnapshot: EvaluationResultSchema,
  createdAt: z.string().datetime(),
}).superRefine((record, context) => {
  if (record.analysisType !== record.inputSnapshot.analysisType) {
    context.addIssue({
      code: "custom",
      path: ["inputSnapshot", "analysisType"],
      message: "Record analysis type must match input snapshot",
    });
  }
  if (record.analysisType !== record.resultSnapshot.analysisType) {
    context.addIssue({
      code: "custom",
      path: ["resultSnapshot", "analysisType"],
      message: "Record analysis type must match result snapshot",
    });
  }
  refineModelSnapshotShape(record.modelVersion, record.inputSnapshot, record.resultSnapshot, context);
  refineInversePricingSnapshotPair(record.inputSnapshot, record.resultSnapshot, context);
});

export const HistoryResponseSchema = z.strictObject({
  items: z.array(ExperimentSummarySchema),
  nextCursor: z.string().nullable(),
});

export const SavedExperimentResponseSchema = ExperimentRecordSchema;
export const ExperimentDetailResponseSchema = ExperimentRecordSchema;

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
export type InversePricingInput = z.infer<typeof InversePricingInputSchema>;
export type EvaluationInput = z.infer<typeof EvaluationInputSchema>;
export type FinancialResult = z.infer<typeof FinancialResultSchema>;
export type EvaluationResult = z.infer<typeof EvaluationResultSchema>;
export type InversePricingResult = Extract<EvaluationResult, { analysisType: "INVERSE_PRICING" }>;
export type EvaluationEnvelope = z.infer<typeof EvaluationEnvelopeSchema>;
export type SaveRequest = z.infer<typeof SaveRequestSchema>;
export type HistoryResponse = z.infer<typeof HistoryResponseSchema>;
export type ExperimentSummary = z.infer<typeof ExperimentSummarySchema>;
export type ExperimentRecord = z.infer<typeof ExperimentRecordSchema>;
