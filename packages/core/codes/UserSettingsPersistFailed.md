---
code: UserSettingsPersistFailed
message: Could not save your settings.
severity: minor
category: Configuration
source: feature:config
---

# UserSettingsPersistFailed

The browser could not persist a user setting to local storage. Local storage may be full, blocked by a privacy setting, or unavailable in the current browsing context (e.g., private browsing with strict storage limits).

## Mitigation

1. Clear unused site data for this site in browser settings.
2. Disable browser extensions or privacy modes that block local storage.
3. Switch to a different browser profile that allows site storage.
4. Reload the page. The setting will revert to its previous value until storage is available.

## Internal notes

Thrown by the user settings persistence provider when `localStorage.setItem` raises. The original exception is preserved on `AppError.exception` for diagnostics.
