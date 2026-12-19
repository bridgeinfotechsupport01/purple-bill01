/**
 * Purple Haze POS — Google Sheet Auto-Sync Script
 *
 * HOW TO SETUP (No Supabase needed, 100% free):
 * 1. Open Google Sheets -> Create a new sheet (e.g. "Purple Haze Bills").
 * 2. Click Extensions -> Apps Script.
 * 3. Delete any code there and paste this entire file.
 * 4. Click Deploy -> New deployment -> Select type: "Web app".
 *    - Execute as: "Me"
 *    - Who has access: "Anyone"
 * 5. Copy the Web App URL (ends with /exec).
 * 6. Open your Purple Haze POS app -> Settings -> paste URL into
 *    "Google Sheet Auto-Sync URL" and click Save Settings.
 */

const SHEET_NAME = "Bills";

function getOrCreateSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.appendRow([
      "Invoice No",
      "Date",
      "Customer Name",
      "Phone",
      "Staff",
      "Payment Mode",
      "Subtotal",
      "Discount",
      "GST",
      "Grand Total",
      "Services",
      "Notes",
      "Updated At"
    ]);
    sheet.getRange(1, 1, 1, 13).setFontWeight("bold");
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function getOrCreateAttendanceSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName("Attendance");
  if (!sheet) {
    sheet = ss.insertSheet("Attendance");
    sheet.appendRow(["ID", "Staff Name", "Type", "Date", "Time", "Selfie Captured", "Timestamp"]);
    sheet.getRange(1, 1, 1, 7).setFontWeight("bold");
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function doPost(e) {
  try {
    const payload = JSON.parse(e.postData.contents);
    const action = payload.action || "upsert";

    if (action === "attendance" && payload.attendance) {
      const a = payload.attendance;
      const attSheet = getOrCreateAttendanceSheet();
      attSheet.appendRow([
        a.id || "",
        a.staffName || "",
        a.type || "",
        a.dateKey || "",
        a.timeStr || "",
        a.hasPhoto ? "Yes" : "No",
        a.createdAt || new Date().toISOString()
      ]);
      return ContentService.createTextOutput(JSON.stringify({ ok: true, attendance: a.id }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    const b = payload.bill;
    if (!b || !b.invoiceNo) {
      return ContentService.createTextOutput(JSON.stringify({ ok: false, error: "Missing bill" }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    const sheet = getOrCreateSheet();
    const data = sheet.getDataRange().getValues();
    let rowIndex = -1;
    for (let i = 1; i < data.length; i++) {
      if (String(data[i][0]) === String(b.invoiceNo)) {
        rowIndex = i + 1; // 1-based sheet row
        break;
      }
    }

    if (action === "delete") {
      if (rowIndex !== -1) sheet.deleteRow(rowIndex);
      return ContentService.createTextOutput(JSON.stringify({ ok: true, deleted: b.invoiceNo }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    const rowValues = [
      b.invoiceNo,
      b.dateKey || "",
      b.customerName || "Walk-in Customer",
      b.customerPhone || "",
      b.staffName || "",
      b.paymentMode || "",
      Number(b.subtotal || 0),
      Number(b.discount || 0),
      Number(b.gstAmt || 0),
      Number(b.grandTotal || 0),
      b.itemsSummary || "",
      b.notes || "",
      b.updatedAt || b.createdAt || new Date().toISOString()
    ];

    if (rowIndex !== -1) {
      sheet.getRange(rowIndex, 1, 1, rowValues.length).setValues([rowValues]);
    } else {
      sheet.appendRow(rowValues);
    }

    return ContentService.createTextOutput(JSON.stringify({ ok: true, invoiceNo: b.invoiceNo }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: String(err) }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}
