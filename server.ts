/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from "express";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import { Flat, Invoice, NotificationLog, SocietyConfig, UtilityBill } from "./src/types.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DB_PATH = path.join(__dirname, "db.json");

// Helper to load/save database state
interface DBState {
  config: SocietyConfig;
  flats: Flat[];
  invoices: Invoice[];
  notifications: NotificationLog[];
  utilityBills: UtilityBill[];
}

const DEFAULT_CONFIG: SocietyConfig = {
  name: "Shivneri Complex",
  vpa: "gokuldhamcoop@okicici",
  treasurerName: "Aatmaram Bhide",
  treasurerPhone: "+919820011111",
};

const DEFAULT_UTILITY_BILLS: UtilityBill[] = [
  { id: "UTIL-001", type: "Electricity", amount: 4200, month: "April 2026", paidDate: "2026-04-10", referenceId: "TXNELEC0426", notes: "Paid MSEB bill for lift and common area power" },
  { id: "UTIL-002", type: "Motor", amount: 1800, month: "April 2026", paidDate: "2026-04-12", referenceId: "TXNMOTR0426", notes: "Submersible pump maintenance & coil oil replacement" },
  { id: "UTIL-003", type: "Water", amount: 2500, month: "April 2026", paidDate: "2026-04-14", referenceId: "TXNWATR0426", notes: "Municipal Tanker refill supply" },
  { id: "UTIL-004", type: "Electricity", amount: 4500, month: "May 2026", paidDate: "2026-05-10", referenceId: "TXNELEC0526", notes: "Lift and pump power peak summer charges" },
  { id: "UTIL-005", type: "Motor", amount: 1800, month: "May 2026", paidDate: "2026-05-12", referenceId: "TXNMOTR0526", notes: "Water plumbing motor repair service" },
  { id: "UTIL-006", type: "Water", amount: 2600, month: "May 2026", paidDate: "2026-05-14", referenceId: "TXNWATR0526", notes: "Standard water taxes & backup tanker supply" },
  { id: "UTIL-007", type: "Electricity", amount: 4900, month: "June 2026", paidDate: "2026-06-08", referenceId: "TXNELEC0626", notes: "Common lobby lights and elevator operations" },
  { id: "UTIL-008", type: "Motor", amount: 1800, month: "June 2026", paidDate: "2026-06-11", referenceId: "TXNMOTR0626", notes: "Monthly filter cleaning & motor oil service" },
  { id: "UTIL-009", type: "Water", amount: 2800, month: "June 2026", paidDate: "2026-06-15", referenceId: "TXNWATR0626", notes: "Additional emergency water bore charges" }
];

const DEFAULT_FLATS: Flat[] = [
  { id: "A-101", wing: "A", flatNo: "101", residentName: "Jethalal Gada", phone: "9820012345", pin: "1234", monthlyMaintenance: 3000, email: "jethalal@gadaelectronics.com" },
  { id: "A-302", wing: "A", flatNo: "302", residentName: "Taarak Mehta", phone: "9820054321", pin: "1111", monthlyMaintenance: 3000, email: "taarak@firebrigade.com" },
  { id: "B-102", wing: "B", flatNo: "102", residentName: "Dr. Hansraj Hathi", phone: "9821122334", pin: "2026", monthlyMaintenance: 2500, email: "dr.hathi@fatfree.com" },
  { id: "B-201", wing: "B", flatNo: "201", residentName: "Krishnan Iyer", phone: "9820099887", pin: "5678", monthlyMaintenance: 2500, email: "iyer@research.res" },
  { id: "B-303", wing: "B", flatNo: "303", residentName: "Aatmaram Bhide", phone: "9820011111", pin: "2222", monthlyMaintenance: 2500, email: "bhide.treasurer@gokuldham.com" },
  { id: "C-401", wing: "C", flatNo: "401", residentName: "Patrakar Popatlal", phone: "9820044444", pin: "0007", monthlyMaintenance: 2000, email: "popatlal@toofantax.com" },
];

const DEFAULT_INVOICES: Invoice[] = [
  // Jethalal Gada (A-101) - Paid April/May, June Unpaid
  { id: "INV-2026-04-A-101", flatId: "A-101", month: "April 2026", amount: 3000, dueDate: "2026-04-10", status: "PAID", transactionRef: "TXN98327492", paidAt: "2026-04-05T11:20:00Z", approvedAt: "2026-04-06T09:15:00Z", receiptNo: "REC-2026-001" },
  { id: "INV-2026-05-A-101", flatId: "A-101", month: "May 2026", amount: 3000, dueDate: "2026-05-10", status: "PAID", transactionRef: "TXN10293847", paidAt: "2026-05-08T18:45:00Z", approvedAt: "2026-05-09T10:00:00Z", receiptNo: "REC-2026-007" },
  { id: "INV-2026-06-A-101", flatId: "A-101", month: "June 2026", amount: 3000, dueDate: "2026-06-10", status: "UNPAID" },

  // Taarak Mehta (A-302) - Paid All
  { id: "INV-2026-04-A-302", flatId: "A-302", month: "April 2026", amount: 3000, dueDate: "2026-04-10", status: "PAID", transactionRef: "TXN88273921", paidAt: "2026-04-02T08:10:00Z", approvedAt: "2026-04-03T14:30:00Z", receiptNo: "REC-2026-002" },
  { id: "INV-2026-05-A-302", flatId: "A-302", month: "May 2026", amount: 3000, dueDate: "2026-05-10", status: "PAID", transactionRef: "TXN88301938", paidAt: "2026-05-03T09:12:00Z", approvedAt: "2026-05-03T15:20:00Z", receiptNo: "REC-2026-008" },
  { id: "INV-2026-06-A-302", flatId: "A-302", month: "June 2026", amount: 3000, dueDate: "2026-06-10", status: "PAID", transactionRef: "TXN88390192", paidAt: "2026-06-05T10:00:00Z", approvedAt: "2026-06-06T12:00:00Z", receiptNo: "REC-2026-015" },

  // Dr. Hansraj Hathi (B-102) - April Paid, May Pending Verify, June Unpaid
  { id: "INV-2026-04-B-102", flatId: "B-102", month: "April 2026", amount: 2500, dueDate: "2026-04-10", status: "PAID", transactionRef: "TXN10293849", paidAt: "2026-04-09T20:30:00Z", approvedAt: "2026-04-10T09:00:00Z", receiptNo: "REC-2026-003" },
  { id: "INV-2026-05-B-102", flatId: "B-102", month: "May 2026", amount: 2500, dueDate: "2026-05-10", status: "PENDING", transactionRef: "TXN77391039", paidAt: "2026-06-02T15:22:00Z" },
  { id: "INV-2026-06-B-102", flatId: "B-102", month: "June 2026", amount: 2500, dueDate: "2026-06-10", status: "UNPAID" },

  // Krishnan Iyer (B-201) - Paid April/May, June Unpaid
  { id: "INV-2026-04-B-201", flatId: "B-201", month: "April 2026", amount: 2500, dueDate: "2026-04-10", status: "PAID", transactionRef: "TXN33849102", paidAt: "2026-04-05T09:30:00Z", approvedAt: "2026-04-06T14:20:00Z", receiptNo: "REC-2026-004" },
  { id: "INV-2026-05-B-201", flatId: "B-201", month: "May 2026", amount: 2500, dueDate: "2026-05-10", status: "PAID", transactionRef: "TXN33984029", paidAt: "2026-05-09T14:15:00Z", approvedAt: "2026-05-10T11:15:00Z", receiptNo: "REC-2026-009" },
  { id: "INV-2026-06-B-201", flatId: "B-201", month: "June 2026", amount: 2500, dueDate: "2026-06-10", status: "UNPAID" },

  // Aatmaram Bhide (B-303) - Paid All
  { id: "INV-2026-04-B-303", flatId: "B-303", month: "April 2026", amount: 2500, dueDate: "2026-04-10", status: "PAID", transactionRef: "TXN44839201", paidAt: "2026-04-01T07:30:00Z", approvedAt: "2026-04-01T08:00:00Z", receiptNo: "REC-2026-005" },
  { id: "INV-2026-05-B-303", flatId: "B-303", month: "May 2026", amount: 2500, dueDate: "2026-05-10", status: "PAID", transactionRef: "TXN44920394", paidAt: "2026-05-01T07:45:00Z", approvedAt: "2026-05-01T08:30:00Z", receiptNo: "REC-2026-010" },
  { id: "INV-2026-06-B-303", flatId: "B-303", month: "June 2026", amount: 2500, dueDate: "2026-06-10", status: "PAID", transactionRef: "TXN55029302", paidAt: "2026-06-01T07:50:00Z", approvedAt: "2026-06-01T08:20:00Z", receiptNo: "REC-2026-016" },

  // Patrakar Popatlal (C-401) - Unpaid All!
  { id: "INV-2026-04-C-401", flatId: "C-401", month: "April 2026", amount: 2000, dueDate: "2026-04-10", status: "UNPAID" },
  { id: "INV-2026-05-C-401", flatId: "C-401", month: "May 2026", amount: 2000, dueDate: "2026-05-10", status: "UNPAID" },
  { id: "INV-2026-06-C-401", flatId: "C-401", month: "June 2026", amount: 2000, dueDate: "2026-06-10", status: "UNPAID" },
];

const DEFAULT_NOTIFICATIONS: NotificationLog[] = [
  { id: "NOT-001", flatId: "C-401", month: "April 2026", channel: "SMS", status: "Delivered", message: "Hello Popatlal, April maintenance bill of ₹2000 is outstanding. Please pay.", timestamp: "2026-04-12T10:00:00Z" },
  { id: "NOT-002", flatId: "C-401", month: "May 2026", channel: "WhatsApp", status: "Delivered", message: "Popatlal, May bill outstanding. Avoid late penalties. Shivneri Complex.", timestamp: "2026-05-15T12:30:00Z" },
];

function readDB(): DBState {
  try {
    if (fs.existsSync(DB_PATH)) {
      const raw = fs.readFileSync(DB_PATH, "utf-8");
      const parsed = JSON.parse(raw);
      if (!parsed.utilityBills) {
        parsed.utilityBills = DEFAULT_UTILITY_BILLS;
        fs.writeFileSync(DB_PATH, JSON.stringify(parsed, null, 2), "utf-8");
      }
      return parsed;
    }
  } catch (err) {
    console.error("Error reading db.json, returning defaults", err);
  }

  const initial: DBState = {
    config: DEFAULT_CONFIG,
    flats: DEFAULT_FLATS,
    invoices: DEFAULT_INVOICES,
    notifications: DEFAULT_NOTIFICATIONS,
    utilityBills: DEFAULT_UTILITY_BILLS,
  };
  writeDB(initial);
  return initial;
}

function writeDB(state: DBState) {
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(state, null, 2), "utf-8");
  } catch (err) {
    console.error("Error writing db.json", err);
  }
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Let's support larger payload for screenshot upload (base64 images)
  app.use(express.json({ limit: "15mb" }));
  app.use(express.urlencoded({ extended: true, limit: "15mb" }));

  // API Ends
  app.get("/api/state", (req, res) => {
    const db = readDB();
    res.json(db);
  });

  // Save config
  app.post("/api/config", (req, res) => {
    const { name, vpa, treasurerName, treasurerPhone } = req.body;
    const db = readDB();
    db.config = {
      name: name || db.config.name,
      vpa: vpa || db.config.vpa,
      treasurerName: treasurerName || db.config.treasurerName,
      treasurerPhone: treasurerPhone || db.config.treasurerPhone,
    };
    writeDB(db);
    res.json({ success: true, config: db.config });
  });

  // Resident Login
  app.post("/api/login/resident", (req, res) => {
    const { flatId, pin } = req.body;
    if (!flatId || !pin) {
      return res.status(400).json({ error: "Please enter your flat ID and PIN." });
    }

    const db = readDB();
    const flat = db.flats.find((f) => f.id.toLowerCase() === flatId.trim().toLowerCase());
    if (!flat) {
      return res.status(404).json({ error: "Flat not registered. Please contact the Treasurer." });
    }

    if (flat.pin !== pin.trim()) {
      return res.status(401).json({ error: "Invalid PIN. Please try again." });
    }

    res.json({ success: true, flat });
  });

  // Admin Login
  app.post("/api/login/admin", (req, res) => {
    const { pin } = req.body;
    if (!pin) {
      return res.status(400).json({ error: "Please enter your PIN." });
    }

    const db = readDB();
    // Default Admin (Treasurer) pin is '1234' on the Shivneri Complex sample or Bhide Flat PIN '2222'
    if (pin === "1234" || pin === "2222" || pin === "9999") {
      res.json({ success: true, user: { name: db.config.treasurerName, role: "Treasurer" } });
    } else {
      res.status(401).json({ error: "Invalid Treasurer access code." });
    }
  });

  // Submit payment references (Transaction details)
  app.post("/api/pay/submit", (req, res) => {
    const { invoiceId, transactionRef, screenshotUrl } = req.body;
    if (!invoiceId || !transactionRef) {
      return res.status(400).json({ error: "Transaction Reference ID is required." });
    }

    const db = readDB();
    const invoiceIndex = db.invoices.findIndex((inv) => inv.id === invoiceId);
    if (invoiceIndex === -1) {
      return res.status(404).json({ error: "Invoice not found." });
    }

    const invoice = db.invoices[invoiceIndex];
    invoice.status = "PENDING";
    invoice.transactionRef = transactionRef;
    if (screenshotUrl) {
      invoice.screenshotUrl = screenshotUrl;
    }
    invoice.paidAt = new Date().toISOString();

    db.invoices[invoiceIndex] = invoice;

    // Log an in-app notification
    const newNotif: NotificationLog = {
      id: `NOT-${Date.now()}`,
      flatId: invoice.flatId,
      month: invoice.month,
      channel: "In-App",
      status: "Delivered",
      message: `Transaction reference #${transactionRef} submitted for Flat ${invoice.flatId} for ${invoice.month}. Awaiting verification.`,
      timestamp: new Date().toISOString(),
    };
    db.notifications.push(newNotif);

    writeDB(db);
    res.json({ success: true, invoice });
  });

  // Approve a pending receipt / direct update
  app.post("/api/admin/approve-payment", (req, res) => {
    const { invoiceId } = req.body;
    if (!invoiceId) {
      return res.status(400).json({ error: "Invoice ID required." });
    }

    const db = readDB();
    const invoiceIndex = db.invoices.findIndex((inv) => inv.id === invoiceId);
    if (invoiceIndex === -1) {
      return res.status(404).json({ error: "Invoice not found." });
    }

    const invoice = db.invoices[invoiceIndex];
    const receiptSeed = Math.floor(1000 + Math.random() * 9000);

    invoice.status = "PAID";
    invoice.approvedAt = new Date().toISOString();
    invoice.receiptNo = `REC-${invoice.flatId}-${receiptSeed}`;

    // Update flat ledger
    db.invoices[invoiceIndex] = invoice;

    // Log the approve notification
    const newNotif: NotificationLog = {
      id: `NOT-${Date.now()}`,
      flatId: invoice.flatId,
      month: invoice.month,
      channel: "In-App",
      status: "Delivered",
      message: `Payment approved by Treasurer for ${invoice.month}. Receipt #${invoice.receiptNo} created!`,
      timestamp: new Date().toISOString(),
    };
    db.notifications.push(newNotif);

    writeDB(db);
    res.json({ success: true, invoice });
  });

  // Record Notification Log (automated or manually clicked WhatsApp/SMS/InApp reminder)
  app.post("/api/admin/send-reminder", (req, res) => {
    const { flatId, month, channel, message } = req.body;
    if (!flatId || !month || !channel || !message) {
      return res.status(400).json({ error: "Missing required fields for reminder log." });
    }

    const db = readDB();
    const newLog: NotificationLog = {
      id: `NOT-REM-${Date.now()}`,
      flatId,
      month,
      channel,
      status: "Sent",
      message,
      timestamp: new Date().toISOString(),
    };

    db.notifications.push(newLog);
    writeDB(db);
    res.json({ success: true, log: newLog });
  });

  // Generate new month bills
  app.post("/api/admin/generate-month-bills", (req, res) => {
    const { month, dueDate } = req.body;
    if (!month || !dueDate) {
      return res.status(400).json({ error: "Please provide target Month and Due Date" });
    }

    const db = readDB();
    // Check if bills already generated for this month
    const exists = db.invoices.some((inv) => inv.month === month);
    if (exists) {
      return res.status(400).json({ error: `Bills for ${month} are already generated.` });
    }

    const spawned: Invoice[] = [];
    db.flats.forEach((flat) => {
      const invoiceId = `INV-${month.replace(/\s+/g, "-")}-${flat.id}`;
      const newInv: Invoice = {
        id: invoiceId,
        flatId: flat.id,
        month,
        amount: flat.monthlyMaintenance,
        dueDate,
        status: "UNPAID",
      };
      db.invoices.push(newInv);
      spawned.push(newInv);

      // Log in-app notification
      const logMsg = `New bill generated for ${month} details: Amount ₹${flat.monthlyMaintenance}, Due by ${dueDate}`;
      db.notifications.push({
        id: `NOT-GEN-${Date.now()}-${flat.id}`,
        flatId: flat.id,
        month,
        channel: "In-App",
        status: "Delivered",
        message: logMsg,
        timestamp: new Date().toISOString(),
      });
    });

    writeDB(db);
    res.json({ success: true, count: spawned.length });
  });

  // Add a flat
  app.post("/api/admin/add-flat", (req, res) => {
    const { wing, flatNo, residentName, phone, pin, email, monthlyMaintenance } = req.body;
    if (!wing || !flatNo || !residentName || !phone || !pin) {
      return res.status(400).json({ error: "All core flat details (Wing, Flat No, Name, Phone, PIN) are required." });
    }

    const db = readDB();
    const id = `${wing}-${flatNo}`;
    if (db.flats.some(f => f.id === id)) {
      return res.status(400).json({ error: `Flat ${id} already exists!` });
    }

    const newFlat: Flat = {
      id,
      wing,
      flatNo,
      residentName,
      phone,
      pin,
      email: email || `${residentName.toLowerCase().replace(/\s+/g, "")}@society.com`,
      monthlyMaintenance: parseInt(monthlyMaintenance) || 2500,
    };

    db.flats.push(newFlat);
    writeDB(db);
    res.json({ success: true, flat: newFlat });
  });

  // Add a utility bill (Electricity, Motor, Water)
  app.post("/api/admin/add-utility", (req, res) => {
    const { type, amount, month, paidDate, referenceId, notes, attachment } = req.body;
    if (!type || !amount || !month || !paidDate || !referenceId) {
      return res.status(400).json({ error: "Please fill in all required utility bill details (Type, Amount, Month, Date Paid, Transaction ID)." });
    }

    const db = readDB();
    const newBill: UtilityBill = {
      id: `UTIL-${Date.now()}`,
      type,
      amount: parseFloat(amount),
      month,
      paidDate,
      referenceId,
      notes: notes || "",
      attachment: attachment || undefined
    };

    db.utilityBills.push(newBill);
    writeDB(db);
    res.json({ success: true, bill: newBill });
  });

  // Delete/Remove generic utility bill
  app.delete("/api/admin/utility/:id", (req, res) => {
    const { id } = req.params;
    const db = readDB();
    const beforeLength = db.utilityBills.length;
    db.utilityBills = db.utilityBills.filter((bill) => bill.id !== id);
    if (db.utilityBills.length === beforeLength) {
      return res.status(404).json({ error: "Utility bill not found." });
    }
    writeDB(db);
    res.json({ success: true });
  });

  // Vite Integration for Serving or Asset Bundling
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server is running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
