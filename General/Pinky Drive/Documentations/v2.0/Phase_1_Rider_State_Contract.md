# Phase 1 Rider State Contract

## Purpose

This document defines the exact request and response contract needed between the Node bot and Google Apps Script so the bot can:

- save rider booking progress
- restore rider booking progress after a restart

This is the first reliability milestone for Pinky Drive.

## Current Node Behavior

The Node bot now supports both actions using the same `GOOGLE_SHEET_URL` endpoint.

It sends JSON with:

- `type: "rider_state"`
- `action: "upsert"` for saves
- `action: "get"` for loads

## Required Google Sheet

Create a sheet named:

- `RiderState`

Recommended columns:

1. `phone`
2. `phone_hash`
3. `stage`
4. `intent`
5. `name`
6. `origin`
7. `destination`
8. `time`
9. `seats`
10. `missing_fields_json`
11. `session_json`
12. `updated_at`

## Upsert Request Example

```json
{
  "type": "rider_state",
  "action": "upsert",
  "phone": "=\"923001234567\"",
  "phoneHash": "sha256_hash_here",
  "stage": "booking_in_progress",
  "intent": "booking",
  "name": "Sana",
  "origin": "UoP",
  "destination": "KMU",
  "time": "10:00 AM",
  "seats": 1,
  "missingFields": [],
  "session": [
    { "role": "user", "content": "I need a ride from UoP to KMU at 10" },
    { "role": "assistant", "content": "Please share your name and seats." }
  ],
  "updatedAt": "2026-04-17T12:00:00.000Z"
}
```

## Get Request Example

```json
{
  "type": "rider_state",
  "action": "get",
  "phone": "=\"923001234567\"",
  "phoneHash": "sha256_hash_here"
}
```

## Expected Get Response When Found

```json
{
  "found": true,
  "state": {
    "phone": "=\"923001234567\"",
    "phoneHash": "sha256_hash_here",
    "stage": "booking_in_progress",
    "intent": "booking",
    "name": "Sana",
    "origin": "UoP",
    "destination": "KMU",
    "time": "10:00 AM",
    "seats": 1,
    "missingFields": [],
    "session": [
      { "role": "user", "content": "I need a ride from UoP to KMU at 10" },
      { "role": "assistant", "content": "Please share your name and seats." }
    ],
    "updatedAt": "2026-04-17T12:00:00.000Z"
  }
}
```

## Expected Get Response When Missing

```json
{
  "found": false
}
```

## Apps Script Behavior

The Apps Script should:

- parse incoming JSON
- branch on `type`
- branch on `action`
- for `upsert`, update the existing rider row if `phone_hash` already exists
- for `get`, return the latest row for that `phone_hash`
- store `missingFields` and `session` as JSON strings in the sheet

## Important Rules

- use `phoneHash` as the primary lookup key
- keep raw phone only for operational fallback
- return valid JSON on `action: "get"`
- use `LockService` while writing so parallel requests do not corrupt the sheet

## Manual Work Needed After This Step

You will still need to update Apps Script so the endpoint understands:

- `type: rider_state`
- `action: upsert`
- `action: get`

Once that is done and `STATE_PERSISTENCE_ENABLED=true`, the bot can restore mid-booking sessions after restart.
