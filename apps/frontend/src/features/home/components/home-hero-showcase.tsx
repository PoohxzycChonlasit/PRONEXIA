"use client";

import { useState, type FormEvent, type KeyboardEvent } from "react";
import Link from "next/link";
import type { EvaluationInput } from "@pronexia/contracts";
import {
  ComparisonVarianceChart,
  FinancialCompositionBar,
  PriceIntervalVisualizer,
  QuantityBoundsVisualizer,
  SensitivityNumericChart,
} from "../../../components/ds/FinancialCharts";
import { MaterialSurface } from "../../../components/material";
import { useEvaluationLifecycle } from "../../../hooks/useEvaluationLifecycle";
import {
  formatFeasibilityBounds,
  formatFeasibilityStatus,
  formatPercentagePoints,
  formatRatioPercent,
  formatSatangToThb,
  parseSignedThbToSatangString,
  parseThbToSatangString,
} from "../../../lib/format";
import styles from "./home-hero.module.css";

type ShowcaseMode = "ANALYSIS" | "COMPARISON" | "FEASIBILITY" | "INVERSE_PRICING" | "SENSITIVITY";
type ResultTone = "positive" | "negative" | "neutral" | "unknown";

const MODES: readonly { key: ShowcaseMode; label: string }[] = [
  { key: "ANALYSIS", label: "วิเคราะห์" },
  { key: "COMPARISON", label: "เปรียบเทียบ" },
  { key: "FEASIBILITY", label: "เป้าหมาย" },
  { key: "INVERSE_PRICING", label: "หาราคา" },
  { key: "SENSITIVITY", label: "ความอ่อนไหว" },
];

const DEFAULTS = {
  price: "2000",
  cost: "1300",
  qty: "100",
  stock: "150",
  promoPrice: "1800",
  promoQty: "120",
  targetProfit: "70000",
  sweep: "1600, 1800, 2000, 2200, 2400",
};

function toneForAmount(satang: string | null): ResultTone {
  if (satang === null) return "unknown";
  const value = BigInt(satang);
  return value > 0n ? "positive" : value < 0n ? "negative" : "neutral";
}

export function HomeHeroShowcase({ onClose }: { onClose: () => void }) {
  const [mode, setMode] = useState<ShowcaseMode>("ANALYSIS");
  const [price, setPrice] = useState(DEFAULTS.price);
  const [cost, setCost] = useState(DEFAULTS.cost);
  const [qty, setQty] = useState(DEFAULTS.qty);
  const [stock, setStock] = useState(DEFAULTS.stock);
  const [promoPrice, setPromoPrice] = useState(DEFAULTS.promoPrice);
  const [promoQty, setPromoQty] = useState(DEFAULTS.promoQty);
  const [targetProfit, setTargetProfit] = useState(DEFAULTS.targetProfit);
  const [sweep, setSweep] = useState(DEFAULTS.sweep);

  const { loading, envelope, errorMessage, invalidateDraft, setValidationError, evaluate } =
    useEvaluationLifecycle(null);

  function resetDemo() {
    setPrice(DEFAULTS.price);
    setCost(DEFAULTS.cost);
    setQty(DEFAULTS.qty);
    setStock(DEFAULTS.stock);
    setPromoPrice(DEFAULTS.promoPrice);
    setPromoQty(DEFAULTS.promoQty);
    setTargetProfit(DEFAULTS.targetProfit);
    setSweep(DEFAULTS.sweep);
    invalidateDraft();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      onClose();
    }
  }

  async function handleRun(event: FormEvent) {
    event.preventDefault();
    const priceSatang = parseThbToSatangString(price);
    const costSatang = cost.trim() === "" ? null : parseThbToSatangString(cost);
    if (priceSatang === null && mode !== "INVERSE_PRICING") {
      setValidationError("ราคาขายต้องเป็นจำนวนเงินบาทไม่ติดลบ (ทศนิยมไม่เกิน 2 ตำแหน่ง)");
      return;
    }
    if (cost.trim() !== "" && costSatang === null) {
      setValidationError("ต้นทุนต้องเป็นจำนวนเงินบาทไม่ติดลบ หรือเว้นว่างเมื่อไม่ทราบ");
      return;
    }
    if (!/^\d+$/.test(qty.trim())) {
      setValidationError("จำนวนขายต้องเป็นจำนวนเต็มตั้งแต่ 0 ขึ้นไป");
      return;
    }
    const qtyNum = Number(qty.trim());
    const stockNum = stock.trim() === "" ? null : /^\d+$/.test(stock.trim()) ? Number(stock.trim()) : -1;
    if (stockNum === -1) {
      setValidationError("สต็อกต้องเป็นจำนวนเต็มตั้งแต่ 0 ขึ้นไป หรือเว้นว่าง");
      return;
    }

    const baseCtx = {
      currency: "THB" as const,
      taxBasis: "EX_VAT" as const,
      horizonDays: 30,
      productLabel: "Classic Cotton T-Shirt (Synthetic Demo)",
      source: "DEMO" as const,
      quantityEvidence: "ASSUMPTION" as const,
    };

    let payload: EvaluationInput;
    if (mode === "ANALYSIS") {
      payload = {
        analysisType: "ANALYSIS",
        context: baseCtx,
        unitPriceSatang: priceSatang!,
        unitCostSatang: costSatang,
        salesQuantity: qtyNum,
        availableStock: stockNum === null ? null : { units: stockNum, compatible: true },
      };
    } else if (mode === "COMPARISON") {
      const scenPriceSatang = parseThbToSatangString(promoPrice);
      if (scenPriceSatang === null || !/^\d+$/.test(promoQty.trim())) {
        setValidationError("กรุณาตรวจสอบราคาและจำนวนขายของทางเลือก");
        return;
      }
      payload = {
        analysisType: "COMPARISON",
        context: baseCtx,
        baseline: {
          unitPriceSatang: priceSatang!,
          unitCostSatang: costSatang,
          salesQuantity: qtyNum,
          availableStock: stockNum === null ? null : { units: stockNum, compatible: true },
        },
        scenario: {
          pricing: { type: "DIRECT", unitPriceSatang: scenPriceSatang },
          unitCostSatang: costSatang,
          salesQuantity: Number(promoQty.trim()),
          availableStock: stockNum === null ? null : { units: stockNum, compatible: true },
        },
      };
    } else if (mode === "FEASIBILITY") {
      const targetSatang = targetProfit.trim() === "" ? null : parseSignedThbToSatangString(targetProfit);
      if (targetProfit.trim() !== "" && targetSatang === null) {
        setValidationError("เป้ากำไรขั้นต้นต้องเป็นจำนวนเงินบาท (ใส่ค่าติดลบได้)");
        return;
      }
      payload = {
        analysisType: "FEASIBILITY",
        context: baseCtx,
        unitPriceSatang: priceSatang!,
        unitCostSatang: costSatang,
        availableStock: stockNum,
        stockConstraint: stockNum === null ? "UNKNOWN" : "APPLICABLE",
        minimumRevenueSatang: null,
        minimumGrossProfitSatang: targetSatang,
      };
    } else if (mode === "INVERSE_PRICING") {
      const targetSatang = targetProfit.trim() === "" ? null : parseSignedThbToSatangString(targetProfit);
      if (targetProfit.trim() !== "" && targetSatang === null) {
        setValidationError("เป้ากำไรขั้นต้นต้องเป็นจำนวนเงินบาท (ใส่ค่าติดลบได้)");
        return;
      }
      payload = {
        analysisType: "INVERSE_PRICING",
        context: baseCtx,
        salesQuantity: qtyNum,
        unitCostSatang: costSatang,
        minimumGrossProfitSatang: targetSatang,
        minimumUnitPriceSatang: null,
        maximumUnitPriceSatang: null,
      };
    } else {
      if (costSatang === null) {
        setValidationError("โหมดความอ่อนไหวต้องระบุต้นทุนต่อชิ้น");
        return;
      }
      const parts = sweep.split(",").map((value) => value.trim()).filter(Boolean);
      const parsedSweep = parts.map((value) => parseThbToSatangString(value));
      if (parsedSweep.length < 3 || parsedSweep.length > 21 || parsedSweep.some((value) => value === null)) {
        setValidationError("กรุณาระบุจุดทดสอบราคา 3–21 ค่า คั่นด้วยเครื่องหมายจุลภาค (,)");
        return;
      }
      const targetSatang = targetProfit.trim() === "" ? null : parseSignedThbToSatangString(targetProfit);
      if (targetProfit.trim() !== "" && targetSatang === null) {
        setValidationError("เป้ากำไรขั้นต้นต้องเป็นจำนวนเงินบาท (ใส่ค่าติดลบได้)");
        return;
      }
      payload = {
        analysisType: "SENSITIVITY",
        context: baseCtx,
        baseline: {
          unitPriceSatang: priceSatang!,
          unitCostSatang: costSatang,
          salesQuantity: qtyNum,
          availableStock: stockNum === null ? null : { units: stockNum, compatible: true },
        },
        sweep: {
          axis: "UNIT_PRICE",
          valuesSatang: parsedSweep as string[],
        },
        minimumGrossProfitSatang: targetSatang,
      };
    }

    await evaluate(payload);
  }

  const res = envelope?.resultSnapshot.analysisType === mode ? envelope.resultSnapshot : null;
  const sensitivityNoTarget = res?.analysisType === "SENSITIVITY" &&
    res.points.length > 0 &&
    res.points.every((point) => point.targetStatus === "NOT_SELECTED");
  const onModeChange = (nextMode: ShowcaseMode) => {
    setMode(nextMode);
    invalidateDraft();
  };

  return (
    <MaterialSurface
      as="section"
      variant="clear-glass"
      radius="lg"
      aria-labelledby="home-hero-showcase-title"
      aria-busy={loading}
      data-testid="home-hero-showcase"
      className={`pxMaterialScope ${styles.showcaseSurface}`}
      onKeyDown={handleKeyDown}
    >
      <header className={styles.showcaseHeader}>
        <div>
          <p className={styles.showcaseEyebrow}>DECISION LAB · SYNTHETIC DEMO</p>
          <h2 id="home-hero-showcase-title" className={styles.showcaseTitle}>ทดลองวิเคราะห์จากสมมติฐาน</h2>
          <p className={styles.showcaseIntro}>คำนวณผ่าน PRONEXIA Engine · ไม่บันทึกลงฐานข้อมูล</p>
        </div>
        <div className={styles.showcaseHeaderActions}>
          <button type="button" onClick={resetDemo} className={styles.showcaseRaisedControl}>
            รีเซ็ต
          </button>
          <Link href="/decision-lab" className={styles.showcaseLink}>เปิด Decision Lab</Link>
          <button
            type="button"
            onClick={onClose}
            className={styles.showcaseClose}
            aria-label="ปิดตัวอย่างการวิเคราะห์"
          >
            ปิด
          </button>
        </div>
      </header>

      <div className={styles.showcaseLayout}>
        <nav className={styles.showcaseModeRail} aria-label="เลือกโหมดทดลองหน้าแรก">
          {MODES.map((item) => (
            <button
              key={item.key}
              type="button"
              aria-pressed={mode === item.key}
              onClick={() => onModeChange(item.key)}
              className={styles.showcaseModeButton}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <MaterialSurface
          as="form"
          variant="satin-ceramic"
          radius="md"
          onSubmit={handleRun}
          className={styles.showcaseForm}
        >
          <h3 className={styles.showcaseSectionTitle}>สมมติฐาน</h3>
          <div className={styles.showcaseFields}>
            {mode !== "INVERSE_PRICING" && (
              <label className={styles.showcaseField}>
                <span>ราคาขาย (บาท)</span>
                <input
                  type="text"
                  name="unit-price"
                  autoComplete="off"
                  inputMode="decimal"
                  value={price}
                  onChange={(event) => { setPrice(event.target.value); invalidateDraft(); }}
                  className={styles.showcaseInput}
                />
              </label>
            )}
            <label className={styles.showcaseField}>
              <span>ต้นทุน (บาท)</span>
              <input
                type="text"
                name="unit-cost"
                autoComplete="off"
                inputMode="decimal"
                value={cost}
                onChange={(event) => { setCost(event.target.value); invalidateDraft(); }}
                className={styles.showcaseInput}
              />
            </label>
            {mode !== "FEASIBILITY" && (
              <label className={styles.showcaseField}>
                <span>จำนวนขาย (ชิ้น)</span>
                <input
                  type="text"
                  name="sales-quantity"
                  autoComplete="off"
                  inputMode="numeric"
                  value={qty}
                  onChange={(event) => { setQty(event.target.value); invalidateDraft(); }}
                  className={styles.showcaseInput}
                />
              </label>
            )}
            {(mode === "ANALYSIS" || mode === "FEASIBILITY") && (
              <label className={styles.showcaseField}>
                <span>สต็อก (ชิ้น)</span>
                <input
                  type="text"
                  name="available-stock"
                  autoComplete="off"
                  inputMode="numeric"
                  value={stock}
                  onChange={(event) => { setStock(event.target.value); invalidateDraft(); }}
                  className={styles.showcaseInput}
                />
              </label>
            )}
            {mode === "COMPARISON" && (
              <>
                <label className={styles.showcaseField}>
                  <span>ราคาทางเลือก (บาท)</span>
                  <input
                    type="text"
                    name="scenario-price"
                    autoComplete="off"
                    inputMode="decimal"
                    value={promoPrice}
                    onChange={(event) => { setPromoPrice(event.target.value); invalidateDraft(); }}
                    className={styles.showcaseInput}
                  />
                </label>
                <label className={styles.showcaseField}>
                  <span>จำนวนทางเลือก (ชิ้น)</span>
                  <input
                    type="text"
                    name="scenario-quantity"
                    autoComplete="off"
                    inputMode="numeric"
                    value={promoQty}
                    onChange={(event) => { setPromoQty(event.target.value); invalidateDraft(); }}
                    className={styles.showcaseInput}
                  />
                </label>
              </>
            )}
            {(mode === "FEASIBILITY" || mode === "INVERSE_PRICING" || mode === "SENSITIVITY") && (
              <label className={styles.showcaseField}>
                <span>เป้ากำไรขั้นต้น (บาท)</span>
                <input
                  type="text"
                  name="target-gross-profit"
                  autoComplete="off"
                  inputMode="decimal"
                  value={targetProfit}
                  onChange={(event) => { setTargetProfit(event.target.value); invalidateDraft(); }}
                  className={styles.showcaseInput}
                />
              </label>
            )}
            {mode === "SENSITIVITY" && (
              <label className={`${styles.showcaseField} ${styles.showcaseFieldWide}`}>
                <span>จุดทดสอบราคา (คั่นด้วย ,)</span>
                <input
                  type="text"
                  name="sensitivity-prices"
                  autoComplete="off"
                  value={sweep}
                  onChange={(event) => { setSweep(event.target.value); invalidateDraft(); }}
                  className={styles.showcaseInput}
                />
              </label>
            )}
          </div>

          {errorMessage && <p role="alert" className={styles.showcaseError}>{errorMessage}</p>}
          <button type="submit" disabled={loading} aria-busy={loading} className={styles.showcaseRunButton}>
            {loading ? "กำลังคำนวณ…" : "คำนวณจริง"}
          </button>
        </MaterialSurface>

        <MaterialSurface variant="pearl-ceramic" radius="md" className={styles.showcaseResults}>
          <h3 className={styles.showcaseSectionTitle}>ผลจากการคำนวณ</h3>
          {!res ? (
            <p className={styles.showcaseEmpty} role="status" aria-live="polite">
              กด “คำนวณจริง” เพื่อส่งสมมติฐานนี้ไปยัง Engine ผลลัพธ์จะปรากฏเมื่อการคำนวณสำเร็จ
            </p>
          ) : (
            <div aria-live="polite" className={styles.showcaseResultContent}>
              {res.analysisType === "ANALYSIS" ? (
                <>
                  <dl className={styles.showcaseMetrics} data-testid="hero-demo-result">
                    <div><dt>รายได้</dt><dd data-tone="positive">{formatSatangToThb(res.result.revenueSatang)}</dd></div>
                    <div><dt>ต้นทุนขาย</dt><dd data-tone={toneForAmount(res.result.cogsSatang)}>{res.result.cogsSatang === null ? "ไม่ทราบ" : formatSatangToThb(res.result.cogsSatang)}</dd></div>
                    <div><dt>กำไรขั้นต้น</dt><dd data-testid="hero-demo-gross-profit-value" data-tone={toneForAmount(res.result.grossProfitSatang)}>{res.result.grossProfitSatang === null ? "ไม่ทราบ" : formatSatangToThb(res.result.grossProfitSatang)}</dd></div>
                    <div><dt>อัตรากำไร</dt><dd data-tone={res.result.grossMargin === null ? "unknown" : "neutral"}>{res.result.grossMargin === null ? "คำนวณไม่ได้" : formatRatioPercent(res.result.grossMargin)}</dd></div>
                  </dl>
                  <FinancialCompositionBar result={res.result} testId="hero-demo-analysis-chart" />
                </>
              ) : res.analysisType === "COMPARISON" ? (
                <>
                  <dl className={styles.showcaseMetrics} data-testid="hero-demo-result">
                    <div><dt>Δ รายได้</dt><dd data-tone={toneForAmount(res.delta.revenueSatang)}>{formatSatangToThb(res.delta.revenueSatang)}</dd></div>
                    <div><dt>Δ กำไรขั้นต้น</dt><dd data-testid="hero-demo-gross-profit-delta" data-tone={toneForAmount(res.delta.grossProfitSatang)}>{res.delta.grossProfitSatang === null ? "ไม่ทราบ" : formatSatangToThb(res.delta.grossProfitSatang)}</dd></div>
                    <div><dt>Δ อัตรากำไร</dt><dd data-tone={res.delta.grossMarginPercentagePoints === null ? "unknown" : "neutral"}>{res.delta.grossMarginPercentagePoints === null ? "คำนวณไม่ได้" : formatPercentagePoints(res.delta.grossMarginPercentagePoints)}</dd></div>
                  </dl>
                  <ComparisonVarianceChart result={res} testId="hero-demo-comparison-chart" />
                </>
              ) : res.analysisType === "FEASIBILITY" ? (
                <>
                  <div className={styles.showcaseStatus} data-testid="hero-demo-result">
                    <strong data-tone={res.status === "FEASIBLE" ? "positive" : res.status === "INFEASIBLE" ? "negative" : "neutral"}>{formatFeasibilityStatus(res)}</strong>
                    <span>{formatFeasibilityBounds(res)}</span>
                  </div>
                  <QuantityBoundsVisualizer result={res} testId="hero-demo-feasibility-chart" />
                </>
              ) : res.analysisType === "INVERSE_PRICING" ? (
                <>
                  <dl className={styles.showcaseMetrics} data-testid="hero-demo-result">
                    <div><dt>ราคาขั้นต่ำที่ระบบรองรับ</dt><dd data-tone={res.recommendedUnitPriceSatang === null ? "neutral" : "positive"}>{res.recommendedUnitPriceSatang === null ? "ไม่มีราคาตามกรอบ" : formatSatangToThb(res.recommendedUnitPriceSatang)}</dd></div>
                    <div><dt>กำไรสูงกว่าเป้า</dt><dd data-tone={toneForAmount(res.grossProfitSurplusSatang)}>{res.grossProfitSurplusSatang === null ? "ไม่ทราบ" : formatSatangToThb(res.grossProfitSurplusSatang)}</dd></div>
                  </dl>
                  <PriceIntervalVisualizer result={res} testId="hero-demo-inverse-chart" />
                </>
              ) : (
                <>
                  <dl className={styles.showcaseMetrics} data-testid="hero-demo-result">
                    <div><dt>จุดทดสอบ</dt><dd data-tone="neutral">{res.points.length} จุด</dd></div>
                    <div><dt>กำไรฐาน</dt><dd data-tone={toneForAmount(res.baseline.grossProfitSatang)}>{res.baseline.grossProfitSatang === null ? "ไม่ทราบ" : formatSatangToThb(res.baseline.grossProfitSatang)}</dd></div>
                    <div><dt>สถานะเป้าหมาย</dt><dd data-testid="hero-demo-sensitivity-target-status" data-tone={sensitivityNoTarget ? "neutral" : "positive"}>{sensitivityNoTarget ? "ไม่ระบุเป้า" : `${res.points.filter((point) => point.targetStatus === "MET").length}/${res.points.length}`}</dd></div>
                  </dl>
                  <SensitivityNumericChart result={res} testId="hero-demo-sensitivity-chart" />
                  <p className={styles.showcaseLimitation}>จุดทดสอบเป็นการเปลี่ยนตัวแปรตามที่ระบุ ไม่ใช่เส้นอุปสงค์หรือการพยากรณ์</p>
                </>
              )}
            </div>
          )}
        </MaterialSurface>
      </div>
    </MaterialSurface>
  );
}
