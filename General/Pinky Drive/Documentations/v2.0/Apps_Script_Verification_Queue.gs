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

function handleVerificationRequest_(payload) {
  var action = String(payload.action || "").trim().toLowerCase();

  if (action !== "upsert") {
    return jsonOutput_({
      ok: false,
      error: "Unsupported verification_request action"
    });
  }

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
      payload.createdAt || new Date().toISOString()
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
    "created_at"
  ]);
}
