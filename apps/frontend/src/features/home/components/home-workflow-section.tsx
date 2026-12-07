"use client";

import { useState } from "react";
import Link from "next/link";
import { HOME_STUDIO_REFERENCE } from "../model/home-studio-data";
import { LIVING_FIXED_PARAMS } from "../model/home-living-scenarios";
import { useHomeHeroLocale } from "./home-hero-locale";
import { useHomeMotion } from "./home-motion-context";
import styles from "./home-workflow-section.module.css";

const decisionModes = [
  { index: "01", th: "วิเคราะห์", en: "Analysis" },
  { index: "02", th: "เปรียบเทียบ", en: "Comparison" },
  { index: "03", th: "ความเป็นไปได้", en: "Feasibility" },
  { index: "04", th: "หาราคาขั้นต่ำ", en: "Inverse price" },
  { index: "05", th: "ความอ่อนไหว", en: "Sensitivity" },
] as const;

type WorkflowWindow = "products" | "decision" | "reports";

const windowCopy = {
  products: {
    th: { title: "เริ่มจากข้อมูลสินค้าที่ทราบ", body: "ตรวจค่าตั้งต้นก่อนส่งไปวิเคราะห์ใน Decision Lab", eyebrow: "01 / PRODUCTS", link: "เปิดรายการสินค้า" },
    en: { title: "Start with known product inputs", body: "Review the supplied values before using them in Decision Lab.", eyebrow: "01 / PRODUCTS", link: "Open Products" },
    href: "/products",
  },
  decision: {
    th: { title: "ทบทวนทางเลือกตามสมมติฐาน", body: "เลือกโหมดให้ตรงคำถาม แล้วตรวจผลคำนวณและข้อจำกัดของข้อมูล", eyebrow: "02 / DECISION LAB", link: "เปิด Decision Lab" },
    en: { title: "Review choices under stated assumptions", body: "Choose the analysis that fits the question and review its limits.", eyebrow: "02 / DECISION LAB", link: "Open Decision Lab" },
    href: "/decision-lab",
  },
  reports: {
    th: { title: "บันทึกผลเพื่อกลับมาทบทวน", body: "เปิดประวัติ ดู snapshot ที่บันทึก และนำข้อมูลตั้งต้นไปใช้กับร่างใหม่", eyebrow: "03 / REPORTS", link: "เปิดรายงาน" },
    en: { title: "Save a result and return to it", body: "Review saved snapshots and reuse their original inputs in a new draft.", eyebrow: "03 / REPORTS", link: "Open Reports" },
    href: "/reports",
  },
} as const;

const windowLabels: Record<WorkflowWindow, { th: string; en: string }> = {
  products: { th: "สินค้า", en: "Products" },
  decision: { th: "Decision Lab", en: "Decision Lab" },
  reports: { th: "รายงาน", en: "Reports" },
};

const WORKFLOW_IMAGE_SRC = "/media/home/workflow-studio.webp";

export function HomeWorkflowSection() {
  const [activeWindow, setActiveWindow] = useState<WorkflowWindow>("products");
  const [workflowImgFailed, setWorkflowImgFailed] = useState(false);
  const { locale } = useHomeHeroLocale();
  const { manualPaused, toggleManualPaused } = useHomeMotion();
  const isTh = locale === "th";
  const baseline = HOME_STUDIO_REFERENCE.baseline.scenario;
  const promotion = HOME_STUDIO_REFERENCE.promotion.scenario;
  const activeCopy = windowCopy[activeWindow][isTh ? "th" : "en"];
  const selectionLabel = isTh ? windowLabels[activeWindow].th : windowLabels[activeWindow].en;

  return (
    <>
      <section id="product-journey" aria-labelledby="workflow-title" className="bg-[var(--px-surface)] text-[var(--px-ink)]">
        <div className="mx-auto max-w-[1360px] px-[clamp(16px,5vw,76px)] pt-[clamp(44px,7vw,84px)]">
          <div className="mb-8 max-w-3xl">
            <p className="font-mono text-[11px] uppercase tracking-[0.13em] text-[var(--px-active-text)]">05 / {isTh ? "เส้นทางการทำงาน" : "Product journey"}</p>
            <h2 id="workflow-title" className="mt-3 text-[clamp(2rem,3.6vw,3.8rem)] font-semibold leading-[1.2] tracking-[-0.035em]">
              {isTh ? "จากข้อมูลสินค้า สู่การทบทวนทางเลือก" : "From product inputs to reviewed decisions"}
            </h2>
            <p className="mt-4 max-w-2xl text-sm leading-7 text-[var(--px-text)] sm:text-base">
              {isTh
                ? "ใช้ค่าที่ทราบ ระบุสมมติฐานให้ชัด แล้วเปิดผลที่บันทึกไว้เพื่อตรวจสอบหรือเริ่มกรณีใหม่"
                : "Start with known inputs, identify assumptions, and reopen saved results to review or begin another case."}
            </p>
          </div>

          <div className={styles.workflowComposition}>
            <div className={styles.workflowStage}>
              <div className={styles.windowSelector} role="group" aria-label={isTh ? "เลือกหน้าต่างซอฟต์แวร์" : "Choose a software window"}>
                {(["products", "decision", "reports"] as const).map((key) => (
                  <button
                    key={key}
                    type="button"
                    data-testid={`h05-select-${key}`}
                    aria-pressed={activeWindow === key}
                    aria-controls="h05-layered-windows"
                    onClick={() => setActiveWindow(key)}
                    className={styles.windowSelectorButton}
                  >
                    {isTh ? windowLabels[key].th : windowLabels[key].en}
                  </button>
                ))}
              </div>

              <figure
                role="img"
                aria-label={isTh
                  ? `ภาพประกอบหน้าต่าง ${selectionLabel} จากข้อมูลสังเคราะห์ ไม่มีการบันทึก`
                  : `Illustrative ${selectionLabel} software window using synthetic values; nothing is saved.`}
                className={styles.windowFigure}
                data-testid="h05-layered-windows"
                id="h05-layered-windows"
              >
                <div
                  className={styles.windowCanvas}
                  aria-hidden="true"
                  data-active-window={activeWindow}
                  data-workflow-media-state={workflowImgFailed ? "css-fallback" : "image"}
                >
                  {!workflowImgFailed && (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={WORKFLOW_IMAGE_SRC}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      width={1536}
                      height={1024}
                      data-testid="h05-workflow-image"
                      onError={() => setWorkflowImgFailed(true)}
                      className={styles.workflowBackdropImg}
                    />
                  )}
                  <div className={`${styles.appWindow} ${styles.productWindow} ${activeWindow === "products" ? styles.activeWindow : ""}`} data-testid="h05-product-window" data-window-active={activeWindow === "products" ? "true" : "false"}>
                    <div className={styles.titlebar}>
                      <span className={styles.titlebarLabel}>PRONEXIA / {isTh ? "สินค้า" : "Products"}</span>
                      <span className={styles.sampleTag}>{isTh ? "ตัวอย่าง" : "SAMPLE"}</span>
                    </div>
                    <div className={styles.windowBody}>
                      <p className={styles.windowEyebrow}>{isTh ? "ข้อมูลสังเคราะห์" : "Synthetic inputs"}</p>
                      <div className={styles.windowHeading}>
                        <span>{isTh ? "ตัวอย่างสินค้า" : "Sample product"}</span>
                        <span className={styles.windowMeta}>{isTh ? "ไม่ใช่ระเบียนจริง" : "Not a real record"}</span>
                      </div>
                      <dl className={styles.productFields}>
                        <div><dt>{isTh ? "ราคาขาย" : "Price"}</dt><dd>฿{baseline.unitPriceThb.toLocaleString("en-US")}</dd></div>
                        <div><dt>{isTh ? "ต้นทุน/ชิ้น" : "Unit cost"}</dt><dd>฿{LIVING_FIXED_PARAMS.unitCostThb.toLocaleString("en-US")}</dd></div>
                        <div><dt>{isTh ? "สต็อก" : "Stock"}</dt><dd>{LIVING_FIXED_PARAMS.availableStock} {isTh ? "ชิ้น" : "units"}</dd></div>
                      </dl>
                    </div>
                  </div>

                  <div className={`${styles.appWindow} ${styles.reportWindow} ${activeWindow === "reports" ? styles.activeWindow : ""}`} data-testid="h05-report-window" data-window-active={activeWindow === "reports" ? "true" : "false"}>
                    <div className={styles.titlebar}>
                      <span className={styles.titlebarLabel}>PRONEXIA / {isTh ? "รายงาน" : "Reports"}</span>
                      <span className={styles.sampleTag}>{isTh ? "ภาพตัวอย่าง" : "PREVIEW"}</span>
                    </div>
                    <div className={styles.windowBody}>
                      <p className={styles.windowEyebrow}>{isTh ? "ตัวอย่าง snapshot" : "Example snapshot"}</p>
                      <p className={styles.reportTitle}>{isTh ? "กรณีโปรโมชัน" : "Promotion case"}</p>
                      <p className={styles.unsavedNote}>{isTh ? "ยังไม่ได้บันทึก · ไม่มีระเบียนรายงานจริง" : "Not saved · no actual report record"}</p>
                      <div className={styles.reportFlow}>
                        <span>01 {isTh ? "บันทึก" : "Save"}</span>
                        <span>02 {isTh ? "ตรวจสอบ" : "Review"}</span>
                        <span>03 {isTh ? "ใช้ข้อมูลซ้ำ" : "Reuse"}</span>
                      </div>
                    </div>
                  </div>

                  <div className={`${styles.appWindow} ${styles.decisionWindow} ${activeWindow === "decision" ? styles.activeWindow : ""}`} data-testid="h05-decision-window" data-window-active={activeWindow === "decision" ? "true" : "false"}>
                    <div className={styles.titlebar}>
                      <span className={styles.titlebarLabel}>PRONEXIA / DECISION LAB · {isTh ? "เปรียบเทียบ" : "COMPARISON"}</span>
                      <span className={styles.sampleTag}>{isTh ? "กรณีสังเคราะห์" : "SYNTHETIC"}</span>
                    </div>
                    <div className={styles.windowBody}>
                      <p className={styles.windowEyebrow}>{isTh ? "ผลลัพธ์ตามสมมติฐาน" : "Results for stated assumptions"}</p>
                      <div className={styles.decisionCases}>
                        <div className={styles.caseColumn}>
                          <span className={styles.caseLabel}>{isTh ? "ฐานเดิม" : "Baseline"}</span>
                          <p className={styles.caseInputs}>฿{baseline.unitPriceThb.toLocaleString("en-US")} × {baseline.salesQuantity}</p>
                          <strong className={styles.caseProfit}>{HOME_STUDIO_REFERENCE.proof.map.baseline.grossProfit}</strong>
                        </div>
                        <div className={styles.caseColumn}>
                          <span className={styles.caseLabel}>{isTh ? "โปรโมชัน" : "Promotion"}</span>
                          <p className={styles.caseInputs}>฿{promotion.unitPriceThb.toLocaleString("en-US")} × {promotion.salesQuantity}</p>
                          <strong className={styles.caseProfit}>{HOME_STUDIO_REFERENCE.proof.map.promotion.grossProfit}</strong>
                        </div>
                      </div>
                      <p className={styles.decisionNote}>
                        {isTh
                          ? `กำไรขั้นต้นเปลี่ยน ${HOME_STUDIO_REFERENCE.proof.map.delta.grossProfit} · จำนวนขายเป็นสมมติฐาน ไม่ใช่การพยากรณ์`
                          : `Gross profit changes by ${HOME_STUDIO_REFERENCE.proof.map.delta.grossProfit} · quantities are assumptions, not forecasts.`}
                      </p>
                    </div>
                  </div>
                </div>
                <figcaption className="sr-only">
                  {isTh
                    ? "หน้าต่างซอฟต์แวร์ประกอบแบบภาพนิ่งจากข้อมูลสังเคราะห์ ไม่มีการโต้ตอบหรือบันทึก"
                    : "Static illustrative software windows with synthetic values; they are not interactive and save no data."}
                </figcaption>
              </figure>

              <p className={styles.syntheticDisclosure} data-testid="h05-synthetic-disclosure">
                {isTh
                  ? "ภาพประกอบและตัวเลขเป็นข้อมูลสังเคราะห์ · รายงานตัวอย่างยังไม่ได้บันทึก"
                  : "Illustration and values are synthetic · the example report has not been saved."}
              </p>
            </div>

            <article className={styles.workflowStory} data-testid="h05-active-story" aria-live="polite" aria-atomic="true">
              <p className={styles.workflowEyebrow}>{activeCopy.eyebrow}</p>
              <h3 className={styles.workflowStoryTitle}>{activeCopy.title}</h3>
              <p className={styles.workflowStoryBody}>{activeCopy.body}</p>
              {activeWindow === "decision" && (
                <ol className={styles.decisionModeList}>
                  {decisionModes.map((mode) => <li key={mode.index}><span>{mode.index}</span>{isTh ? mode.th : mode.en}</li>)}
                </ol>
              )}
              <Link href={windowCopy[activeWindow].href} className={styles.workflowLink}>
                {activeCopy.link} <span aria-hidden="true">↗</span>
              </Link>
            </article>
          </div>
        </div>
      </section>

      <section aria-labelledby="closing-cta-title" className="bg-[var(--px-canvas)] py-[clamp(56px,8vw,88px)] text-[var(--px-ink)]">
        <div className="mx-auto max-w-[1360px] px-[clamp(16px,5vw,76px)]">
          <p className="font-mono text-[11px] uppercase tracking-[0.13em] text-[var(--px-active-text)]">06 / {isTh ? "ตัดสินใจจากข้อมูล" : "Decision, with evidence"}</p>
          <div className="mt-4 grid gap-6 min-[900px]:grid-cols-[minmax(0,1fr)_minmax(15rem,0.55fr)] min-[900px]:items-end">
            <div>
              <h2 id="closing-cta-title" className="max-w-3xl text-[clamp(2rem,3.6vw,3.8rem)] font-semibold leading-[1.2] tracking-[-0.035em]">
                {isTh ? "เห็นผลก่อนเลือกทาง" : "See the result before choosing a path"}
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-7 text-[var(--px-text)]">
                {isTh ? "ทดลองด้วยตัวเลขที่คุณระบุ และตรวจสอบสมมติฐานทุกครั้ง" : "Try the values you provide and review the assumptions each time."}
              </p>
            </div>
            <Link href="/decision-lab" className="inline-flex min-h-12 w-fit items-center justify-center gap-2 rounded-full bg-[var(--px-action)] px-6 py-3 text-sm font-semibold text-[var(--px-on-action)] transition-colors hover:bg-[var(--px-brand-green-hover)] motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--px-focus)]">
              {isTh ? "เปิด Decision Lab" : "Open Decision Lab"} <span aria-hidden="true">↗</span>
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-[var(--px-border)] bg-[var(--px-surface)] py-5 text-xs text-[var(--px-text)]">
        <div className="mx-auto flex max-w-[1360px] flex-col justify-between gap-3 px-[clamp(16px,5vw,76px)] min-[900px]:flex-row min-[900px]:items-center">
          <span className="font-semibold text-[var(--px-ink)]">PRONEXIA — Retail Decision Intelligence</span>
          <span className="max-w-3xl leading-6">
            {isTh
              ? "กำไรขั้นต้นไม่รวมค่าใช้จ่ายดำเนินงาน ภาษี หรือกระแสเงินสด · จำนวนขายเป็นสมมติฐาน ไม่ใช่การพยากรณ์"
              : "Gross profit excludes operating expenses, tax, and cash flow · sales quantities are assumptions, not forecasts."}
          </span>
          <button
            type="button"
            data-testid="home-motion-toggle"
            aria-pressed={manualPaused}
            aria-label={
              manualPaused
                ? isTh
                  ? "เล่นการเคลื่อนไหวอัตโนมัติ"
                  : "Resume automatic motion"
                : isTh
                  ? "พักการเคลื่อนไหวอัตโนมัติ"
                  : "Pause automatic motion"
            }
            onClick={toggleManualPaused}
            className="inline-flex min-h-9 w-fit shrink-0 items-center justify-center gap-1.5 rounded-full border border-[var(--px-control-border)] bg-[var(--px-surface-raised)] px-3.5 py-1.5 text-xs font-semibold text-[var(--px-ink)] transition-colors hover:bg-[var(--px-active-surface)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--px-focus)]"
          >
            {manualPaused
              ? isTh
                ? "เล่นการเคลื่อนไหว"
                : "Resume motion"
              : isTh
                ? "พักการเคลื่อนไหว"
                : "Pause motion"}
          </button>
        </div>
      </footer>
    </>
  );
}
