/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Invoice, SocietyConfig } from "../types";

export function generateReceiptSVG(
  invoice: Invoice,
  residentName: string,
  societyConfig: SocietyConfig
): string {
  const amountStr = invoice.amount.toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  });

  const paidDateStr = invoice.paidAt
    ? new Date(invoice.paidAt).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "N/A";

  const approvedDateStr = invoice.approvedAt
    ? new Date(invoice.approvedAt).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "N/A";

  const nameParts = (societyConfig.name || "Shivneri Complex").toUpperCase().split(" ");
  const sealLine1 = nameParts[0] || "SHIVNERI";
  const sealLine2 = nameParts.slice(1).join(" ") || "COMPLEX";

  // SVG Certificate Vector Code
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 830" width="100%" height="100%">
    <!-- Fonts -->
    <style>
      @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&amp;display=swap');
      .title { font-family: 'Plus Jakarta Sans', sans-serif; font-weight: 800; fill: #0f172a; }
      .meta { font-family: 'Plus Jakarta Sans', sans-serif; font-weight: 500; fill: #64748b; font-size: 11px; }
      .label { font-family: 'Plus Jakarta Sans', sans-serif; font-weight: 600; fill: #475569; font-size: 13px; }
      .value { font-family: 'Plus Jakarta Sans', sans-serif; font-weight: 700; fill: #0f172a; font-size: 14px; }
      .header-org { font-family: 'Plus Jakarta Sans', sans-serif; font-weight: 700; fill: #15803d; font-size: 16px; text-transform: uppercase; letter-spacing: 1px; }
      .signature-text { font-family: 'Georgia', serif; font-style: italic; font-size: 16px; fill: #1e3a8a; }
      .badge-text { font-family: 'Plus Jakarta Sans', sans-serif; font-weight: 700; fill: #ffffff; font-size: 12px; letter-spacing: 0.5px; }
    </style>

    <!-- Background Card -->
    <rect width="600" height="830" rx="24" fill="#ffffff" />
    <!-- Border Gradient Frame -->
    <rect x="15" y="15" width="570" height="800" rx="16" fill="none" stroke="#22c55e" stroke-width="3" />
    <rect x="23" y="23" width="554" height="784" rx="10" fill="none" stroke="#dcfce7" stroke-width="1" />

    <!-- Corner Ornamental Elements -->
    <path d="M 15 50 L 15 15 L 50 15" fill="none" stroke="#15803d" stroke-width="6" />
    <path d="M 585 50 L 585 15 L 550 15" fill="none" stroke="#15803d" stroke-width="6" />
    <path d="M 15 780 L 15 815 L 50 815" fill="none" stroke="#15803d" stroke-width="6" />
    <path d="M 585 780 L 585 815 L 550 815" fill="none" stroke="#15803d" stroke-width="6" />

    <!-- Society Logo Mockup / Stamp Background -->
    <circle cx="300" cy="400" r="160" fill="#f0fdf4" opacity="0.35" />
    <circle cx="300" cy="400" r="150" fill="none" stroke="#22c55e" stroke-dasharray="8,6" opacity="0.15" stroke-width="2" />

    <!-- Header Section -->
    <g transform="translate(60, 60)">
      <text y="20" class="header-org">${societyConfig.name}</text>
      <text y="40" class="meta">Registered Under Act, 1960 • Reg No: GHD-MUM-99381</text>
      <text y="58" class="meta">Address: Powder Galli, Goregaon East, Mumbai, Maharashtra 400063</text>
    </g>

    <!-- Receipt Large Label -->
    <g transform="translate(60, 150)">
      <text class="title" font-size="28" y="30">MAINTENANCE RECEIPT</text>
      <text class="meta" y="55">RECEIPT NO: ${invoice.receiptNo || "REC-PENDING"}</text>
      <text class="meta" y="70">DATE APPROVED: ${approvedDateStr}</text>
    </g>

    <!-- Status Ribbon / Badge -->
    <g transform="translate(430, 140)">
      <rect width="110" height="34" rx="8" fill="#15803d" />
      <text x="55" y="21" text-anchor="middle" class="badge-text">OFFICIAL PAID</text>
    </g>

    <!-- Separator Line -->
    <line x1="60" y1="250" x2="540" y2="250" stroke="#e2e8f0" stroke-width="1.5" />

    <!-- Invoice Grid details -->
    <g transform="translate(60, 280)">
      <!-- Row 1 -->
      <text class="label" y="10">RESIDENT NAME</text>
      <text class="value" y="30">${residentName}</text>

      <text class="label" x="280" y="10">FLAT / APARTMENT</text>
      <text class="value" x="280" y="30">Flat ${invoice.flatId} (Wing ${invoice.flatId.split('-')[0]})</text>

      <!-- Row 2 -->
      <text class="label" y="80">BILLING PERIOD</text>
      <text class="value" y="100">${invoice.month}</text>

      <text class="label" x="280" y="80">MAINTENANCE DUE DATE</text>
      <text class="value" x="280" y="100">${invoice.dueDate}</text>

      <!-- Row 3 -->
      <text class="label" y="150">TRANSACTION REF NO.</text>
      <text class="value" y="170" font-family="monospace" font-size="13">${invoice.transactionRef || "N/A"}</text>

      <text class="label" x="280" y="150">PAYMENT DATE</text>
      <text class="value" x="280" y="170">${paidDateStr}</text>
    </g>

    <!-- Separator Line -->
    <line x1="60" y1="490" x2="540" y2="490" stroke="#e2e8f0" stroke-width="1.5" />

    <!-- Summary Box -->
    <g transform="translate(60, 520)">
      <rect width="480" height="80" rx="12" fill="#f8fafc" stroke="#f1f5f9" stroke-width="1" />
      
      <text class="label" x="20" y="32" font-size="13" fill="#64748b">TOTAL AMOUNT PAID</text>
      <text class="value" x="20" y="58" font-size="24" fill="#15803d">${amountStr}</text>

      <text class="label" x="270" y="32" font-size="12" fill="#64748b">PAYMENT METHOD</text>
      <text class="value" x="270" y="54" font-size="13">Direct Peer-to-Peer UPI</text>
      <text class="meta" x="270" y="70" font-size="10">Zero-Fee Merchant Clearing</text>
    </g>

    <!-- Footer Seal & Signature Section -->
    <g transform="translate(60, 640)">
      <!-- Seal Circle representation -->
      <circle cx="65" cy="50" r="45" fill="none" stroke="#22c55e" stroke-width="1.5" opacity="0.6" />
      <circle cx="65" cy="50" r="38" fill="none" stroke="#22c55e" stroke-dasharray="4,3" stroke-width="1" opacity="0.6" />
      <text x="65" y="47" text-anchor="middle" font-family="'Plus Jakarta Sans', sans-serif" font-weight="700" font-size="8" fill="#15803d" opacity="0.8">${sealLine1}</text>
      <text x="65" y="57" text-anchor="middle" font-family="'Plus Jakarta Sans', sans-serif" font-weight="700" font-size="8" fill="#15803d" opacity="0.8">${sealLine2}</text>
      <text x="65" y="65" text-anchor="middle" font-family="'Plus Jakarta Sans', sans-serif" font-style="italic" font-size="6" fill="#16a34a" opacity="0.7">SEAL</text>

      <!-- Signature lines -->
      <g transform="translate(320, 20)">
        <line x1="0" y1="40" x2="160" y2="40" stroke="#94a3b8" stroke-width="1" />
        <text class="signature-text" x="30" y="28">${societyConfig.treasurerName}</text>
        <text class="meta" x="35" y="55">Hon. Treasurer / Secretary</text>
        <text class="meta" x="35" y="68">Shivneri Complex</text>
      </g>
    </g>

    <!-- Watermark / Footer note -->
    <text x="300" y="785" text-anchor="middle" class="meta" font-size="9" opacity="0.85">This is an electronically generated valid receipt approved on bank statement matching. No physical stamp required.</text>
  </svg>`;
}

export function downloadReceipt(
  invoice: Invoice,
  residentName: string,
  societyConfig: SocietyConfig
) {
  const svgContent = generateReceiptSVG(invoice, residentName, societyConfig);
  const blob = new Blob([svgContent], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  
  const link = document.createElement("a");
  link.href = url;
  const safeMonth = invoice.month.replace(/\s+/g, "_");
  link.download = `Receipt_${safeMonth}_Flat_${invoice.flatId}.svg`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
