## P0 contracts — 2026-12-15

- Clinic-local calendar dates use ISO `YYYY-MM-DD`; clinic-local clock times
  use 24-hour `HH:mm`. Absolute timestamps use ISO 8601 UTC strings. Local
  values are interpreted using `config.clinicTimezone` from `lib/config.ts`.
- API requests and responses use the approved route-specific shapes; errors
  use `{ error: { code, message } }`. Chat emits status events and a final
  event as defined in architecture sections 6 and 8.
- `Proposal.oldStart` is part of the confirmation contract; it is null for
  booking proposals and contains the existing appointment start for
  reschedule/cancellation proposals. It is captured when the proposal is
  created, though the database proposal schema stores only `newStart`.
- Added `DATE_OUT_OF_RANGE` for the section 5 booking horizon; `FORBIDDEN`
  and `NOT_FOUND` for proposal ownership/existence checks; `INVALID_REQUEST`
  for malformed route inputs; `PROPOSAL_NOT_PENDING` for section 7 status
  validation; `MODEL_UNAVAILABLE` and `INVALID_MODEL_RESPONSE` for section 9
  model failures; and `DATABASE_UNAVAILABLE` for the section 9 database
  failure case.

## A1 + A2 — 2026-12-15

- The seed requires `DEMO_PASSWORD` from the environment and stores only its
  bcrypt hash. Seed appointment dates are derived from `config.clinicToday`
  using the specified one- and two-day offsets.
- Slot validation returns `null` when valid and the first matching
  `ErrorCode` otherwise, following the architecture's business-rule order.
  The booking horizon includes its final configured day.
- Nearest alternatives are free slots for the same doctor, ranked by absolute
  clinic-local date/time distance and limited to three by default.