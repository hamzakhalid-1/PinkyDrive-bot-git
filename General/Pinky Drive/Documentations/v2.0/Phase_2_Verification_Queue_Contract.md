# Phase 2 Verification Queue Contract

## Purpose

This document defines how Pinky Drive stores AI-assisted identity verification requests in Google Sheets so that:

- every uploaded ID becomes a trackable verification case
- low-confidence or unclear cases can go to manual review
- operations can see pending, accepted, and rejected cases

## Current Node Behavior

When a rider sends an image:

1. the bot downloads the media
2. the AI layer attempts document review
3. the bot creates a `verification_request` payload
4. the bot saves that payload to the same Apps Script endpoint
5. the image is still forwarded to admins on WhatsApp
6. when an admin replies `APPROVE` or `REJECT`, the latest verification row for that rider is updated

## Required Google Sheet

Create a sheet named:

- `VerificationRequests`

Recommended columns:

1. `request_id`
2. `phone`
3. `phone_hash`
4. `doc_type`
5. `media_ref`
6. `media_mime_type`
7. `ai_gender`
8. `ai_confidence`
9. `appears_authentic`
10. `name_visible`
11. `photo_visible`
12. `recommended_action`
13. `review_status`
14. `summary`
15. `suspicious_signals_json`
16. `created_at`
17. `reviewed_by`
18. `reviewed_at`
19. `final_decision`

## Upsert Request Example

```json
{
  "type": "verification_request",
  "action": "upsert",
  "requestId": "VR-1713340000000-1a2b3c4d",
  "phone": "=\"923001234567\"",
  "phoneHash": "sha256_hash_here",
  "docType": "image/jpeg",
  "mediaRef": "whatsapp_media_forwarded_to_admin",
  "mediaMimeType": "image/jpeg",
  "aiGender": "female",
  "aiConfidence": 0.94,
  "appearsAuthentic": true,
  "nameVisible": true,
  "photoVisible": true,
  "recommendedAction": "approve_candidate",
  "reviewStatus": "ai_pass",
  "summary": "Doc: student_id | Gender: female | Confidence: 0.94 | Action: approve_candidate | Summary: Female marker visible.",
  "suspiciousSignals": "[\"none\"]",
  "createdAt": "2026-04-17T12:00:00.000Z"
}
```

## Rules

- one uploaded image should create one verification request row
- use `request_id` as the unique row key
- use `review_status=manual_review` when AI is unavailable or uncertain
- keep raw phone only for ops fallback
- use `phone_hash` for internal lookup and safer joins
- when an admin approves or rejects a rider, update the most recent row for that `phone_hash`

## Review Status Meanings

- `ai_pass`: AI thinks the document is acceptable
- `ai_reject`: AI thinks the document should be rejected
- `manual_review`: AI was uncertain, unavailable, or found suspicious signals

## Manual Review Recommendation

Admins should make the final decision on WhatsApp for now:

- `APPROVE 923001234567`
- `REJECT 923001234567`

Those commands should update:

- `review_status`
- `reviewed_by`
- `reviewed_at`
- `final_decision`

## Apps Script Recommendation

Use a single merged webhook file in Apps Script:

- `Apps_Script_Master_Webhook.gs`

Do not paste multiple separate files with different `doPost()` functions into the same Apps Script project.
