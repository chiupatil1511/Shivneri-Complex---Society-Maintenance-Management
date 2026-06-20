/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { Flat, Invoice, NotificationLog, SocietyConfig, UtilityBill } from "./types";
import LoginScreen from "./components/LoginScreen";
import ResidentDashboard from "./components/ResidentDashboard";
import AdminDashboard from "./components/AdminDashboard";
import { Building2, ShieldAlert } from "lucide-react";

interface AppState {
  config: SocietyConfig;
  flats: Flat[];
  invoices: Invoice[];
  notifications: NotificationLog[];
  utilityBills: UtilityBill[];
}

export default function App() {
  const [appState, setAppState] = useState<AppState | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  
  // Track authenticated user
  const [user, setUser] = useState<{
    role: "Resident" | "Treasurer";
    flatId?: string;
    flat?: Flat;
    name: string;
  } | null>(null);

  // Sync state from server
  const fetchState = async () => {
    try {
      const res = await fetch("/api/state");
      if (!res.ok) {
        throw new Error("Failed to receive society records.");
      }
      const data: AppState = await res.json();
      setAppState(data);
      setError("");
    } catch (err: any) {
      setError(err.message || "Could not retrieve records from the server.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchState();
  }, []);

  const handleResidentLoginSuccess = (flat: Flat) => {
    setUser({
      role: "Resident",
      flatId: flat.id,
      flat: flat,
      name: flat.residentName,
    });
  };

  const handleAdminLoginSuccess = (admin: { name: string; role: string }) => {
    setUser({
      role: "Treasurer",
      name: admin.name,
    });
  };

  const handleLogout = () => {
    setUser(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center font-sans">
        <div className="space-y-4 text-center">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-600 text-white animate-pulse">
            <Building2 className="h-6 w-6" />
          </div>
          <p className="text-sm text-slate-500 font-semibold animate-pulse">
            Connecting to Shivneri Complex Management...
          </p>
        </div>
      </div>
    );
  }

  if (error || !appState) {
    return (
      <div className="min-h-screen bg-rose-50 flex flex-col items-center justify-center font-sans p-6 text-center">
        <div className="max-w-md bg-white border border-rose-100 rounded-3xl p-8 shadow-xl space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-100 text-rose-600">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h2 className="text-lg font-bold text-slate-900">Connection Failed</h2>
          <p className="text-xs text-slate-500 font-medium leading-relaxed">
            {error || "The Society server returned an unresolved block response."}
          </p>
          <button
            onClick={() => {
              setLoading(true);
              fetchState();
            }}
            className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition shadow-sm"
          >
            Retry Connecting
          </button>
        </div>
      </div>
    );
  }

  // Determine current active dashboard
  return (
    <div className="bg-slate-50 min-h-screen">
      {user ? (
        user.role === "Resident" && user.flat ? (
          <ResidentDashboard
            flat={user.flat}
            invoices={appState.invoices}
            notifications={appState.notifications}
            societyConfig={appState.config}
            utilityBills={appState.utilityBills}
            onLogout={handleLogout}
            onPaymentSubmitted={fetchState}
          />
        ) : (
          <AdminDashboard
            adminUser={{ name: user.name, role: "Treasurer" }}
            flats={appState.flats}
            invoices={appState.invoices}
            notifications={appState.notifications}
            societyConfig={appState.config}
            utilityBills={appState.utilityBills}
            onLogout={handleLogout}
            onRefresh={fetchState}
          />
        )
      ) : (
        <LoginScreen
          flats={appState.flats}
          onResidentLoginSuccess={handleResidentLoginSuccess}
          onAdminLoginSuccess={handleAdminLoginSuccess}
          treasurerName={appState.config.treasurerName}
        />
      )}
    </div>
  );
}
