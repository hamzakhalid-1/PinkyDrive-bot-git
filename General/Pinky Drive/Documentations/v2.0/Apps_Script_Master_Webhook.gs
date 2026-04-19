function doPost(e) {
  try {
    var payload = JSON.parse(e.postData.contents || "{}");

    if (payload.type === "rider_state") {
      return handleRiderStateRequest_(payload);
    }

    if (payload.type === "verification_request") {
      return handleVerificationRequest_(payload);
    }

    return jsonOutput_({
      ok: false,
      error: "Unsupported payload type"
    });
  } catch (error) {
    return jsonOutput_({
      ok: false,
      error: String(error && error.message ? error.message : error)
    });
  }
}

function handleRiderStateRequest_(payload) {
  var action = String(payload.action || "").trim().toLowerCase();

  if (action === "upsert") {
    return upsertRiderState_(payload);
  }

  if (action === "get") {
    return getRiderState_(payload);
  }

  return jsonOutput_({
    ok: false,
    error: "Unsupported rider_state action"
  });
}

function upsertRiderState_(payload) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);

  try {
    var sheet = getOrCreateSheet_("RiderState");
    ensureRiderStateHeader_(sheet);

    var phoneHash = String(payload.phoneHash || "").trim();
    var values = sheet.getDataRange().getValues();
    var targetRow = -1;

    for (var rowIndex = 1; rowIndex < values.length; rowIndex += 1) {
      if (String(values[rowIndex][1] || "").trim() === phoneHash) {
        targetRow = rowIndex + 1;
        break;
      }
    }

    var rowValues = [
      payload.phone || "",
      phoneHash,
      payload.stage || "",
      payload.intent || "",
      payload.name || "",
      payload.origin || "",
      payload.destination || "",
      payload.time || "",
      payload.seats || "",
      JSON.stringify(payload.missingFields || []),
      JSON.stringify(payload.session || []),
      payload.updatedAt || new Date().toISOString()
    ];

    if (targetRow === -1) {
      sheet.appendRow(rowValues);
    } else {
      sheet.getRange(targetRow, 1, 1, rowValues.length).setValues([rowValues]);
    }

    return jsonOutput_({
      ok: true
    });
  } finally {
    lock.releaseLock();
  }
}

function getRiderState_(payload) {
  var sheet = getOrCreateSheet_("RiderState");
  ensureRiderStateHeader_(sheet);

  var phoneHash = String(payload.phoneHash || "").trim();
  var values = sheet.getDataRange().getValues();

  for (var rowIndex = values.length - 1; rowIndex >= 1; rowIndex -= 1) {
    var row = values[rowIndex];

    if (String(row[1] || "").trim() !== phoneHash) {
      continue;
    }

    return jsonOutput_({
      found: true,
      state: {
        phone: row[0] || "",
        phoneHash: row[1] || "",
        stage: row[2] || "",
        intent: row[3] || "",
        name: row[4] || "",
        origin: row[5] || "",
        destination: row[6] || "",
        time: row[7] || "",
        seats: row[8] || "",
        missingFields: parseJsonArray_(row[9]),
        session: parseJsonArray_(row[10]),
        updatedAt: row[11] || ""
      }
    });
  }

  return jsonOutput_({
    found: false
  });
}

function handleVerificationRequest_(payload) {
  var action = String(payload.action || "").trim().toLowerCase();

  if (action === "upsert") {
    return upsertVerificationRequest_(payload);
  }

  if (action === "resolve") {
    return resolveVerificationRequest_(payload);
  }

  return jsonOutput_({
    ok: false,
    error: "Unsupported verification_request action"
  });
}

function upsertVerificationRequest_(payload) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);

  try {
    var sheet = getOrCreateSheet_("VerificationRequests");
    ensureVerificationHeader_(sheet);

    var requestId = String(payload.requestId || "").trim();
    var values = sheet.getDataRange().getValues();
    var targetRow = -1;

    for (var rowIndex = 1; rowIndex < values.length; rowIndex += 1) {
      if (String(values[rowIndex][0] || "").trim() === requestId) {
        targetRow = rowIndex + 1;
        break;
      }
    }

    var rowValues = [
      requestId,
      payload.phone || "",
      payload.phoneHash || "",
      payload.docType || "",
      payload.mediaRef || "",
      payload.mediaMimeType || "",
      payload.aiGender || "",
      payload.aiConfidence || "",
      payload.appearsAuthentic,
      payload.nameVisible,
      payload.photoVisible,
      payload.recommendedAction || "",
      payload.reviewStatus || "",
      payload.summary || "",
      payload.suspiciousSignals || "[]",
      payload.createdAt || new Date().toISOString(),
      payload.reviewedBy || "",
      payload.reviewedAt || "",
      payload.finalDecision || ""
    ];

    if (targetRow === -1) {
      sheet.appendRow(rowValues);
    } else {
      sheet.getRange(targetRow, 1, 1, rowValues.length).setValues([rowValues]);
    }

    return jsonOutput_({
      ok: true
    });
  } finally {
    lock.releaseLock();
  }
}

function resolveVerificationRequest_(payload) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);

  try {
    var sheet = getOrCreateSheet_("VerificationRequests");
    ensureVerificationHeader_(sheet);

    var phoneHash = String(payload.phoneHash || "").trim();
    var values = sheet.getDataRange().getValues();

    for (var rowIndex = values.length - 1; rowIndex >= 1; rowIndex -= 1) {
      if (String(values[rowIndex][2] || "").trim() !== phoneHash) {
        continue;
      }

      sheet.getRange(rowIndex + 1, 13).setValue(payload.reviewStatus || "");
      sheet.getRange(rowIndex + 1, 17).setValue(payload.reviewedBy || "");
      sheet.getRange(rowIndex + 1, 18).setValue(payload.reviewedAt || new Date().toISOString());
      sheet.getRange(rowIndex + 1, 19).setValue(payload.finalDecision || "");

      return jsonOutput_({
        ok: true,
        found: true
      });
    }

    return jsonOutput_({
      ok: true,
      found: false
    });
  } finally {
    lock.releaseLock();
  }
}

function ensureRiderStateHeader_(sheet) {
  if (sheet.getLastRow() > 0) {
    return;
  }

  sheet.appendRow([
    "phone",
    "phone_hash",
    "stage",
    "intent",
    "name",
    "origin",
    "destination",
    "time",
    "seats",
    "missing_fields_json",
    "session_json",
    "updated_at"
  ]);
}

function ensureVerificationHeader_(sheet) {
  if (sheet.getLastRow() > 0) {
    return;
  }

  sheet.appendRow([
    "request_id",
    "phone",
    "phone_hash",
    "doc_type",
    "media_ref",
    "media_mime_type",
    "ai_gender",
    "ai_confidence",
    "appears_authentic",
    "name_visible",
    "photo_visible",
    "recommended_action",
    "review_status",
    "summary",
    "suspicious_signals_json",
    "created_at",
    "reviewed_by",
    "reviewed_at",
    "final_decision"
  ]);
}

function getOrCreateSheet_(sheetName) {
  var spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = spreadsheet.getSheetByName(sheetName);

  if (!sheet) {
    sheet = spreadsheet.insertSheet(sheetName);
  }

  return sheet;
}

function parseJsonArray_(value) {
  if (!value) {
    return [];
  }

  try {
    var parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    return [];
  }
}

function jsonOutput_(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}
