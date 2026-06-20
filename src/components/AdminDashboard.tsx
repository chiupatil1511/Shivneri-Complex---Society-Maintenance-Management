/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Users,
  Building2,
  Phone,
  ArrowUpRight,
  Send,
  Calendar,
  Settings,
  PlusCircle,
  Clock,
  CheckCircle2,
  AlertTriangle,
  FileSpreadsheet,
  FileCheck,
  Eye,
  LogOut,
  QrCode,
  ArrowRight,
  Coins,
  Zap,
  Droplet,
  Wrench,
  Trash2,
  Check
} from "lucide-react";
import { Flat, Invoice, NotificationLog, SocietyConfig, UtilityBill } from "../types";

interface AdminDashboardProps {
  adminUser: { name: string; role: string };
  flats: Flat[];
  invoices: Invoice[];
  notifications: NotificationLog[];
  societyConfig: SocietyConfig;
  utilityBills: UtilityBill[];
  onLogout: () => void;
  onRefresh: () => void;
}

export default function AdminDashboard({
  adminUser,
  flats,
  invoices,
  notifications,
  societyConfig,
  utilityBills,
  onLogout,
  onRefresh,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<"flats" | "pending" | "logs" | "billing" | "expenses" | "settings">("flats");
  
  // States for Batch Generation Form
  const [billingMonth, setBillingMonth] = useState("July 2026");
  const [billingDueDate, setBillingDueDate] = useState("2026-07-10");
  const [billingMsg, setBillingMsg] = useState("");
  const [billingLoading, setBillingLoading] = useState(false);

  // States for new Flat Form
  const [showAddFlat, setShowAddFlat] = useState(false);
  const [newWing, setNewWing] = useState("A");
  const [newFlatNo, setNewFlatNo] = useState("");
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newPin, setNewPin] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newMaint, setNewMaint] = useState("2500");
  const [flatError, setFlatError] = useState("");

  // States for Utility Bills Form
  const [showAddUtility, setShowAddUtility] = useState(false);
  const [utilityType, setUtilityType] = useState<"Electricity" | "Motor" | "Water">("Electricity");
  const [utilityAmount, setUtilityAmount] = useState("");
  const [utilityMonth, setUtilityMonth] = useState("June 2026");
  const [utilityPaidDate, setUtilityPaidDate] = useState(new Date().toISOString().split("T")[0]);
  const [utilityReferenceId, setUtilityReferenceId] = useState("");
  const [utilityNotes, setUtilityNotes] = useState("");
  const [utilityError, setUtilityError] = useState("");
  const [utilityLoading, setUtilityLoading] = useState(false);
  const [utilityAttachment, setUtilityAttachment] = useState<string | null>(null);
  const [utilityUploadProgress, setUtilityUploadProgress] = useState(false);

  // File handler for reading utility receipt documents/images
  const handleUtilityFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      setUtilityError("The attachment size must be less than 10MB.");
      return;
    }

    const reader = new FileReader();
    reader.onloadstart = () => setUtilityUploadProgress(true);
    reader.onload = () => {
      setUtilityAttachment(reader.result as string);
      setUtilityUploadProgress(false);
    };
    reader.readAsDataURL(file);
  };

  // States for Society Config
  const [cfgName, setCfgName] = useState(societyConfig.name);
  const [cfgVpa, setCfgVpa] = useState(societyConfig.vpa);
  const [cfgTreasurer, setCfgTreasurer] = useState(societyConfig.treasurerName);
  const [cfgPhone, setCfgPhone] = useState(societyConfig.treasurerPhone);
  const [cfgSuccess, setCfgSuccess] = useState(false);

  // Screenshot viewer modal
  const [selectedProofUrl, setSelectedProofUrl] = useState<string | null>(null);

  // Calculations for dashboard indicators
  const stats = React.useMemo(() => {
    const totalFlatsCount = flats.length;
    
    // Invoices
    const funded = invoices.filter((i) => i.status === "PAID");
    const awaiting = invoices.filter((i) => i.status === "PENDING");
    const outstanding = invoices.filter((i) => i.status === "UNPAID");

    const sumCollected = funded.reduce((acc, c) => acc + c.amount, 0);
    const sumAwaiting = awaiting.reduce((acc, c) => acc + c.amount, 0);
    const sumOutstanding = outstanding.reduce((acc, c) => acc + c.amount, 0);

    return {
      totalFlatsCount,
      sumCollected,
      sumAwaiting,
      sumOutstanding,
      awaitingCount: awaiting.length,
      outstandingCount: outstanding.length,
    };
  }, [flats, invoices]);

  // Handle billing generator
  const handleGenerateBills = async (e: React.FormEvent) => {
    e.preventDefault();
    setBillingMsg("");
    setBillingLoading(true);

    if (!billingMonth || !billingDueDate) {
      setBillingMsg("⚠️ Please enter Month and Due date.");
      setBillingLoading(false);
      return;
    }

    try {
      const res = await fetch("/api/admin/generate-month-bills", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ month: billingMonth, dueDate: billingDueDate }),
      });

      const data = await res.json();
      if (!res.ok) {
        setBillingMsg(`⚠️ Error: ${data.error}`);
      } else {
        setBillingMsg(`✅ Successfully generated maintenance bills for ${data.count} flats for ${billingMonth}!`);
        onRefresh();
      }
    } catch {
      setBillingMsg("⚠️ Network error. Couldn't generate bills.");
    } finally {
      setBillingLoading(false);
    }
  };

  // Add Flat
  const handleAddFlat = async (e: React.FormEvent) => {
    e.preventDefault();
    setFlatError("");

    if (!newWing || !newFlatNo || !newName || !newPhone || !newPin) {
      setFlatError("All fields except email are required.");
      return;
    }

    try {
      const res = await fetch("/api/admin/add-flat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          wing: newWing.toUpperCase(),
          flatNo: newFlatNo,
          residentName: newName,
          phone: newPhone,
          pin: newPin,
          email: newEmail,
          monthlyMaintenance: newMaint,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setFlatError(data.error || "Could not register flat.");
      } else {
        setShowAddFlat(false);
        setNewFlatNo("");
        setNewName("");
        setNewPhone("");
        setNewPin("");
        setNewEmail("");
        onRefresh();
      }
    } catch {
      setFlatError("Connection error.");
    }
  };

  // Update Config
  const handleUpdateConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setCfgSuccess(false);

    try {
      const res = await fetch("/api/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: cfgName,
          vpa: cfgVpa,
          treasurerName: cfgTreasurer,
          treasurerPhone: cfgPhone,
        }),
      });

      if (res.ok) {
        setCfgSuccess(true);
        setTimeout(() => setCfgSuccess(false), 3000);
        onRefresh();
      }
    } catch {
      console.error("Config update error");
    }
  };

  // Log/Add new Utility Expense bill
  const handleAddUtility = async (e: React.FormEvent) => {
    e.preventDefault();
    setUtilityError("");
    setUtilityLoading(true);

    try {
      const res = await fetch("/api/admin/add-utility", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: utilityType,
          amount: parseFloat(utilityAmount),
          month: utilityMonth,
          paidDate: utilityPaidDate,
          referenceId: utilityReferenceId,
          notes: utilityNotes,
          attachment: utilityAttachment
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to save utility payment.");
      }

      setUtilityAmount("");
      setUtilityReferenceId("");
      setUtilityNotes("");
      setUtilityAttachment(null);
      setShowAddUtility(false);
      onRefresh();
    } catch (err: any) {
      setUtilityError(err.message || "Failed to log utility payment.");
    } finally {
      setUtilityLoading(false);
    }
  };

  // Delete generic utility bill
  const handleDeleteUtility = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this utility record? This action is permanent and cannot be undone.")) return;

    try {
      const res = await fetch(`/api/admin/utility/${id}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        throw new Error("Failed to delete utility record.");
      }

      onRefresh();
    } catch (err: any) {
      alert(err.message || "Something went wrong.");
    }
  };

  // Approve payment
  const handleApprovePayment = async (invoiceId: string) => {
    try {
      const res = await fetch("/api/admin/approve-payment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invoiceId }),
      });

      if (res.ok) {
        onRefresh();
      }
    } catch (err) {
      console.error("Approval error", err);
    }
  };

  // Trigger automated or manual WhatsApp reminder deep link
  const handleSendWhatsAppReminder = async (flat: Flat, invoice: Invoice, isSms = false) => {
    const channel = isSms ? "SMS" : "WhatsApp";
    const amount = invoice.amount;
    const month = invoice.month;
    const currentLoc = window.location.origin;

    // Constructed Template
    const templateText = `Hello, this is a reminder from the Shivneri Complex Managing Committee. Maintenance for Flat ${flat.id} for the month of ${month} is pending. Amount due: ₹${amount}. Please pay securely via the resident portal: ${currentLoc} Thank you!`;

    // 1. Log to server logs
    try {
      await fetch("/api/admin/send-reminder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          flatId: flat.id,
          month,
          channel,
          message: templateText,
        }),
      });
      onRefresh(); // trigger reload of log lists
    } catch (err) {
      console.error("Log reminder API failed", err);
    }

    // 2. Open Deep Link in a new tab if WhatsApp
    if (!isSms) {
      const encodedText = encodeURIComponent(templateText);
      // Clean phone number (replace + with nothing)
      const cleanPhone = flat.phone.replace(/\D/g, "");
      // Pre-filled wa.me text deep-link
      const waUrl = `https://wa.me/91${cleanPhone}?text=${encodedText}`;
      window.open(waUrl, "_blank");
    } else {
      alert(`Simulated Automated SMS reminder dispatched successfully to registered phone +91 ${flat.phone}!`);
    }
  };

  // Filter pending approvals
  const pendingInvoices = invoices.filter((inv) => inv.status === "PENDING");

  // Get current outstanding flat index
  const flatsOutstanding = flats.map((flat) => {
    const flatInvoices = invoices.filter((i) => i.flatId === flat.id);
    const outstandingInv = flatInvoices.filter((i) => i.status === "UNPAID");
    const pendingInv = flatInvoices.filter((i) => i.status === "PENDING");
    const totalDue = outstandingInv.reduce((sum, current) => sum + current.amount, 0);

    return {
      flat,
      totalDue,
      outstandingCount: outstandingInv.length,
      pendingCount: pendingInv.length,
      pendingInvoices: pendingInv,
      unpaidInvoices: outstandingInv,
    };
  });

  return (
    <div className="min-h-screen bg-slate-50 pb-16 font-sans">
      {/* Top Banner Administration */}
      <nav className="sticky top-0 z-20 bg-slate-900 text-white px-4 py-4 sm:px-6 lg:px-8 shadow-md">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="bg-emerald-600 rounded-xl p-2.5">
              <Building2 className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight">Shivneri Complex</h1>
              <p className="text-xs text-slate-400 font-medium shrink-0">
                Treasurer Panel: {adminUser.name}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={onLogout}
              className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition"
            >
              <LogOut className="h-3.5 w-3.5" />
              Exit Panel
            </button>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6 space-y-6">
        {/* Bento Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-slate-400 uppercase tracking-widest block">Collected Funds</span>
              <span className="text-xl font-extrabold text-emerald-600 mt-1 block">
                ₹{stats.sumCollected.toLocaleString("en-IN")}
              </span>
            </div>
            <div className="h-10 w-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <FileCheck className="h-5 w-5" />
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-slate-400 uppercase tracking-widest block">Awaiting Verification</span>
              <span className="text-xl font-extrabold text-indigo-600 mt-1 block">
                ₹{stats.sumAwaiting.toLocaleString("en-IN")}
              </span>
            </div>
            <div className="h-10 w-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center relative">
              <Clock className="h-5 w-5" />
              {stats.awaitingCount > 0 && (
                <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-rose-500 font-bold text-[8px] text-white flex items-center justify-center">
                  {stats.awaitingCount}
                </span>
              )}
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-slate-400 uppercase tracking-widest block">Society Arrears</span>
              <span className="text-xl font-extrabold text-rose-600 mt-1 block">
                ₹{stats.sumOutstanding.toLocaleString("en-IN")}
              </span>
            </div>
            <div className="h-10 w-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
              <AlertTriangle className="h-4 w-4" />
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-slate-400 uppercase tracking-widest block">Registered Flats</span>
              <span className="text-xl font-extrabold text-slate-900 mt-1 block">
                {stats.totalFlatsCount} Apartments
              </span>
            </div>
            <div className="h-10 w-10 rounded-xl bg-slate-50 text-slate-600 flex items-center justify-center">
              <Users className="h-5 w-5" />
            </div>
          </div>
        </div>

        {/* Dynamic Navigation Tabs */}
        <div className="bg-white rounded-2xl border border-slate-150 p-1.5 shadow-sm inline-flex flex-wrap gap-1 w-full sm:w-auto">
          <button
            onClick={() => setActiveTab("flats")}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold transition ${
              activeTab === "flats" ? "bg-slate-900 text-white shadow-sm" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            🏠 Resident Ledger Status({flatsOutstanding.filter(f => f.totalDue > 0).length} Due)
          </button>
          <button
            onClick={() => setActiveTab("pending")}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold transition relative ${
              activeTab === "pending" ? "bg-slate-900 text-white shadow-sm" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            🧾 Verification Proofs
            {stats.awaitingCount > 0 && (
              <span className="ml-1 px-1.5 py-0.5 rounded-md bg-indigo-100 text-indigo-700 text-[10px] font-bold">
                {stats.awaitingCount}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab("logs")}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold transition ${
              activeTab === "logs" ? "bg-slate-900 text-white shadow-sm" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            🔔 Sent Notification Logs
          </button>
          <button
            onClick={() => setActiveTab("billing")}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold transition ${
              activeTab === "billing" ? "bg-slate-900 text-white shadow-sm" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            ⚙️ Trigger Monthly Bills
          </button>
          <button
            onClick={() => setActiveTab("expenses")}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold transition ${
              activeTab === "expenses" ? "bg-slate-900 text-white shadow-sm" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            💸 Paid Utility Bills
          </button>
          <button
            onClick={() => setActiveTab("settings")}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold transition ${
              activeTab === "settings" ? "bg-slate-900 text-white shadow-sm" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            🔧 Society Settings
          </button>
        </div>

        {/* Tab Contents */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -5 }}
            transition={{ duration: 0.15 }}
            className="space-y-6"
          >
            {/* TAB: flats */}
            {activeTab === "flats" && (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
                  <h3 className="text-base font-extrabold text-slate-900">Registered Residential Ledger Units</h3>
                  
                  <button
                    onClick={() => setShowAddFlat(!showAddFlat)}
                    className="inline-flex items-center gap-2 py-2 px-3.5 text-xs font-bold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition self-start sm:self-auto"
                  >
                    <PlusCircle className="h-4 w-4" />
                    Register New Flat / Unit
                  </button>
                </div>

                {/* Add Flat Expansion Form */}
                {showAddFlat && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm space-y-4"
                  >
                    <h4 className="text-sm font-bold text-slate-800">Register Society Appartment Unit</h4>
                    {flatError && <p className="text-xs text-rose-600 font-bold">{flatError}</p>}
                    
                    <form onSubmit={handleAddFlat} className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Wing (A/B/C)</label>
                        <input
                          type="text"
                          required
                          placeholder="A"
                          value={newWing}
                          onChange={(e) => setNewWing(e.target.value)}
                          className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Flat No.*</label>
                        <input
                          type="text"
                          required
                          placeholder="302"
                          value={newFlatNo}
                          onChange={(e) => setNewFlatNo(e.target.value)}
                          className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Secure Resident login PIN (4 Digit)*</label>
                        <input
                          type="text"
                          maxLength={4}
                          required
                          placeholder="1234"
                          value={newPin}
                          onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ""))}
                          className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-sm"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Resident Full Name*</label>
                        <input
                          type="text"
                          required
                          placeholder="Jethalal Gada"
                          value={newName}
                          onChange={(e) => setNewName(e.target.value)}
                          className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Mobile (10 Digit)*</label>
                        <input
                          type="text"
                          maxLength={10}
                          required
                          placeholder="9820011111"
                          value={newPhone}
                          onChange={(e) => setNewPhone(e.target.value.replace(/\D/g, ""))}
                          className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-sm"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Email ID</label>
                        <input
                          type="email"
                          placeholder="jetha@gada.com"
                          value={newEmail}
                          onChange={(e) => setNewEmail(e.target.value)}
                          className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Monthly Maintenance Amount (₹)</label>
                        <input
                          type="text"
                          value={newMaint}
                          onChange={(e) => setNewMaint(e.target.value.replace(/\D/g, ""))}
                          className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-sm font-semibold"
                        />
                      </div>

                      <div className="sm:col-span-3 flex justify-end gap-3 pt-2">
                        <button
                          type="button"
                          onClick={() => setShowAddFlat(false)}
                          className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold hover:bg-slate-50 text-slate-600"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold"
                        >
                          Save Flat
                        </button>
                      </div>
                    </form>
                  </motion.div>
                )}

                {/* Flats Status Table */}
                <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-slate-100 text-left">
                      <thead className="bg-slate-50/70">
                        <tr>
                          <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest">Flat/Unit</th>
                          <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest">Resident Name</th>
                          <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest">Monthly Rate</th>
                          <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest">Outstanding Arrears</th>
                          <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-sm font-medium">
                        {flatsOutstanding.map(({ flat, totalDue, outstandingCount, pendingCount, unpaidInvoices }) => (
                          <tr key={flat.id} className="hover:bg-slate-50/40 transition">
                            <td className="px-6 py-4">
                              <span className="font-mono font-bold bg-slate-100 text-slate-700 px-2.5 py-1 rounded-xl">
                                {flat.id}
                              </span>
                            </td>
                            <td className="px-6 py-4">
                              <p className="font-bold text-slate-900">{flat.residentName}</p>
                              <p className="text-xs text-slate-400 flex items-center gap-1">
                                <Phone className="h-3 w-3 shrink-0" />
                                {flat.phone}
                              </p>
                            </td>
                            <td className="px-6 py-4 text-slate-700">₹{flat.monthlyMaintenance.toLocaleString()}</td>
                            <td className="px-6 py-4">
                              {totalDue > 0 ? (
                                <div className="space-y-1">
                                  <span className="text-sm font-bold text-rose-500">
                                    ₹{totalDue.toLocaleString()}
                                  </span>
                                  <p className="text-[10px] text-slate-400">
                                    Pending for {outstandingCount} months
                                  </p>
                                </div>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg text-xs font-bold text-emerald-600 bg-emerald-50">
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  Cleared
                                </span>
                              )}

                              {pendingCount > 0 && (
                                <span className="block mt-1.5 text-[10px] font-bold text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded-lg border border-indigo-100/30 w-max">
                                  ⏳ {pendingCount} verifying
                                </span>
                              )}
                            </td>
                            <td className="px-6 py-4 text-right">
                              {totalDue > 0 ? (
                                <div className="inline-flex gap-2">
                                  {/* Auto-filled SMS template */}
                                  <button
                                    onClick={() => handleSendWhatsAppReminder(flat, unpaidInvoices[0], true)}
                                    title="Auto-simulate SMS Reminder"
                                    className="p-2 border border-slate-200 text-slate-500 hover:text-slate-900 rounded-xl hover:bg-slate-50 transition"
                                  >
                                    Simulate SMS
                                  </button>

                                  {/* Dynamic P2P WhatsApp link launch */}
                                  <button
                                    onClick={() => handleSendWhatsAppReminder(flat, unpaidInvoices[0], false)}
                                    className="inline-flex items-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-3.5 py-2 rounded-xl shadow-md shadow-emerald-600/10 transition"
                                  >
                                    <Send className="h-3.5 w-3.5" />
                                    WhatsApp Hook
                                  </button>
                                </div>
                              ) : (
                                <span className="text-slate-300 text-xs">No Actions Pending</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* TAB: pending */}
            {activeTab === "pending" && (
              <div className="space-y-4">
                <h3 className="text-base font-extrabold text-slate-900">
                  Transactions Awaiting Verification ({pendingInvoices.length})
                </h3>
                <p className="text-xs text-slate-500">
                  These residents paid on desktop/mobile and submitted reference IDs. Cross verify with the bank account statement, review uploaded screenshot, then click Approve to emit official receipt details.
                </p>

                {pendingInvoices.length === 0 ? (
                  <div className="bg-white border border-slate-100 rounded-3xl p-12 text-center text-slate-400">
                    <CheckCircle2 className="h-12 w-12 text-emerald-500 mx-auto mb-3" />
                    <h4 className="font-bold text-slate-800">No Pending Verifications</h4>
                    <p className="text-xs text-slate-400 mt-1">Outstanding collections queue is clear!</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {pendingInvoices.map((inv) => {
                      const flatDetails = flats.find((f) => f.id === inv.flatId);
                      return (
                        <div
                          key={inv.id}
                          className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm flex flex-col justify-between"
                        >
                          <div className="space-y-4">
                            {/* Flat Card Header */}
                            <div className="flex justify-between items-center bg-slate-50 p-3 rounded-2xl">
                              <div>
                                <h4 className="font-black text-slate-900">Flat {inv.flatId}</h4>
                                <p className="text-xs text-slate-500 font-bold">
                                  {flatDetails?.residentName || "Resident"}
                                </p>
                              </div>
                              <div className="text-right">
                                <span className="text-base font-extrabold text-slate-800 block">
                                  ₹{inv.amount.toLocaleString()}
                                </span>
                                <span className="text-[10px] text-slate-400 block font-bold uppercase tracking-wider">
                                  {inv.month}
                                </span>
                              </div>
                            </div>

                            {/* Reference Text block */}
                            <div className="space-y-1">
                              <span className="text-[10px] uppercase font-semibold text-slate-400 tracking-wider">
                                Submitted Reference ID
                              </span>
                              <div className="font-mono text-sm font-bold text-indigo-700 bg-indigo-50/50 p-2.5 rounded-xl border border-indigo-100/30 flex justify-between items-center">
                                {inv.transactionRef}
                                <span className="text-[9px] font-bold text-slate-400">12 digit UPI</span>
                              </div>
                              <p className="text-[10px] text-slate-400 mt-1">
                                Submitted at: {inv.paidAt ? new Date(inv.paidAt).toLocaleString() : "N/A"}
                              </p>
                            </div>

                            {/* Image Attachment Preview */}
                            <div>
                              <span className="block text-[10px] uppercase font-semibold text-slate-400 tracking-wider mb-1.5">
                                Screenshot Upload Attachment
                              </span>
                              {inv.screenshotUrl ? (
                                <div className="relative group rounded-2xl overflow-hidden border border-slate-200 cursor-pointer bg-slate-50">
                                  <img
                                    src={inv.screenshotUrl}
                                    alt="Receipt Screenshot Proof"
                                    className="h-32 w-full object-cover group-hover:opacity-85 transition"
                                  />
                                  <button
                                    onClick={() => setSelectedProofUrl(inv.screenshotUrl || null)}
                                    className="absolute inset-0 flex items-center justify-center gap-1.5 bg-slate-900/40 text-white text-xs font-bold opacity-0 group-hover:opacity-105 transition"
                                  >
                                    <Eye className="h-4 w-4" /> Expand Receipt Glass
                                  </button>
                                </div>
                              ) : (
                                <div className="p-4 rounded-2xl border border-slate-150 bg-slate-50/50 text-center text-xs font-semibold text-slate-400">
                                  No screenshot uploaded by resident (Using manual ref entry)
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="mt-6 pt-4 border-t border-slate-100 flex gap-2">
                            {inv.screenshotUrl && (
                              <button
                                onClick={() => setSelectedProofUrl(inv.screenshotUrl || null)}
                                className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-100 bg-white shadow-sm"
                              >
                                View full proof
                              </button>
                            )}
                            <button
                              onClick={() => handleApprovePayment(inv.id)}
                              className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-md shadow-emerald-200 transition"
                            >
                              <FileCheck className="h-4 w-4" />
                              Approve Receipt
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* TAB: logs */}
            {activeTab === "logs" && (
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <h3 className="text-base font-extrabold text-slate-900">Sent Notification & Reminder Logs</h3>
                  <button
                    onClick={onRefresh}
                    className="text-xs text-indigo-600 font-bold hover:underline"
                  >
                    Sync Logs
                  </button>
                </div>
                <p className="text-xs text-slate-400">
                  Track dynamic notifications, automatically generated billing logs, and WhatsApp deep links recorded on resident triggers.
                </p>

                <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
                  {notifications.length === 0 ? (
                    <div className="text-center py-12 text-slate-400">
                      No notifications recorded yet.
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {notifications
                        .slice()
                        .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
                        .map((notif) => {
                          const tagColors = {
                            "In-App": "bg-slate-100 text-slate-700 border-slate-200",
                            WhatsApp: "bg-emerald-100 text-emerald-800 border-emerald-200",
                            SMS: "bg-blue-100 text-blue-800 border-blue-200",
                          };

                          return (
                            <div key={notif.id} className="p-4 hover:bg-slate-50/50 transition flex items-start gap-3 text-xs leading-relaxed">
                              <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold border shrink-0 ${tagColors[notif.channel]}`}>
                                {notif.channel}
                              </span>
                              <div className="flex-1 space-y-1">
                                <div className="flex justify-between items-center">
                                  <span className="font-bold text-slate-800">Unit: {notif.flatId} ({notif.month})</span>
                                  <span className="text-[10px] text-slate-400">
                                    {new Date(notif.timestamp).toLocaleString()}
                                  </span>
                                </div>
                                <p className="text-slate-600 font-medium">{notif.message}</p>
                              </div>
                            </div>
                          );
                        })}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB: billing */}
            {activeTab === "billing" && (
              <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-6 max-w-xl mx-auto space-y-6">
                <div className="space-y-2">
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                    <Calendar className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-extrabold text-slate-900">Trigger Monthly Bills Generation</h3>
                  <p className="text-xs text-slate-400 leading-relaxed font-semibold">
                    Bulk-generate outstanding maintenance bills for the society apartments. On click, invoice placeholders will be logged as UNPAID ledger rows in resident dashboards, and automated push notices will occur.
                  </p>
                </div>

                {billingMsg && (
                  <div className="p-3 bg-indigo-50 border border-indigo-100 text-xs text-indigo-700 font-bold rounded-xl whitespace-pre-line leading-relaxed">
                    {billingMsg}
                  </div>
                )}

                <form onSubmit={handleGenerateBills} className="space-y-4">
                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Billing Month Title</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. July 2026"
                      value={billingMonth}
                      onChange={(e) => setBillingMonth(e.target.value)}
                      className="w-full border border-slate-200 bg-white rounded-xl px-4 py-3 text-sm font-semibold"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Due Date</label>
                    <input
                      type="date"
                      required
                      value={billingDueDate}
                      onChange={(e) => setBillingDueDate(e.target.value)}
                      className="w-full border border-slate-200 bg-white rounded-xl px-4 py-3 text-sm font-semibold"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={billingLoading}
                    className="w-full py-3.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm shadow-md transition disabled:opacity-50"
                  >
                    {billingLoading ? "Generating Invoices..." : "Generate Invoices for All Houses"}
                  </button>
                </form>
              </div>
            )}

            {/* TAB: expenses */}
            {activeTab === "expenses" && (
              <div className="space-y-6">
                {/* Header card with action */}
                <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <Coins className="h-5 w-5 text-emerald-600" />
                      <h3 className="text-base font-extrabold text-slate-900">Paid Utility Bills Ledger</h3>
                    </div>
                    <p className="text-xs text-slate-400 mt-1">
                      Log details of payments made to Electricity, Motor Pump maintenance, and Water tanker supply. Residents can view this for 100% transpacency.
                    </p>
                  </div>
                  <button
                    onClick={() => setShowAddUtility(!showAddUtility)}
                    className="inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs transition"
                  >
                    <PlusCircle className="h-4 w-4" />
                    {showAddUtility ? "Dismiss Form" : "Log New Utility Bill"}
                  </button>
                </div>

                {/* Log Utility Form */}
                <AnimatePresence>
                  {showAddUtility && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="bg-white rounded-3xl border border-slate-100 p-6 overflow-hidden shadow-sm space-y-4"
                    >
                      <h4 className="text-xs font-black uppercase tracking-widest text-slate-400">Log Society Utility Expenditures</h4>
                      {utilityError && (
                        <p className="p-3 bg-rose-50 border border-rose-100 text-rose-700 text-xs font-bold rounded-xl">{utilityError}</p>
                      )}

                      <form onSubmit={handleAddUtility} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Utility Expense Type</label>
                          <select
                            value={utilityType}
                            onChange={(e) => setUtilityType(e.target.value as any)}
                            className="w-full border border-slate-200 bg-slate-50 rounded-xl px-3.5 py-2.5 text-xs font-semibold outline-none focus:border-indigo-500 cursor-pointer"
                          >
                            <option value="Electricity">⚡ Electricity Bill</option>
                            <option value="Motor">🔧 Motor Maintenance / Bill</option>
                            <option value="Water">💧 Water Tanker & Taxes Bill</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Billing Month</label>
                          <select
                            value={utilityMonth}
                            onChange={(e) => setUtilityMonth(e.target.value)}
                            className="w-full border border-slate-200 bg-slate-50 rounded-xl px-3.5 py-2.5 text-xs font-semibold outline-none focus:border-indigo-500 cursor-pointer"
                          >
                            <option value="April 2026">April 2026</option>
                            <option value="May 2026">May 2026</option>
                            <option value="June 2026">June 2026</option>
                            <option value="July 2026">July 2026</option>
                            <option value="August 2026">August 2026</option>
                            <option value="September 2026">September 2026</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Total Bill Amount Paid (₹)</label>
                          <input
                            type="number"
                            required
                            placeholder="e.g. 4500"
                            value={utilityAmount}
                            onChange={(e) => setUtilityAmount(e.target.value)}
                            className="w-full border border-slate-200 bg-slate-50 rounded-xl px-3.5 py-2.5 text-xs font-semibold outline-none focus:border-indigo-500"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Date Paid</label>
                          <input
                            type="date"
                            required
                            value={utilityPaidDate}
                            onChange={(e) => setUtilityPaidDate(e.target.value)}
                            className="w-full border border-slate-200 bg-slate-50 rounded-xl px-3.5 py-2.5 text-xs font-semibold outline-none focus:border-indigo-500"
                          />
                        </div>

                        <div className="md:col-span-2">
                          <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Bank Reference / UPI Transaction ID</label>
                          <input
                            type="text"
                            required
                            placeholder="e.g. TXN923184920"
                            value={utilityReferenceId}
                            onChange={(e) => setUtilityReferenceId(e.target.value)}
                            className="w-full border border-slate-200 bg-slate-50 rounded-xl px-3.5 py-2.5 text-xs font-semibold outline-none focus:border-indigo-500"
                          />
                        </div>

                        <div className="md:col-span-2">
                          <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">
                            Upload Paid Bill / Receipt Copy (Optional)
                          </label>
                          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 bg-slate-50 border border-slate-200 border-dashed rounded-2xl p-4">
                            <div className="relative flex items-center justify-center bg-white border border-slate-200 rounded-xl px-4 py-2.5 shadow-sm hover:bg-slate-50 active:bg-slate-100 transition duration-150 cursor-pointer text-center">
                              <input
                                type="file"
                                accept="image/*,application/pdf"
                                onChange={handleUtilityFileChange}
                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                id="utility-file-upload"
                              />
                              <span className="text-xs font-bold text-slate-700 flex items-center gap-2">
                                📁 Choose File / Attachment
                              </span>
                            </div>
                            <div className="flex-1 min-w-0">
                              {utilityUploadProgress ? (
                                <span className="text-xs font-bold text-slate-400 animate-pulse">Scanning file metadata...</span>
                              ) : utilityAttachment ? (
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-xs font-bold text-emerald-600 truncate flex items-center gap-1.5">
                                    <Check className="h-4 w-4 shrink-0" /> Bill document attached successfully!
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => setUtilityAttachment(null)}
                                    className="text-xs text-rose-500 hover:text-rose-600 font-bold shrink-0 hover:underline"
                                  >
                                    Remove Attachment
                                  </button>
                                </div>
                              ) : (
                                <span className="text-[11px] text-slate-400 font-medium">Add scan snapshot, screen receipt, or bill statement PDF (Max size 10MB)</span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="md:col-span-2">
                          <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Description / Notes detailing expense</label>
                          <textarea
                            rows={2}
                            placeholder="e.g. Cleared MSEB power charges for Elevator, lobby lamps & lift motor rooms."
                            value={utilityNotes}
                            onChange={(e) => setUtilityNotes(e.target.value)}
                            className="w-full border border-slate-200 bg-slate-50 rounded-xl px-3.5 py-2.5 text-xs font-medium outline-none focus:border-indigo-500"
                          />
                        </div>

                        <div className="md:col-span-2 flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setShowAddUtility(false)}
                            className="py-2.5 px-4 rounded-xl border border-slate-200 text-slate-600 font-semibold text-xs hover:bg-slate-50"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            disabled={utilityLoading}
                            className="py-2.5 px-6 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md transition disabled:opacity-50"
                          >
                            {utilityLoading ? "Saving..." : "Log Bill Payment"}
                          </button>
                        </div>
                      </form>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Cumulative Breakdown Stats */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="bg-white border border-slate-100 rounded-3xl p-5 shadow-sm space-y-1">
                    <div className="flex items-center gap-2 text-amber-650">
                      <Zap className="h-4 w-4" />
                      <span className="text-xs font-bold text-slate-400 uppercase tracking-wide">Electricity Paid</span>
                    </div>
                    <div className="text-xl font-black text-slate-900 mt-2">
                      ₹{(utilityBills || [])
                        .filter((b) => b.type === "Electricity")
                        .reduce((sum, b) => sum + b.amount, 0)
                        .toLocaleString("en-IN")}
                    </div>
                    <p className="text-[10px] text-slate-400">Total spent from society treasury reserves</p>
                  </div>

                  <div className="bg-white border border-slate-100 rounded-3xl p-5 shadow-sm space-y-1">
                    <div className="flex items-center gap-2 text-indigo-650">
                      <Wrench className="h-4 w-4" />
                      <span className="text-xs font-bold text-slate-400 uppercase tracking-wide">Motor Maintenance</span>
                    </div>
                    <div className="text-xl font-black text-slate-900 mt-2">
                      ₹{(utilityBills || [])
                        .filter((b) => b.type === "Motor")
                        .reduce((sum, b) => sum + b.amount, 0)
                        .toLocaleString("en-IN")}
                    </div>
                    <p className="text-[10px] text-slate-400">Pump maintenance and filter cleaning service</p>
                  </div>

                  <div className="bg-white border border-slate-100 rounded-3xl p-5 shadow-sm space-y-1">
                    <div className="flex items-center gap-2 text-sky-650">
                      <Droplet className="h-4 w-4" />
                      <span className="text-xs font-bold text-slate-400 uppercase tracking-wide">Water Supplies</span>
                    </div>
                    <div className="text-xl font-black text-slate-900 mt-2">
                      ₹{(utilityBills || [])
                        .filter((b) => b.type === "Water")
                        .reduce((sum, b) => sum + b.amount, 0)
                        .toLocaleString("en-IN")}
                    </div>
                    <p className="text-[10px] text-slate-400">Regular municipal charges & tanker backup bills</p>
                  </div>
                </div>

                {/* Ledger Listing and Actions */}
                <div className="bg-white border border-slate-100 rounded-3xl shadow-sm overflow-hidden">
                  <div className="p-5 border-b border-slate-100 flex items-center justify-between">
                    <h4 className="text-xs font-black uppercase tracking-widest text-slate-500">History of Utility Invoices Sent ({utilityBills?.length || 0})</h4>
                  </div>
                  {(!utilityBills || utilityBills.length === 0) ? (
                    <div className="p-12 text-center text-slate-400">
                      <Coins className="h-8 w-8 mx-auto opacity-50 mb-1" />
                      No utility bills logged yet. Click "Log New Utility Bill" to begin tracking.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-slate-50/75 border-b border-slate-100 text-[10px] uppercase font-bold text-slate-400">
                            <th className="py-3.5 px-5">Expense Category</th>
                            <th className="py-3.5 px-5">Billing Month</th>
                            <th className="py-3.5 px-5">Amount Paid</th>
                            <th className="py-3.5 px-5">Payment Date</th>
                            <th className="py-3.5 px-5">Bank Ref / ID</th>
                            <th className="py-3.5 px-5">Receipt Slips</th>
                            <th className="py-3.5 px-5">Expense Notes</th>
                            <th className="py-3.5 px-5 text-right">Delete</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-xs font-medium text-slate-700">
                          {utilityBills.map((bill) => (
                            <tr key={bill.id} className="hover:bg-slate-50/50 transition">
                              <td className="py-4 px-5">
                                <span className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-lg border text-[10px] font-bold ${
                                  bill.type === "Electricity" ? "bg-amber-50 text-amber-700 border-amber-100" :
                                  bill.type === "Motor" ? "bg-indigo-50 text-indigo-700 border-indigo-100" :
                                  "bg-sky-50 text-sky-700 border-sky-100"
                                }`}>
                                  {bill.type === "Electricity" && <Zap className="h-3 w-3" />}
                                  {bill.type === "Motor" && <Wrench className="h-3 w-3" />}
                                  {bill.type === "Water" && <Droplet className="h-3 w-3" />}
                                  {bill.type}
                                </span>
                              </td>
                              <td className="py-4 px-5 font-semibold text-slate-900">{bill.month}</td>
                              <td className="py-4 px-5 font-bold text-slate-900">₹{bill.amount.toLocaleString("en-IN")}</td>
                              <td className="py-4 px-5 text-slate-500">{new Date(bill.paidDate).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</td>
                              <td className="py-4 px-5 font-mono text-[10px] text-slate-400 font-bold uppercase">{bill.referenceId}</td>
                              <td className="py-4 px-5">
                                {bill.attachment ? (
                                  <button
                                    type="button"
                                    onClick={() => setSelectedProofUrl(bill.attachment || null)}
                                    className="inline-flex items-center gap-1 text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-2 py-1 rounded-lg border border-emerald-100 font-bold text-[10px] transition"
                                  >
                                    📄 View Receipt
                                  </button>
                                ) : (
                                  <span className="text-slate-400 italic text-[11px]">No Receipt</span>
                                )}
                              </td>
                              <td className="py-4 px-5 text-slate-500 max-w-[200px] truncate" title={bill.notes}>{bill.notes || "—"}</td>
                              <td className="py-4 px-5 text-right">
                                <button
                                  type="button"
                                  onClick={() => handleDeleteUtility(bill.id)}
                                  className="p-1 px-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-lg border border-rose-100 hover:border-rose-200 transition"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB: settings */}
            {activeTab === "settings" && (
              <div className="bg-white rounded-3xl border border-slate-100 p-6 max-w-xl mx-auto space-y-6">
                <div className="space-y-2">
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                    <Settings className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-extrabold text-slate-900">Society Config Settings</h3>
                  <p className="text-xs text-slate-400">
                    Update society VPA (merchant UPI Address) to route peer-to-peer invoice transfers, treasurer profiles, and contacts.
                  </p>
                </div>

                {cfgSuccess && (
                  <div className="p-3 bg-emerald-50 border border-emerald-100 text-xs text-emerald-700 font-bold rounded-xl">
                    ✅ Config updated successfully on server disk!
                  </div>
                )}

                <form onSubmit={handleUpdateConfig} className="space-y-4">
                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Society Registered Name</label>
                    <input
                      type="text"
                      required
                      value={cfgName}
                      onChange={(e) => setCfgName(e.target.value)}
                      className="w-full border border-slate-200 bg-white rounded-xl px-4 py-3 text-sm font-semibold"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Society UPI ID (VPA Address)*</label>
                    <input
                      type="text"
                      required
                      value={cfgVpa}
                      onChange={(e) => setCfgVpa(e.target.value)}
                      className="w-full border border-slate-200 bg-white rounded-xl px-4 py-3 text-sm font-semibold"
                    />
                    <p className="text-[10px] text-slate-400 mt-1">
                      Critical: Standard QR codes and mobile deep links route to this ID. Use a valid address (e.g., bhidecoop@upi).
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Secretary/Treasurer Name</label>
                      <input
                        type="text"
                        required
                        value={cfgTreasurer}
                        onChange={(e) => setCfgTreasurer(e.target.value)}
                        className="w-full border border-slate-200 bg-white rounded-xl px-4 py-3 text-sm font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Treasurer Phone Contact</label>
                      <input
                        type="text"
                        required
                        value={cfgPhone}
                        onChange={(e) => setCfgPhone(e.target.value)}
                        className="w-full border border-slate-200 bg-white rounded-xl px-4 py-3 text-sm font-semibold"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm shadow-md transition"
                  >
                    Save Config Settings
                  </button>
                </form>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Screenshot full layout overlay preview modal */}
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
                  <p className="text-xs text-slate-400 text-center max-w-xs">The treasurer uploaded this official utility transaction invoice copy as a PDF document.</p>
                  <a
                    href={selectedProofUrl}
                    download="society-utility-bill.pdf"
                    className="py-2.5 px-6 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md transition inline-flex items-center gap-1.5"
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
