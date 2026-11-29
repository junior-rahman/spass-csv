# 2.0.28

Juel's request via Play Console (Nov 29): flagged logins must not block saving. Tests: `web/test/audit-2028.test.ts`
(plus updated golden CSV / UI tests).

## Before (2.0.27)
- 1Password, Google, Apple, Bitwarden: **Review** + **Cancel**; **Save anyway** only when every gap was a missing website
  (or, for Google, a long note). A missing title or username blocked saving until fixed or deleted one by one. No bulk delete.
- Other: **Add** / **Delete all** / **Keep them blank** / **Cancel** (since 2.0.14).
- Named formats wrote placeholders: `no title` (1Password, Apple, Bitwarden, Google), `no username` (1Password, Apple),
  `no url` (Google).

## Now
- **One review sheet for every destination:** **Review one by one** (one login: **Fix it**; opens the Needs a look list, per-item
  Edit as before), **Save anyway**, **Delete all flagged** (danger outline; one login: **Delete this login**), and a quiet text **Cancel**.
  Other's Add / Delete all / Keep them blank became the same three actions. Four controls as before, not more.
- **Save anyway** writes every login as-is. Missing title, username, and website are empty cells for every format: no
  placeholders anywhere (`PLACEHOLDER_*`, `applyPlaceholders`, `displayTitle` removed). Google still gets an export's valid
  `android://<hash>@<package>/` link (2.0.26 A).
- **Importer notes**, only for gaps present: Google "can't import a login without a website / with a note over 1,000 characters;
  it lists those as not imported" (Chromium password_importer); Apple "may skip a login without a website or username" (hedged);
  1Password "may not import a login without a title or username" (hedged, unverified); Bitwarden "names a login without a title
  “--”" (BitwardenCsvImporter `getValueOrDefault(name, "--")`); Other "Some apps skip rows with blank fields".
- **Delete all flagged** removes exactly the flagged logins, shows "Deleted N logins · Undo", and opens the Save confirm (or nothing
  if no logins are left, except Bitwarden with notes). **Undo** re-inserts exactly those logins at their old positions into the current
  list (it no longer replaces the list with a snapshot), skips any already present (no duplicates), keeps edits made since, and closes a
  Save confirm built before the undo (2.0.20 rule) so a stale CSV is never written.
- Flagging itself is unchanged (Needs a look count, Google/Apple/1Password rules from 2.0.26).
- versionCode 46, versionName 2.0.28.
