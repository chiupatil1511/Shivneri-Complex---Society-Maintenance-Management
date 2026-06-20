/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { QRCodeSVG } from "qrcode.react";
import {
  LogOut,
  TrendingDown,
  Clock,
  CheckCircle,
  AlertCircle,
  QrCode,
  Download,
  Share2,
  Phone,
  ArrowRight,
  UploadCloud,
  Copy,
  Check,
  Smartphone,
  Info,
  CalendarDays,
  Zap,
  Droplet,
  Wrench,
  Coins,
  TrendingUp,
  FileSpreadsheet
} from "lucide-react";
import { Flat, Invoice, NotificationLog, SocietyConfig, UtilityBill } from "../types";
import { downloadReceipt } from "./ReceiptDownloader";

interface ResidentDashboardProps {
  flat: Flat;
  invoices: Invoice[];
  notifications: NotificationLog[];
  societyConfig: SocietyConfig;
  utilityBills: UtilityBill[];
  onLogout: () => void;
  onPaymentSubmitted: () => void; // refresh state
}

export default function ResidentDashboard({
  flat,
  invoices,
  notifications,
  societyConfig,
  utilityBills,
  onLogout,
  onPaymentSubmitted,
}: ResidentDashboardProps) {
  // Filters invoice history for this resident
  const residentInvoices = invoices
    .filter((inv) => inv.flatId === flat.id)
    .sort((a, b) => b.dueDate.localeCompare(a.dueDate)); // Newest first

  // Outstanding calculations
  const unpaidInvoices = residentInvoices.filter((inv) => inv.status === "UNPAID");
  const outstandingSum = unpaidInvoices.reduce((acc, curr) => acc + curr.amount, 0);

  // Active payments state
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [selectedProofUrl, setSelectedProofUrl] = useState<string | null>(null);

  // Local states for utilities filtering
  const [selectedMonth, setSelectedMonth] = useState("All Months");
  const [selectedType, setSelectedType] = useState<"All" | "Electricity" | "Motor" | "Water">("All");
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [transactionRef, setTransactionRef] = useState("");
  const [screenshotBase64, setScreenshotBase64] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState(false);
  const [payError, setPayError] = useState("");
  const [paySuccess, setPaySuccess] = useState(false);
  const [utilityViewMode, setUtilityViewMode] = useState<"standard" | "monthly">("monthly");

  // Dynamic UPI URL generator
  const getUpiUrl = (invoice: Invoice) => {
    const rawNote = `Maintenance Wing ${flat.wing} Flat ${flat.flatNo} ${invoice.month}`;
    // Precise UPI scheme standard: upi://pay?pa={vpa}&pn={name}&am={amount}&tr={id}&tn={note}
    const params = new URLSearchParams({
      pa: societyConfig.vpa,
      pn: societyConfig.name,
      am: invoice.amount.toString(),
      tr: invoice.id,
      tn: rawNote,
    });
    return `upi://pay?${params.toString()}`;
  };

  const handleCopyUpiLink = (invoice: Invoice) => {
    const url = getUpiUrl(invoice);
    navigator.clipboard.writeText(url);
    setCopiedUpi(true);
    setTimeout(() => setCopiedUpi(false), 2000);
  };

  // Convert uploaded image file to base64
  const handleScreenshotChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 8 * 1024 * 1024) {
      setPayError("The screenshot image size must be less than 8MB.");
      return;
    }

    const reader = new FileReader();
    reader.onloadstart = () => setUploadProgress(true);
    reader.onload = () => {
      setScreenshotBase64(reader.result as string);
      setUploadProgress(false);
    };
    reader.readAsDataURL(file);
  };

  const handlePaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPayError("");

    if (!selectedInvoice) return;
    if (!transactionRef.trim()) {
      setPayError("Please enter the 12-digit transaction reference number.");
      return;
    }

    try {
      const res = await fetch("/api/pay/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          invoiceId: selectedInvoice.id,
          transactionRef: transactionRef.trim(),
          screenshotUrl: screenshotBase64,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setPayError(data.error || "Failed to submit transaction.");
      } else {
        setPaySuccess(true);
        setTimeout(() => {
          setSelectedInvoice(null);
          setPaySuccess(false);
          setTransactionRef("");
          setScreenshotBase64(null);
          onPaymentSubmitted(); // refresh application state
        }, 3000);
      }
    } catch (err) {
      setPayError("Network connection interrupted. Please try again.");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans pb-16">
      {/* Top Mobile Bar */}
      <nav className="sticky top-0 z-10 bg-white border-b border-slate-100 px-4 py-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="bg-emerald-100 text-emerald-800 rounded-xl p-2.5 font-bold text-xs tracking-wider">
              {flat.id}
            </div>
            <div>
              <h1 className="text-base font-bold text-slate-950 truncate max-w-[200px] sm:max-w-xs">
                {flat.residentName}
              </h1>
              <span className="text-xs font-semibold text-slate-400">Shivneri Complex</span>
            </div>
          </div>
          <button
            onClick={onLogout}
            className="flex items-center justify-center h-10 w-10 sm:h-auto sm:w-auto sm:gap-2 sm:px-4 sm:py-2.5 rounded-xl border border-slate-100 bg-slate-50 hover:bg-slate-100 text-slate-600 sm:text-sm font-semibold transition"
          >
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </nav>

      {/* Main Container */}
      <main className="max-w-3xl mx-auto px-4 mt-6 space-y-6">
        {/* Dynamic Outstanding Balance Banner */}
        <div className="relative overflow-hidden rounded-3xl bg-white border border-slate-100 shadow-sm shadow-slate-100/50 p-6">
          <div className="absolute top-0 right-0 h-32 w-32 bg-slate-50 rounded-full translate-x-12 -translate-y-12 -z-0" />
          
          <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div className="space-y-2">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-widest block">
                Outstanding Balance
              </span>
              
              {outstandingSum === 0 ? (
                <div>
                  <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 flex items-center gap-2">
                    <CheckCircle className="h-7 w-7 text-emerald-500 shrink-0" />
                    All Paid Up
                  </div>
                  <p className="text-sm text-slate-500 font-medium mt-1">
                    Outstanding balance is clear. All maintenance cleared!
                  </p>
                </div>
              ) : (
                <div>
                  <div className="text-3xl sm:text-4xl font-extrabold text-rose-600">
                    ₹{outstandingSum.toLocaleString("en-IN")}
                  </div>
                  <p className="text-sm text-rose-500 font-semibold flex items-center gap-1.5 mt-1">
                    <AlertCircle className="h-4 w-4" />
                    Pending invoices require direct UPI settlement.
                  </p>
                </div>
              )}
            </div>

            {outstandingSum > 0 && (
              <button
                onClick={() => setSelectedInvoice(unpaidInvoices[0])}
                className="inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm shadow-md shadow-emerald-100 transition group"
              >
                Pay Current Month Maintenance
                <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </button>
            )}
          </div>
        </div>

        {/* Ledger View Title */}
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2">
              <CalendarDays className="h-5 w-5 text-slate-700" />
              <h2 className="text-lg font-extrabold text-slate-900">
                Payment History (FY 2026-27)
              </h2>
            </div>
            <span className="text-xs font-mono font-bold bg-slate-100 text-slate-600 px-2.5 py-1 rounded-full">
              {residentInvoices.length} billing periods
            </span>
          </div>

          {/* Ledger Stack / Table */}
          <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
            {residentInvoices.length === 0 ? (
              <div className="text-center py-12 text-slate-400">
                <Clock className="h-10 w-10 mx-auto mb-2 opacity-50" />
                No invoices generated for this unit yet.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {residentInvoices.map((inv) => {
                  const statusColors = {
                    PAID: "bg-emerald-50 border-emerald-100 text-emerald-700",
                    PENDING: "bg-amber-50 border-amber-100 text-amber-700",
                    UNPAID: "bg-rose-50 border-rose-100 text-rose-700",
                  };

                  const paymentLabels = {
                    PAID: "Paid Approved",
                    PENDING: "Approving Payment",
                    UNPAID: "Pending Payment",
                  };

                  return (
                    <div
                      key={inv.id}
                      className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-5 hover:bg-slate-50/50 transition duration-150 gap-4"
                    >
                      {/* Left: Month details */}
                      <div className="space-y-1">
                        <div className="text-sm font-bold text-slate-900">{inv.month}</div>
                        <div className="text-xs text-slate-400 font-medium">
                          Invoice: {inv.id} • Due on {new Date(inv.dueDate).toLocaleDateString("en-IN", { day: "numeric", month: "long" })}
                        </div>
                      </div>

                      {/* Middle/Right: Sum & Pill Status & Receipt */}
                      <div className="flex items-center justify-between sm:justify-end gap-x-4">
                        <div className="text-right sm:mr-2">
                          <span className="text-base font-extrabold text-slate-900 block">
                            ₹{inv.amount.toLocaleString("en-IN")}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className={`px-3 py-1.5 rounded-xl text-xs font-bold border ${statusColors[inv.status]}`}>
                            {paymentLabels[inv.status]}
                          </span>

                          {inv.status === "PAID" && (
                            <button
                              onClick={() => downloadReceipt(inv, flat.residentName, societyConfig)}
                              title="Download Official Receipt SVG"
                              className="p-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 hover:text-slate-900 transition shadow-sm flex items-center justify-center"
                            >
                              <Download className="h-4 w-4" />
                            </button>
                          )}

                          {inv.status === "UNPAID" && (
                            <button
                              onClick={() => {
                                setPayError("");
                                setPaySuccess(false);
                                setSelectedInvoice(inv);
                              }}
                              className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md shadow-emerald-600/10 transition"
                            >
                              Pay Now
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Society Utilities & Expenses Ledger */}
        <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-sm space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Coins className="h-5 w-5 text-indigo-600" />
                <h2 className="text-lg font-extrabold text-slate-900">
                  Society Utility Expenditures Ledger
                </h2>
              </div>
              <p className="text-xs text-slate-500 font-medium mt-1">
                Transparency dashboard showing utility bills settled from society maintenance funds.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* View Mode Switching Tabs */}
              <div className="flex items-center bg-slate-100 p-1 rounded-xl">
                <button
                  onClick={() => setUtilityViewMode("monthly")}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-black tracking-wide uppercase transition ${
                    utilityViewMode === "monthly" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-900"
                  }`}
                >
                  📅 Monthly Compilation
                </button>
                <button
                  onClick={() => setUtilityViewMode("standard")}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-black tracking-wide uppercase transition ${
                    utilityViewMode === "standard" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-900"
                  }`}
                >
                  📝 Bill Logs
                </button>
              </div>

              {/* Filters */}
              {utilityViewMode === "standard" && (
                <div className="flex gap-2">
                  <select
                    value={selectedMonth}
                    onChange={(e) => setSelectedMonth(e.target.value)}
                    className="text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-700 outline-none focus:border-indigo-500 cursor-pointer"
                  >
                    <option value="All Months">All Months</option>
                    {Array.from(new Set((utilityBills || []).map((b) => b.month))).map((m) => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>

                  <select
                    value={selectedType}
                    onChange={(e) => setSelectedType(e.target.value as any)}
                    className="text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-700 outline-none focus:border-indigo-500 cursor-pointer"
                  >
                    <option value="All">All Categories</option>
                    <option value="Electricity">Electricity</option>
                    <option value="Motor">Motor</option>
                    <option value="Water">Water</option>
                  </select>
                </div>
              )}
            </div>
          </div>

          {/* Stats Summary Cards */}
          <div className="grid grid-cols-3 gap-3">
            {/* Electricity item */}
            <div className="p-4 rounded-2xl bg-amber-50/50 border border-amber-100/50 text-center space-y-1">
              <div className="mx-auto h-8 w-8 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center">
                <Zap className="h-4 w-4" />
              </div>
              <p className="text-[10px] sm:text-xs text-slate-500 font-semibold uppercase tracking-wider">Electricity</p>
              <div className="text-sm sm:text-lg font-black text-amber-700">
                ₹{(utilityBills || [])
                  .filter((b) => b.type === "Electricity" && (selectedMonth === "All Months" || b.month === selectedMonth))
                  .reduce((sum, b) => sum + b.amount, 0)
                  .toLocaleString("en-IN")}
              </div>
            </div>

            {/* Motor Item */}
            <div className="p-4 rounded-2xl bg-indigo-50/50 border border-indigo-100/50 text-center space-y-1">
              <div className="mx-auto h-8 w-8 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center">
                <Wrench className="h-4 w-4" />
              </div>
              <p className="text-[10px] sm:text-xs text-slate-500 font-semibold uppercase tracking-wider">Motor Bill</p>
              <div className="text-sm sm:text-lg font-black text-indigo-700">
                ₹{(utilityBills || [])
                  .filter((b) => b.type === "Motor" && (selectedMonth === "All Months" || b.month === selectedMonth))
                  .reduce((sum, b) => sum + b.amount, 0)
                  .toLocaleString("en-IN")}
              </div>
            </div>

            {/* Water Item */}
            <div className="p-4 rounded-2xl bg-sky-50/50 border border-sky-100/50 text-center space-y-1">
              <div className="mx-auto h-8 w-8 rounded-full bg-sky-100 text-sky-600 flex items-center justify-center">
                <Droplet className="h-4 w-4" />
              </div>
              <p className="text-[10px] sm:text-xs text-slate-500 font-semibold uppercase tracking-wider">Water Bill</p>
              <div className="text-sm sm:text-lg font-black text-sky-700">
                ₹{(utilityBills || [])
                  .filter((b) => b.type === "Water" && (selectedMonth === "All Months" || b.month === selectedMonth))
                  .reduce((sum, b) => sum + b.amount, 0)
                  .toLocaleString("en-IN")}
              </div>
            </div>
          </div>

          {/* Allocation Progress Bar */}
          {(() => {
            const filteredBills = (utilityBills || []).filter((b) => selectedMonth === "All Months" || b.month === selectedMonth);
            const total = filteredBills.reduce((sum, b) => sum + b.amount, 0);
            const elecSum = filteredBills.filter((b) => b.type === "Electricity").reduce((sum, b) => sum + b.amount, 0);
            const motrSum = filteredBills.filter((b) => b.type === "Motor").reduce((sum, b) => sum + b.amount, 0);
            const watrSum = filteredBills.filter((b) => b.type === "Water").reduce((sum, b) => sum + b.amount, 0);
            
            const elecPct = total > 0 ? (elecSum / total) * 100 : 0;
            const motrPct = total > 0 ? (motrSum / total) * 100 : 0;
            const watrPct = total > 0 ? (watrSum / total) * 100 : 0;

            return (
              <div className="space-y-2.5">
                <div className="flex justify-between items-center text-xs font-semibold text-slate-400 uppercase tracking-widest">
                  <span>Expense Allocation</span>
                  <span>Total Spent: ₹{total.toLocaleString("en-IN")}</span>
                </div>
                {total > 0 ? (
                  <div className="h-3 rounded-full flex overflow-hidden bg-slate-100 border border-slate-200/50 shadow-inner">
                    <div className="bg-amber-500 h-full transition-all duration-300" style={{ width: `${elecPct}%` }} title={`Electricity: ${elecPct.toFixed(1)}%`} />
                    <div className="bg-indigo-500 h-full transition-all duration-300" style={{ width: `${motrPct}%` }} title={`Motor: ${motrPct.toFixed(1)}%`} />
                    <div className="bg-sky-500 h-full transition-all duration-300" style={{ width: `${watrPct}%` }} title={`Water: ${watrPct.toFixed(1)}%`} />
                  </div>
                ) : (
                  <div className="h-3 rounded-full bg-slate-100 flex items-center justify-center text-[10px] text-slate-400 font-semibold">No recorded expenditures</div>
                )}
                <div className="flex gap-4 text-[10px] sm:text-xs text-slate-500 font-semibold justify-center">
                  <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-amber-500" /> Electricity ({elecPct.toFixed(0)}%)</span>
                  <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-indigo-500" /> Motor ({motrPct.toFixed(0)}%)</span>
                  <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-sky-500" /> Water ({watrPct.toFixed(0)}%)</span>
                </div>
              </div>
            );
          })()}

          {/* List of expense transactions */}
          <div className="border border-slate-100/80 bg-slate-50/50 rounded-2xl overflow-hidden shadow-inner max-h-[500px] overflow-y-auto">
            {(() => {
              if (utilityViewMode === "monthly") {
                // Compile monthly lists
                const monthGroups: Record<string, {
                  month: string;
                  Electricity: number;
                  Motor: number;
                  Water: number;
                  total: number;
                  bills: UtilityBill[];
                }> = {};

                (utilityBills || []).forEach((bill) => {
                  if (!monthGroups[bill.month]) {
                    monthGroups[bill.month] = {
                      month: bill.month,
                      Electricity: 0,
                      Motor: 0,
                      Water: 0,
                      total: 0,
                      bills: []
                    };
                  }
                  monthGroups[bill.month][bill.type] += bill.amount;
                  monthGroups[bill.month].total += bill.amount;
                  monthGroups[bill.month].bills.push(bill);
                });

                const sortedMonths = Object.values(monthGroups).sort((a, b) => {
                  return b.month.localeCompare(a.month); 
                });

                if (sortedMonths.length === 0) {
                  return (
                    <div className="text-center py-12 text-slate-400 text-xs font-semibold">
                      No compiled monthly utility lists found.
                    </div>
                  );
                }

                return (
                  <div className="divide-y divide-slate-100 text-xs text-slate-700">
                    {sortedMonths.map((group) => (
                      <div key={group.month} className="p-4 sm:p-5 hover:bg-white transition duration-150 space-y-3">
                        <div className="flex justify-between items-center bg-slate-100/50 p-2.5 rounded-xl border border-slate-200/45">
                          <div>
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Billing Cycle</span>
                            <h4 className="text-sm font-extrabold text-slate-900 mt-0.5">{group.month}</h4>
                          </div>
                          <div className="text-right">
                            <span className="text-[10px] font-bold text-slate-400 block uppercase">Total Monthly Spent</span>
                            <span className="text-sm font-black text-indigo-700">₹{group.total.toLocaleString("en-IN")}</span>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                          {/* Electricity */}
                          <div className="bg-white border border-slate-100 rounded-xl p-3 flex items-center justify-between shadow-sm">
                            <div className="flex items-center gap-1.5">
                              <span className="p-1 rounded bg-amber-50 text-amber-600 border border-amber-100"><Zap className="h-3.5 w-3.5" /></span>
                              <span className="text-[11px] font-bold text-slate-500">Electricity</span>
                            </div>
                            <span className="font-extrabold text-slate-900">₹{group.Electricity.toLocaleString("en-IN")}</span>
                          </div>

                          {/* Motor Maintenance */}
                          <div className="bg-white border border-slate-100 rounded-xl p-3 flex items-center justify-between shadow-sm">
                            <div className="flex items-center gap-1.5">
                              <span className="p-1 rounded bg-indigo-50 text-indigo-600 border border-indigo-100"><Wrench className="h-3.5 w-3.5" /></span>
                              <span className="text-[11px] font-bold text-slate-500">Motor Repair</span>
                            </div>
                            <span className="font-extrabold text-slate-900">₹{group.Motor.toLocaleString("en-IN")}</span>
                          </div>

                          {/* Water Tankers */}
                          <div className="bg-white border border-slate-100 rounded-xl p-3 flex items-center justify-between shadow-sm">
                            <div className="flex items-center gap-1.5">
                              <span className="p-1 rounded bg-sky-50 text-sky-600 border border-sky-100"><Droplet className="h-3.5 w-3.5" /></span>
                              <span className="text-[11px] font-bold text-slate-500">Water Supply</span>
                            </div>
                            <span className="font-extrabold text-slate-900">₹{group.Water.toLocaleString("en-IN")}</span>
                          </div>
                        </div>

                        {/* Shared Receipts Folder section for transparency */}
                        <div className="pt-1 flex flex-wrap items-center gap-2">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider shrink-0">Official Receipts / Slips:</span>
                          {group.bills.filter(b => b.attachment).length === 0 ? (
                            <span className="text-[10px] italic text-slate-400">Slips not uploaded by treasurer yet</span>
                          ) : (
                            <div className="flex flex-wrap gap-1.5">
                              {group.bills.filter(b => b.attachment).map((bill) => (
                                <button
                                  key={bill.id}
                                  type="button"
                                  onClick={() => setSelectedProofUrl(bill.attachment || null)}
                                  className="inline-flex items-center gap-1 text-[10px] font-black text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-100 px-2.5 py-1 rounded-lg shadow-sm transition"
                                >
                                  📄 {bill.type} Slip
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                );
              }

              const displayBills = (utilityBills || []).filter(
                (b) =>
                  (selectedMonth === "All Months" || b.month === selectedMonth) &&
                  (selectedType === "All" || b.type === selectedType)
              ).sort((a,b) => b.paidDate.localeCompare(a.paidDate));

              if (displayBills.length === 0) {
                return (
                  <div className="text-center py-8 text-slate-400 text-xs font-semibold">
                    No utility bills found matching the filters.
                  </div>
                );
              }

              return (
                <div className="divide-y divide-slate-100/70 text-xs text-slate-700">
                  {displayBills.map((bill) => {
                    const iconMap = {
                      Electricity: <Zap className="h-3.5 w-3.5 text-amber-600" />,
                      Motor: <Wrench className="h-3.5 w-3.5 text-indigo-600" />,
                      Water: <Droplet className="h-3.5 w-3.5 text-sky-600" />
                    };
                    const bgMap = {
                      Electricity: "bg-amber-50 text-amber-700 border-amber-100/50",
                      Motor: "bg-indigo-50 text-indigo-700 border-indigo-100/50",
                      Water: "bg-sky-50 text-sky-700 border-sky-100/50"
                    };

                    return (
                      <div key={bill.id} className="p-3.5 sm:p-4 hover:bg-white transition flex items-start gap-3.5">
                        <div className={`p-2 rounded-xl border shrink-0 ${bgMap[bill.type]}`}>
                          {iconMap[bill.type]}
                        </div>
                        <div className="space-y-1 w-full min-w-0">
                          <div className="flex justify-between items-start gap-2">
                            <div>
                              <span className="font-bold text-slate-900 block">{bill.type} Bill • {bill.month}</span>
                              <span className="text-[10px] text-slate-400 font-mono font-medium block">ID: {bill.id} • Txn: {bill.referenceId}</span>
                            </div>
                            <div className="text-right shrink-0">
                              <span className="font-extrabold text-slate-900 block">
                                ₹{bill.amount.toLocaleString("en-IN")}
                              </span>
                              {bill.attachment && (
                                <button
                                  type="button"
                                  onClick={() => setSelectedProofUrl(bill.attachment || null)}
                                  className="mt-1 inline-flex items-center gap-1 text-[9px] font-bold text-emerald-600 bg-emerald-50 hover:bg-emerald-100 px-2 py-0.5 rounded border border-emerald-100 transition cursor-pointer"
                                >
                                  📄 View Receipt
                                </button>
                              )}
                            </div>
                          </div>
                          <p className="text-[11px] text-slate-500 font-medium leading-relaxed">
                            {bill.notes || "Paid utility charges."}
                          </p>
                          <div className="text-[10px] text-slate-400 font-medium">
                            Paid on: {new Date(bill.paidDate).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </div>
        </div>

        {/* Contacts / Quick FAQ Section */}
        <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-slate-900 group uppercase tracking-wider">
            Treasurer / Maintenance Contacts
          </h3>
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center p-4 bg-slate-50 rounded-2xl border border-slate-100 gap-4">
            <div>
              <p className="text-xs font-semibold text-slate-400">Society Treasurer</p>
              <p className="text-sm font-bold text-slate-900">
                {societyConfig.treasurerName} (Hon. Treasurer)
              </p>
              <p className="text-xs font-mono font-medium text-slate-500">
                UPI Alias Account: {societyConfig.vpa}
              </p>
            </div>
            <a
              href={`tel:${societyConfig.treasurerPhone}`}
              className="inline-flex items-center gap-2 py-2 px-3.5 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-100 transition"
            >
              <Phone className="h-3.5 w-3.5" />
              Call {societyConfig.treasurerPhone}
            </a>
          </div>
        </div>
      </main>

      {/* Dynamic UPI Payment Modal Overlay */}
      <AnimatePresence>
        {selectedInvoice && (
          <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl shadow-xl max-w-lg w-full overflow-hidden border border-slate-100"
            >
              {/* Modal Header */}
              <div className="bg-slate-50 border-b border-slate-100 p-5 flex justify-between items-center">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    UPI Instant Maintenance Payment
                  </h3>
                  <p className="text-xs text-slate-500 font-medium">
                    Invoice target: {selectedInvoice.month} • Flat {flat.id}
                  </p>
                </div>
                <button
                  onClick={() => setSelectedInvoice(null)}
                  className="p-1 px-2 text-sm font-bold text-slate-400 hover:text-slate-900 bg-white hover:bg-slate-100 rounded-lg transition"
                >
                  ✕
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-6 md:p-8 space-y-6 max-h-[75vh] overflow-y-auto">
                {paySuccess ? (
                  <motion.div
                    initial={{ scale: 0.95 }}
                    animate={{ scale: 1 }}
                    className="text-center py-8 space-y-4"
                  >
                    <div className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 mx-auto">
                      <CheckCircle className="h-8 w-8 animate-bounce" />
                    </div>
                    <h4 className="text-lg font-bold text-slate-900">
                      Transaction Submitted!
                    </h4>
                    <p className="text-sm text-slate-500 max-w-xs mx-auto leading-relaxed">
                      Reference ID <span className="font-mono font-bold text-slate-800">{transactionRef}</span> is posted to Treasurer {societyConfig.treasurerName} for instant clearing approval.
                    </p>
                  </motion.div>
                ) : (
                  <>
                    {/* Sum visualization */}
                    <div className="text-center bg-emerald-50/50 border border-emerald-100/30 rounded-2xl p-4">
                      <span className="text-xs font-semibold text-slate-400 block uppercase tracking-wide">
                        Amount to Pay
                      </span>
                      <span className="text-3xl font-black text-emerald-700">
                        ₹{selectedInvoice.amount.toLocaleString("en-IN")}
                      </span>
                      <span className="text-[10px] text-slate-400 block mt-1">
                        Zero transaction fees with standard UPI Deep-Linking
                      </span>
                    </div>

                    {/* Step 1: Paying Block */}
                    <div className="space-y-4">
                      <div className="flex items-center gap-2">
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-600 text-white text-[10px] font-bold">
                          1
                        </span>
                        <h4 className="text-sm font-bold text-slate-900">
                          Complete transfer using a UPI app
                        </h4>
                      </div>

                      {/* Desktop QR Code or Mobile Intent Selector */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center border border-slate-100 p-4 rounded-2xl bg-slate-50/50">
                        {/* Box Left: Dynamic QR Code fallback */}
                        <div className="flex flex-col items-center justify-center p-2 bg-white rounded-xl border border-slate-100 shadow-sm">
                          <QRCodeSVG
                            value={getUpiUrl(selectedInvoice)}
                            size={135}
                            fgColor="#0f172a"
                            bgColor="#ffffff"
                            level="M"
                            imageSettings={{
                              src: "https://gpay.im", // Dummy placeholder check
                              height: 0,
                              width: 0,
                              excavate: true,
                            }}
                          />
                          <span className="text-[9px] font-mono text-slate-400 mt-2 font-bold uppercase tracking-wider flex items-center gap-1">
                            <QrCode className="h-3 w-3" /> Scannable UPI QR
                          </span>
                        </div>

                        {/* Box Right: Mobile deep-link launcher */}
                        <div className="space-y-3.5 text-center md:text-left">
                          <p className="text-xs text-slate-500 leading-relaxed font-medium">
                            On mobile, tap to auto-fill GPay, PhonePe, or BHIM. On desktop, scan this QR code with your mobile UPI app.
                          </p>

                          <div className="flex flex-col gap-2">
                            {/* Standard P2P Deep Link launch */}
                            <a
                              href={getUpiUrl(selectedInvoice)}
                              className="inline-flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition shadow-sm"
                            >
                              <Smartphone className="h-3.5 w-3.5" />
                              Open Native UPI App
                            </a>

                            <button
                              type="button"
                              onClick={() => handleCopyUpiLink(selectedInvoice)}
                              className="inline-flex items-center justify-center gap-2 py-2 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition"
                            >
                              {copiedUpi ? (
                                <>
                                  <Check className="h-3.5 w-3.5 text-emerald-500" />
                                  Copied Link!
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3.5 w-3.5" />
                                  Copy Deep-Link String
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Step 2: Reference submit */}
                    <form onSubmit={handlePaymentSubmit} className="space-y-4 pt-1 border-t border-slate-100">
                      <div className="flex items-center gap-2">
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-600 text-white text-[10px] font-bold">
                          2
                        </span>
                        <h4 className="text-sm font-bold text-slate-900">
                          Submit Verification details
                        </h4>
                      </div>

                      {payError && (
                        <div className="p-3 bg-rose-50 border border-rose-100 text-xs text-rose-700 font-semibold rounded-xl">
                          {payError}
                        </div>
                      )}

                      <div className="space-y-3">
                        <div>
                          <label className="block text-xs font-semibold text-slate-500 uppercase tracking-widest mb-1">
                            UPI Ref No. / Transaction ID (12-Digit)*
                          </label>
                          <input
                            type="text"
                            maxLength={12}
                            required
                            placeholder="e.g. 339482740192"
                            value={transactionRef}
                            onChange={(e) => setTransactionRef(e.target.value.replace(/\D/g, ""))}
                            className="block w-full rounded-xl border border-slate-200 py-3 px-4 text-sm font-semibold text-slate-800 placeholder-slate-400 bg-white shadow-sm focus:border-emerald-500 focus:outline-none transition"
                          />
                          <p className="text-[10px] text-slate-400 mt-1">
                            Located inside Google Pay / PhonePe transaction details page.
                          </p>
                        </div>

                        {/* Interactive drag-and-drop simulated file screenshot upload */}
                        <div>
                          <label className="block text-xs font-semibold text-slate-500 uppercase tracking-widest mb-1.5_">
                            Payment Screenshot Proof (Optional)
                          </label>
                          <div className="relative border-2 border-dashed border-slate-200 hover:border-emerald-400 rounded-2xl p-4 transition bg-slate-50/50 hover:bg-white text-center flex flex-col items-center justify-center cursor-pointer min-h-[90px]">
                            <input
                              type="file"
                              accept="image/*"
                              onChange={handleScreenshotChange}
                              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                            />
                            {screenshotBase64 ? (
                              <div className="flex items-center gap-3 w-full text-left">
                                <img
                                  src={screenshotBase64}
                                  alt="Screenshot Thumbnail"
                                  className="h-14 w-14 object-cover rounded-xl border border-slate-200"
                                />
                                <div className="flex-1 min-w-0">
                                  <p className="text-xs font-bold text-slate-900 truncate">
                                    Screenshot loaded successfully
                                  </p>
                                  <p className="text-[10px] text-emerald-600 font-medium">
                                    Ready to send to Treasurer Bhide
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setScreenshotBase64(null);
                                  }}
                                  className="text-[10px] font-bold text-rose-500 bg-rose-50 px-2 py-1 rounded"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <div className="space-y-1">
                                <UploadCloud className="h-6 w-6 text-slate-400 mx-auto" />
                                <span className="block text-xs font-bold text-slate-600">
                                  Click or Drop transaction screenshot
                                </span>
                                <span className="block text-[9px] text-slate-400">
                                  Supports JPG, PNG up to 8MB max
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={transactionRef.length < 12}
                        className="w-full py-3.5 px-4 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm shadow-md transition disabled:opacity-40"
                      >
                        Submit Reference to Treasurer
                      </button>
                    </form>
                  </>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Receipts Full Layout Overlay Preview Modal */}
      <AnimatePresence>
        {selectedProofUrl && (
          <div
            onClick={() => setSelectedProofUrl(null)}
            className="fixed inset-0 z-[100] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 cursor-zoom-out"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="max-w-xl w-full max-h-[90vh] rounded-3xl overflow-hidden bg-white p-2 border border-slate-100"
              onClick={(e) => e.stopPropagation()}
            >
              {selectedProofUrl.startsWith("data:application/pdf") ? (
                <div className="flex flex-col items-center justify-center p-12 space-y-4">
                  <div className="h-16 w-16 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center">
                    <FileSpreadsheet className="h-8 w-8" />
                  </div>
                  <h4 className="text-sm font-bold text-slate-800">PDF Document Bill Copy Attached</h4>
                  <p className="text-xs text-slate-400 text-center max-w-xs font-medium">
                    The treasurer uploaded this official utility transaction invoice copy as a PDF document.
                  </p>
                  <a
                    href={selectedProofUrl}
                    download="society-utility-bill.pdf"
                    className="py-2.5 px-6 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md transition inline-flex items-center gap-1.5 cursor-pointer"
                    onClick={(e) => e.stopPropagation()}
                  >
                    📥 Download PDF Bill Copy
                  </a>
                </div>
              ) : (
                <img
                  src={selectedProofUrl}
                  alt="Receipt Full Preview"
                  className="w-full h-auto object-contain max-h-[80vh] rounded-2xl mx-auto"
                />
              )}
              <div className="p-3 text-center border-t border-slate-50">
                <p className="text-xs font-bold text-slate-500">
                  Document Viewer (Click anywhere outside or the backdrop to dismiss)
                </p>
                <button
                  type="button"
                  onClick={() => setSelectedProofUrl(null)}
                  className="mt-2 text-[11px] font-bold text-indigo-600 hover:underline"
                >
                  Close Preview
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
