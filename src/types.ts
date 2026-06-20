/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Flat {
  id: string; // e.g. "A-302"
  wing: string; // "A" or "B"
  flatNo: string; // "302"
  residentName: string;
  phone: string;
  pin: string; // 4-digit PIN for resident access
  monthlyMaintenance: number; // e.g. 2500
  email: string;
}

export type PaymentStatus = "PAID" | "PENDING" | "UNPAID";

export interface Invoice {
  id: string; // e.g. "INV-2026-06-A-302"
  flatId: string;
  month: string; // e.g. "June 2026"
  amount: number;
  dueDate: string; // "2026-06-10"
  status: PaymentStatus;
  transactionRef?: string;
  screenshotUrl?: string; // base64 representation or loaded url
  paidAt?: string;
  approvedAt?: string;
  receiptNo?: string; // e.g. "REC-10294"
}

export type NotificationChannel = "In-App" | "WhatsApp" | "SMS";

export interface NotificationLog {
  id: string;
  flatId: string;
  month: string;
  channel: NotificationChannel;
  status: "Sent" | "Delivered";
  message: string;
  timestamp: string;
}

export interface SocietyConfig {
  name: string;
  vpa: string; // UPI ID: e.g. housingdept@okaxis
  treasurerName: string;
  treasurerPhone: string;
}

export type UtilityType = "Electricity" | "Motor" | "Water";

export interface UtilityBill {
  id: string;
  type: UtilityType;
  amount: number;
  month: string; // e.g., "June 2026"
  paidDate: string; // "2026-06-05"
  referenceId: string;
  notes?: string;
  attachment?: string; // Base64 representation of receipt or bill
}

