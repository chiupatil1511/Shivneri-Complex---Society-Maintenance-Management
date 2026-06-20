/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { motion } from "motion/react";
import { Shield, KeyRound, Building2, UserCheck, HelpCircle, ArrowRight } from "lucide-react";
import { Flat } from "../types";

interface LoginScreenProps {
  onResidentLoginSuccess: (flat: Flat) => void;
  onAdminLoginSuccess: (admin: { name: string; role: string }) => void;
  flats: Flat[];
  treasurerName: string;
}

export default function LoginScreen({
  onResidentLoginSuccess,
  onAdminLoginSuccess,
  flats,
  treasurerName,
}: LoginScreenProps) {
  const [activeTab, setActiveTab] = useState<"resident" | "treasurer">("resident");
  
  // Resident credentials
  const [selectedFlat, setSelectedFlat] = useState("");
  const [residentPin, setResidentPin] = useState("");
  const [otpMode, setOtpMode] = useState(false);
  const [phoneInput, setPhoneInput] = useState("");
  const [mockOtp, setMockOtp] = useState("");
  const [simulatedOtp, setSimulatedOtp] = useState<string | null>(null);

  // Treasurer credentials
  const [treasurerPin, setTreasurerPin] = useState("");

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Handles quick select auto-fill
  const handleQuickFill = (flatId: string, pin: string, role: "resident" | "treasurer") => {
    setError("");
    if (role === "resident") {
      setActiveTab("resident");
      setSelectedFlat(flatId);
      setResidentPin(pin);
      setOtpMode(false);
    } else {
      setActiveTab("treasurer");
      setTreasurerPin(pin);
    }
  };

  // Trigger simulated OTP
  const handleRequestOtp = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!phoneInput) {
      setError("Please enter your registered 10-digit mobile number.");
      return;
    }
    const match = flats.find(f => f.phone === phoneInput.trim());
    if (!match) {
      setError("This phone number is not registered in the society directory.");
      return;
    }
    
    setLoading(true);
    setTimeout(() => {
      const generated = Math.floor(1000 + Math.random() * 9000).toString();
      setSimulatedOtp(generated);
      setOtpMode(true);
      setLoading(false);
      setSelectedFlat(match.id);
    }, 800);
  };

  // Handles Resident Submit (either PIN or OTP)
  const handleResidentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      if (otpMode) {
        if (!mockOtp) {
          setError("Please enter the 4-digit OTP.");
          setLoading(false);
          return;
        }
        if (mockOtp !== simulatedOtp) {
          setError("Incorrect OTP. Please enter the code shown in the banner.");
          setLoading(false);
          return;
        }
        
        // Find flat by ID
        const finalFlat = flats.find(f => f.id === selectedFlat);
        if (finalFlat) {
          onResidentLoginSuccess(finalFlat);
        } else {
          setError("An error occurred during verification.");
        }
      } else {
        if (!selectedFlat || !residentPin) {
          setError("Please select your Flat ID and provide your 4-digit PIN.");
          setLoading(false);
          return;
        }

        const res = await fetch("/api/login/resident", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ flatId: selectedFlat, pin: residentPin }),
        });

        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "Authentication failed.");
        } else {
          onResidentLoginSuccess(data.flat);
        }
      }
    } catch (err) {
      setError("Could not connect to the society server.");
    } finally {
      setLoading(false);
    }
  };

  // Handles Treasurer Submit
  const handleTreasurerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    if (!treasurerPin) {
      setError("Please enter the 4-digit Treasurer access code.");
      setLoading(false);
      return;
    }

    try {
      const res = await fetch("/api/login/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: treasurerPin }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid Access Code.");
      } else {
        onAdminLoginSuccess(data.user);
      }
    } catch (err) {
      setError("Could not connect to the society server.");
    } finally {
      setLoading(false);
    }
  };

  // Predefined sandbox profiles for quick playtesting
  const quickProfiles = [
    { name: "Jethalal Gada", flatId: "A-101", pin: "1234", phone: "9820012345", desc: "Outstanding bill for current month", tag: "June Pending", tagColor: "bg-amber-100 text-amber-700 border-amber-200" },
    { name: "Taarak Mehta", flatId: "A-302", pin: "1111", phone: "9820054321", desc: "All invoices cleared up-to-date", tag: "Fully Clear", tagColor: "bg-emerald-100 text-emerald-700 border-emerald-200" },
    { name: "Hansraj Hathi", flatId: "B-102", pin: "2026", phone: "9821122334", desc: "Submitted reference, awaiting verification", tag: "Approval Pending", tagColor: "bg-indigo-100 text-indigo-700 border-indigo-200" },
    { name: "Patrakar Popatlal", flatId: "C-401", pin: "0007", phone: "9820044444", desc: "Unpaid across entire financial year", tag: "High Arrears", tagColor: "bg-rose-100 text-rose-700 border-rose-200" },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between py-12 px-4 sm:px-6 lg:px-8 font-sans">
      <div className="max-w-md w-full mx-auto flex-grow flex flex-col justify-center">
        {/* Brand Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center h-16 w-16 rounded-2xl bg-emerald-600 text-white mb-4 shadow-lg shadow-emerald-200">
            <Building2 className="h-9 w-9" />
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
            Shivneri Complex
          </h1>
          <p className="mt-1.5 text-sm text-slate-500 font-medium uppercase tracking-wide">
            Society Maintenance Management
          </p>
        </div>

        {/* Banner with OTP simulation */}
        {simulatedOtp && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-4 bg-blue-50 border border-blue-200 text-blue-800 rounded-xl p-3.5 text-xs text-center shadow-sm"
          >
            <p className="font-semibold">📞 [SIMULATED SMS GATEWAY]</p>
            <p className="mt-0.5">
              OTP sent to registered phone number: <span className="font-bold underline text-blue-900">{simulatedOtp}</span>
            </p>
          </motion.div>
        )}

        {/* Login Tab Card */}
        <div className="bg-white rounded-3xl border border-slate-100 shadow-xl shadow-slate-100/50 overflow-hidden">
          {/* Tabs */}
          <div className="flex border-b border-slate-100 bg-slate-50/50 p-2">
            <button
              onClick={() => {
                setActiveTab("resident");
                setError("");
              }}
              className={`flex-1 py-3 text-center text-sm font-semibold rounded-2xl transition-all duration-200 ${
                activeTab === "resident"
                  ? "bg-white text-slate-900 shadow-sm border border-slate-100"
                  : "text-slate-500 hover:text-slate-900"
              }`}
            >
              Resident Portal
            </button>
            <button
              onClick={() => {
                setActiveTab("treasurer");
                setError("");
              }}
              className={`flex-1 py-3 text-center text-sm font-semibold rounded-2xl transition-all duration-200 ${
                activeTab === "treasurer"
                  ? "bg-white text-slate-900 shadow-sm border border-slate-100"
                  : "text-slate-500 hover:text-slate-900"
              }`}
            >
              Hon. Treasurer ({treasurerName.split(" ")[1] || "Bhide"})
            </button>
          </div>

          {/* Form wrapper */}
          <div className="p-8">
            {error && (
              <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-100 text-xs text-rose-700 font-medium">
                {error}
              </div>
            )}

            {activeTab === "resident" ? (
              <form onSubmit={otpMode ? handleResidentSubmit : (e) => e.preventDefault()}>
                {!otpMode ? (
                  <div className="space-y-5">
                    {/* Select Flat Number */}
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                        Select Flat Number
                      </label>
                      <div className="relative">
                        <select
                          value={selectedFlat}
                          onChange={(e) => setSelectedFlat(e.target.value)}
                          className="block w-full rounded-2xl border-slate-200 bg-white py-3.5 pl-4 pr-10 text-sm font-medium text-slate-800 shadow-sm focus:border-emerald-500 focus:outline-none transition"
                        >
                          <option value="">-- Choose flat (e.g. A-101) --</option>
                          {flats.map((flat) => (
                            <option key={flat.id} value={flat.id}>
                              Flat {flat.id} — {flat.residentName}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Resident 4-digit PIN */}
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider">
                          Secure 4-Digit PIN
                        </label>
                        <button
                          type="button"
                          onClick={() => setOtpMode(true)}
                          className="text-xs text-emerald-600 font-semibold hover:underline"
                        >
                          Login with Phone + OTP
                        </button>
                      </div>
                      <div className="relative">
                        <span className="absolute inset-y-0 left-0 flex items-center pl-4 text-slate-400">
                          <KeyRound className="h-4 w-4" />
                        </span>
                        <input
                          type="password"
                          maxLength={4}
                          placeholder="••••"
                          value={residentPin}
                          onChange={(e) => setResidentPin(e.target.value.replace(/\D/g, ""))}
                          className="block w-full rounded-2xl border-slate-200 py-3.5 pl-11 pr-4 text-sm font-semibold tracking-widest text-slate-800 shadow-sm focus:border-emerald-500 focus:outline-none transition"
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleResidentSubmit}
                      disabled={loading || !selectedFlat || residentPin.length < 4}
                      className="w-full flex items-center justify-center gap-2 py-3.5 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm shadow-md shadow-emerald-100 transition disabled:opacity-50 disabled:pointer-events-none"
                    >
                      {loading ? "Verifying..." : "Access My Ledger"}
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {/* Login with Phone Number State */}
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider">
                          Registered Phone Number
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            setOtpMode(false);
                            setSimulatedOtp(null);
                          }}
                          className="text-xs text-emerald-600 font-semibold hover:underline"
                        >
                          Use Flat PIN instead
                        </button>
                      </div>
                      <div className="relative">
                        <span className="absolute inset-y-0 left-0 flex items-center pl-4 text-slate-400">
                          <HelpCircle className="h-4 w-4" />
                        </span>
                        <input
                          type="text"
                          maxLength={10}
                          placeholder="Enter 10-digit Phone No."
                          value={phoneInput}
                          onChange={(e) => setPhoneInput(e.target.value.replace(/\D/g, ""))}
                          className="block w-full rounded-2xl border-slate-200 py-3.5 pl-11 pr-4 text-sm text-slate-800 shadow-sm focus:border-emerald-500 focus:outline-none transition"
                        />
                      </div>
                    </div>

                    {simulatedOtp ? (
                      <div>
                        <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                          4-Digit OTP Code
                        </label>
                        <input
                          type="text"
                          maxLength={4}
                          placeholder="Enter SMS OTP"
                          value={mockOtp}
                          onChange={(e) => setMockOtp(e.target.value.replace(/\D/g, ""))}
                          className="block w-full text-center rounded-2xl border-slate-200 py-3 text-sm font-semibold tracking-widest text-slate-800 focus:border-emerald-500 focus:outline-none transition"
                        />
                        <button
                          type="submit"
                          disabled={loading || mockOtp.length < 4}
                          className="w-full mt-4 flex items-center justify-center py-3.5 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm transition"
                        >
                          Verify & Access Ledger
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={handleRequestOtp}
                        disabled={loading || phoneInput.length < 10}
                        className="w-full py-3.5 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm shadow-md shadow-emerald-500/10 transition disabled:opacity-50"
                      >
                        {loading ? "Generating OTP..." : "Get OTP via SMS"}
                      </button>
                    )}
                  </div>
                )}
              </form>
            ) : (
              // Treasurer Panel Login form
              <form onSubmit={handleTreasurerSubmit} className="space-y-5">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                    Treasurer Authorization PIN
                  </label>
                  <p className="text-xs text-slate-400 mb-3">
                    Authorized Managing Committee access only. Use code <code className="font-bold text-slate-600">1234</code>.
                  </p>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 flex items-center pl-4 text-slate-400">
                      <Shield className="h-4 w-4" />
                    </span>
                    <input
                      type="password"
                      maxLength={4}
                      placeholder="••••"
                      value={treasurerPin}
                      onChange={(e) => setTreasurerPin(e.target.value.replace(/\D/g, ""))}
                      className="block w-full rounded-2xl border-slate-200 py-3.5 pl-11 pr-4 text-sm font-semibold tracking-widest text-slate-800 shadow-sm focus:border-emerald-500 focus:outline-none transition"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading || treasurerPin.length < 4}
                  className="w-full flex items-center justify-center gap-2 py-3.5 px-4 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm shadow-md transition disabled:opacity-50"
                >
                  {loading ? "Authorizing..." : "Access Treasurer Dashboard"}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Quick Access Sandbox Profiles Block */}
        <div className="mt-8 bg-white border border-slate-100 rounded-3xl p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <UserCheck className="h-5 w-5 text-emerald-600" />
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide">
              Quick Setup Sandbox Profiles
            </h3>
          </div>
          <p className="text-xs text-slate-400 mb-4 leading-relaxed">
            Since this is real persistence on your server, click any resident profile to automatically fill credentials and explore different ledger scenarios.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {quickProfiles.map((p) => (
              <button
                key={p.flatId}
                onClick={() => handleQuickFill(p.flatId, p.pin, "resident")}
                className="text-left p-3.5 rounded-2xl border border-slate-100 bg-slate-50/50 hover:bg-white hover:border-emerald-200 transition-all text-xs group"
              >
                <div className="flex justify-between items-center mb-1.5">
                  <span className="font-bold text-slate-900 group-hover:text-emerald-700">
                    Flat {p.flatId}
                  </span>
                  <span className={`px-1.5 py-0.5 rounded text-[10px] font-semibold border ${p.tagColor}`}>
                    {p.tag}
                  </span>
                </div>
                <div className="font-medium text-slate-700">{p.name}</div>
                <div className="text-[10px] text-slate-400 mt-1">{p.desc}</div>
              </button>
            ))}
          </div>

          <div className="border-t border-slate-100 my-4 pt-4">
            <button
              onClick={() => handleQuickFill("", "1234", "treasurer")}
              className="w-full text-center p-3 sm:py-2.5 rounded-2xl border border-slate-100 bg-slate-900 text-white hover:bg-slate-800 transition text-xs font-bold"
            >
              👑 Launch as Admin Treasurer (PIN: 1234)
            </button>
          </div>
        </div>
      </div>

      {/* Footer Info */}
      <div className="text-center mt-8">
        <p className="text-xs text-slate-400 font-medium">
          Powered by Secure Instant P2P UPI Payment Engine
        </p>
        <p className="text-[10px] text-slate-300 mt-1">
          Zero Transaction Fees • Direct Society Account Settlement (IMPS/UPI)
        </p>
      </div>
    </div>
  );
}
