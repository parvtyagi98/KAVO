import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  FileSpreadsheet,
  FileText,
  Layers,
  Loader2,
  PackageCheck,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useTvarita } from '../context/TvaritaContext';
import { formatCurrency } from '../lib/localization';
import {
  extractInvoiceViaGeminiOrFallback,
  runSampleInvoicePipeline,
  validateStockFilingRows,
  type DisambiguatedStockRow,
  type InvoiceExtractionResult,
} from '../lib/stockFilingAgents';

interface AutoFileStockModalProps {
  open: boolean;
  onClose: () => void;
}

type AgentStage = 'idle' | 'ocr' | 'hsn' | 'guardrail' | 'ready';

export function AutoFileStockModal({ open, onClose }: AutoFileStockModalProps) {
  const { activeSellerStore, aiEngineMode, setAiEngineMode, fileStockFromInvoice } = useTvarita();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [stage, setStage] = useState<AgentStage>('idle');
  const [extraction, setExtraction] = useState<InvoiceExtractionResult | null>(null);
  const [editableRows, setEditableRows] = useState<DisambiguatedStockRow[]>([]);
  const [filing, setFiling] = useState(false);
  const [filedSummary, setFiledSummary] = useState<{
    invoiceNumber: string;
    supplierName: string;
    updatedCount: number;
    createdCount: number;
    reenabledCount: number;
    hashShort: string;
  } | null>(null);

  if (!open || !activeSellerStore) return null;

  const currencyCode = activeSellerStore.currencyCode;

  const resetModalState = () => {
    setStage('idle');
    setExtraction(null);
    setEditableRows([]);
    setFiledSummary(null);
  };

  const handleClose = () => {
    resetModalState();
    onClose();
  };

  const animateThreeAgentStages = async (
    task: () => Promise<InvoiceExtractionResult>
  ) => {
    setFiledSummary(null);
    setStage('ocr');
    await new Promise((r) => window.setTimeout(r, 140));
    const result = await task();
    setAiEngineMode(result.engine);
    setStage('hsn');
    await new Promise((r) => window.setTimeout(r, 150));
    setStage('guardrail');
    await new Promise((r) => window.setTimeout(r, 140));
    setExtraction(result);
    setEditableRows(result.rows);
    setStage('ready');
  };

  const handleFilePicked = (file: File | null | undefined) => {
    if (!file) return;
    void animateThreeAgentStages(() =>
      extractInvoiceViaGeminiOrFallback({
        file,
        existingCatalog: activeSellerStore.menu,
        currencyCode,
      })
    );
  };

  const handleRunSample = (sampleKey: 'sample_pdf_gst' | 'sample_photo_bill') => {
    void animateThreeAgentStages(() =>
      runSampleInvoicePipeline(
        sampleKey,
        activeSellerStore.menu,
        currencyCode,
        aiEngineMode
      )
    );
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFilePicked(file);
  };

  const updateRowAddedQty = (rowId: string, nextVal: string) => {
    const num = Math.max(0, Number(nextVal) || 0);
    setEditableRows((prev) =>
      prev.map((row) =>
        row.rowId === rowId
          ? {
              ...row,
              addedQty: num,
              newTotalStock: Number((row.currentStock + num).toFixed(2)),
            }
          : row
      )
    );
  };

  const updateRowRetailPrice = (rowId: string, nextVal: string) => {
    const num = Math.max(0, Number(nextVal) || 0);
    setEditableRows((prev) =>
      prev.map((row) => (row.rowId === rowId ? { ...row, retailPrice: num } : row))
    );
  };

  const removeRow = (rowId: string) => {
    setEditableRows((prev) => prev.filter((r) => r.rowId !== rowId));
  };

  const liveGuard = validateStockFilingRows(editableRows, currencyCode);

  const handleConfirmFile = async () => {
    if (!extraction || editableRows.length === 0) return;
    setFiling(true);
    try {
      const res = await fileStockFromInvoice(activeSellerStore.id, {
        invoiceNumber: extraction.invoiceNumber,
        supplierName: extraction.supplierName,
        sourceLabel: extraction.sourceLabel,
        rows: editableRows,
      });
      setFiledSummary({
        invoiceNumber: extraction.invoiceNumber,
        supplierName: extraction.supplierName,
        ...res,
      });
    } finally {
      setFiling(false);
    }
  };

  const stepStatus = (step: 'ocr' | 'hsn' | 'guardrail') => {
    const order: Record<AgentStage, number> = {
      idle: 0,
      ocr: 1,
      hsn: 2,
      guardrail: 3,
      ready: 4,
    };
    const stepIdx = step === 'ocr' ? 1 : step === 'hsn' ? 2 : 3;
    const current = order[stage];
    if (current > stepIdx) return 'done';
    if (current === stepIdx) return 'active';
    return 'pending';
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[2px]">
      <div className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
        {/* Modal Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Auto-File Stock from Invoice (Photo &amp; PDF)
              </h2>
              <p className="text-xs text-slate-500">
                {activeSellerStore.storeName} · HSN-anchored SKU matching &amp; wholesale pack conversion ({currencyCode})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                aiEngineMode === 'gemini_live'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : 'border-slate-200 bg-slate-50 text-slate-700'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              {aiEngineMode === 'gemini_live' ? 'Gemini Live AI' : 'Deterministic Engine Active'}
            </span>
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close Auto-File Stock modal"
              className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 hover:bg-slate-50 hover:text-slate-900"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-5 overflow-y-auto bg-slate-50/50 p-6">
          {/* Upload Dropzone + 2 One-Click Sample Invoices */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Drag-and-Drop Photo / PDF Dropzone */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`lg:col-span-7 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-5 text-center transition ${
                dragActive
                  ? 'border-blue-500 bg-blue-50/70'
                  : 'border-slate-300 bg-white hover:border-slate-400 hover:bg-slate-50/60'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,application/pdf"
                className="hidden"
                onChange={(e) => {
                  handleFilePicked(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
              <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700">
                <Upload className="h-5 w-5" />
              </div>
              <p className="mt-2.5 text-sm font-semibold text-slate-900">
                Upload Supplier Bill Photo or PDF Invoice
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Drag &amp; drop or browse · Supports JPG, PNG, WebP photos &amp; PDF GST invoices
              </p>
            </div>

            {/* 2 One-Click Sample Invoice Triggers */}
            <div className="lg:col-span-5 flex flex-col justify-between gap-2.5 rounded-2xl border border-slate-200 bg-white p-4">
              <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Or Test Instantly with Sample Invoices
              </div>
              <button
                type="button"
                disabled={stage !== 'idle' && stage !== 'ready'}
                onClick={() => handleRunSample('sample_pdf_gst')}
                className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-left transition hover:border-blue-300 hover:bg-blue-50/50 disabled:opacity-60"
              >
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-blue-200 bg-blue-50 text-blue-700">
                  <FileText className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900">
                    Sample PDF GST Wholesale Invoice
                  </div>
                  <div className="mt-0.5 text-[11px] leading-snug text-slate-500">
                    4 items · Tests strict HSN split (Fresh Malai Paneer <span className="font-mono">04061000</span> vs Frozen Block Paneer <span className="font-mono">04069000</span> &amp; Wheat vs Multigrain Atta)
                  </div>
                </div>
              </button>

              <button
                type="button"
                disabled={stage !== 'idle' && stage !== 'ready'}
                onClick={() => handleRunSample('sample_photo_bill')}
                className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-left transition hover:border-emerald-300 hover:bg-emerald-50/50 disabled:opacity-60"
              >
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700">
                  <Camera className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900">
                    Sample Scanned Photo Bill
                  </div>
                  <div className="mt-0.5 text-[11px] leading-snug text-slate-500">
                    Wholesale pack units · Converts 2 crates (48 pcs), 1 sack (25 kg), 2 darjan (24 pcs), 1 peti (24 pcs)
                  </div>
                </div>
              </button>
            </div>
          </div>

          {/* Compact 3-Agent Pipeline Progress Strip */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {(
              [
                {
                  id: 'ocr' as const,
                  num: '1',
                  label: 'Photo / PDF OCR',
                  sub: 'Gemini Vision + Document Parser',
                },
                {
                  id: 'hsn' as const,
                  num: '2',
                  label: 'HSN & Unit Match',
                  sub: 'Strict HSN Split + Pack Multiplier',
                },
                {
                  id: 'guardrail' as const,
                  num: '3',
                  label: 'Stock Guardrail',
                  sub: 'Anti-Merge & SHA-256 Sync Check',
                },
              ] as const
            ).map((step) => {
              const st = stepStatus(step.id);
              return (
                <div
                  key={step.id}
                  className={`flex items-center gap-3 rounded-xl border px-3.5 py-2.5 text-xs transition ${
                    st === 'done'
                      ? 'border-emerald-200 bg-emerald-50/70 text-emerald-900'
                      : st === 'active'
                      ? 'border-blue-300 bg-blue-50/70 text-blue-900'
                      : 'border-slate-200 bg-white text-slate-500'
                  }`}
                >
                  <div
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-bold ${
                      st === 'done'
                        ? 'bg-emerald-600 text-white'
                        : st === 'active'
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {st === 'done' ? (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    ) : st === 'active' ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      step.num
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-900">{step.label}</div>
                    <div className="truncate text-[11px] text-slate-500">{step.sub}</div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Filing Confirmation Banner */}
          {filedSummary && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
                    <PackageCheck className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-emerald-950">
                      Stock Filed Live Across Seller &amp; Customer Storefronts
                    </h3>
                    <p className="mt-1 text-xs text-emerald-800">
                      Invoice <span className="font-mono font-semibold">{filedSummary.invoiceNumber}</span> ({filedSummary.supplierName}) ·{' '}
                      <strong>{filedSummary.updatedCount}</strong> existing SKU(s) restocked,{' '}
                      <strong>{filedSummary.createdCount}</strong> distinct-HSN new SKU(s) created
                      {filedSummary.reenabledCount > 0
                        ? `, and ${filedSummary.reenabledCount} previously Out-of-Stock item(s) re-enabled`
                        : ''}.
                    </p>
                    <div className="mt-2 inline-flex items-center gap-1.5 rounded-md border border-emerald-300 bg-white px-2.5 py-1 font-mono text-[11px] font-semibold text-emerald-800">
                      <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                      SHA-256 Audit Hash: {filedSummary.hashShort}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={resetModalState}
                    className="rounded-xl border border-emerald-300 bg-white px-3.5 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                  >
                    File Another Invoice
                  </button>
                  <button
                    type="button"
                    onClick={handleClose}
                    className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    Done
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Gemini Diagnostic Banner (no silent fallback) */}
          {extraction?.aiError && !filedSummary && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700">
              <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
              <span>{extraction.aiError}</span>
            </div>
          )}

          {/* Editable Stock Filing Review Table */}
          {extraction && !filedSummary && (
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
              {/* Invoice Summary Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/70 px-4 py-3 text-xs">
                <div className="flex flex-wrap items-center gap-3">
                  <div>
                    <span className="text-slate-500">Supplier: </span>
                    <span className="font-semibold text-slate-900">{extraction.supplierName}</span>
                  </div>
                  <span className="text-slate-300">|</span>
                  <div>
                    <span className="text-slate-500">Invoice: </span>
                    <span className="font-mono font-semibold text-slate-900">
                      {extraction.invoiceNumber}
                    </span>
                  </div>
                  <span className="text-slate-300">|</span>
                  <div className="text-slate-500 truncate max-w-[220px]" title={extraction.sourceLabel}>
                    {extraction.sourceLabel}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-md border border-slate-200 bg-white px-2.5 py-1 font-mono text-[11px] font-semibold text-slate-700">
                    Wholesale Est: {formatCurrency(liveGuard.totalWholesaleValue, currencyCode)}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                    <Layers className="h-3 w-3" />
                    {editableRows.length} SKU Row{editableRows.length === 1 ? '' : 's'}
                  </span>
                </div>
              </div>

              {liveGuard.warnings.length > 0 && (
                <div className="border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-800">
                  <div className="flex items-center gap-2 font-semibold">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    <span>{liveGuard.warnings[0]}</span>
                  </div>
                </div>
              )}

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/40 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      <th className="px-4 py-3">Item Name &amp; Pack Conversion</th>
                      <th className="px-3 py-3">HSN Code</th>
                      <th className="px-3 py-3">Match Status</th>
                      <th className="px-3 py-3 text-right">Current Stock</th>
                      <th className="px-3 py-3 text-right">+Added Qty</th>
                      <th className="px-3 py-3 text-right">New Total</th>
                      <th className="px-3 py-3 text-right">Retail Price ({currencyCode})</th>
                      <th className="px-3 py-3 text-right"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {editableRows.map((row) => (
                      <tr key={row.rowId} className="hover:bg-slate-50/60">
                        <td className="px-4 py-3 align-top">
                          <div className="font-semibold text-slate-900">{row.itemName}</div>
                          <div className="mt-1 flex flex-wrap items-center gap-1.5">
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-600">
                              {row.conversionNote}
                            </span>
                            <span className="text-[11px] text-slate-400">· Unit: {row.retailUnit}</span>
                          </div>
                          {row.collisionNote && (
                            <div className="mt-1.5 inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                              <AlertTriangle className="h-3 w-3 shrink-0" />
                              {row.collisionNote}
                            </div>
                          )}
                        </td>

                        <td className="px-3 py-3 align-top">
                          <span className="inline-block rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[11px] font-bold text-slate-800">
                            {row.hsnCode}
                          </span>
                          <div className="mt-1 text-[10px] text-slate-400">
                            Tax {row.taxPercent}%
                          </div>
                        </td>

                        <td className="px-3 py-3 align-top">
                          {row.matchStatus === 'existing_hsn_match' ? (
                            <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                              <CheckCircle2 className="h-3 w-3 shrink-0" />
                              Existing SKU · HSN Match
                            </span>
                          ) : row.matchStatus === 'separate_sku_distinct_hsn' ? (
                            <span className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                              <AlertTriangle className="h-3 w-3 shrink-0" />
                              Separate SKU · Distinct HSN
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700">
                              New SKU · Distinct HSN
                            </span>
                          )}
                        </td>

                        <td className="px-3 py-3 text-right align-top font-mono">
                          {row.currentStock <= 0 && row.matchStatus === 'existing_hsn_match' ? (
                            <span className="inline-block rounded-md border border-rose-200 bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-700">
                              0 · Out of Stock
                            </span>
                          ) : (
                            <span className="font-semibold text-slate-700">{row.currentStock}</span>
                          )}
                        </td>

                        <td className="px-3 py-3 text-right align-top">
                          <input
                            type="number"
                            min={0}
                            step="any"
                            value={row.addedQty}
                            onChange={(e) => updateRowAddedQty(row.rowId, e.target.value)}
                            aria-label={`Added quantity for ${row.itemName}`}
                            className="w-20 rounded-lg border border-slate-300 bg-white px-2 py-1 text-right font-mono text-xs font-semibold text-slate-900 focus:border-blue-500 focus:outline-none"
                          />
                        </td>

                        <td className="px-3 py-3 text-right align-top">
                          <span className="font-mono text-sm font-bold text-emerald-700">
                            {row.newTotalStock}
                          </span>
                        </td>

                        <td className="px-3 py-3 text-right align-top">
                          <input
                            type="number"
                            min={0}
                            step="any"
                            value={row.retailPrice}
                            onChange={(e) => updateRowRetailPrice(row.rowId, e.target.value)}
                            aria-label={`Retail price for ${row.itemName}`}
                            className="w-24 rounded-lg border border-slate-300 bg-white px-2 py-1 text-right font-mono text-xs font-semibold text-slate-900 focus:border-blue-500 focus:outline-none"
                          />
                        </td>

                        <td className="px-3 py-3 text-right align-top">
                          <button
                            type="button"
                            onClick={() => removeRow(row.rowId)}
                            title="Remove line from filing"
                            className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {stage === 'idle' && !extraction && (
            <div className="rounded-2xl border border-slate-200 bg-white px-5 py-8 text-center">
              <p className="text-xs font-medium text-slate-600">
                Upload any distributor bill photo or GST PDF—or click a Sample Invoice above—to extract items, verify HSN disambiguation, and update stock across Seller &amp; Customer storefronts in one click.
              </p>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-white px-6 py-4">
          <div className="text-xs text-slate-500">
            Same HSN restocks existing SKU · Different HSN strictly creates an independent SKU
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleClose}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!extraction || editableRows.length === 0 || filing || Boolean(filedSummary)}
              onClick={() => void handleConfirmFile()}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {filing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <PackageCheck className="h-4 w-4" />
              )}
              {filing ? 'Filing into Store Stock…' : 'Confirm & File into Store Stock'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
