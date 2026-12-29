# Moonflow — Copy Deck & Privacy Statement

## Tone guide
Warm, calm, plain language. Short sentences. No exclamation marks. No medical jargon, and never phrased as a diagnosis or medical claim.

## Onboarding
- Title: "Let's set up Moonflow"
- Subtitle: "Just enough to make your first prediction"
- Field labels: "When did your last period start?" / "Average cycle length" / "Average period length"
- Button: "Get started"

## Home
- "day of cycle" / "X days to next period" / "fertile window"
- Estimated-state note: "Estimated from what you told us — this gets more accurate after your next period"

## Log entry
- Section labels: "Flow", "Symptoms", "Mood", "Notes"
- Flow options: "None", "Spotting", "Light", "Medium", "Heavy"
- Notes placeholder: "Add a note for today..."
- Button: "Save"
- Confirmation: "Saved"
- Undo toast: "Cleared — Undo"

## Calendar
- Legend: "Period", "Fertile", "Predicted"

## Insights
- Card labels: "Avg cycle", "Avg period", "Variability", "Cycles logged"
- Section headers: "Cycle length, last 6 cycles" / "Most logged symptoms"
- Not-enough-data state: "Not enough history yet — check back after your next cycle"

## Settings
- Row labels: "App lock", "Reminders", "Average cycle length", "Average period length", "Theme", "Discreet icon", "Export data"
- Discreet icon explainer: "To switch to a discreet home screen icon, remove Moonflow from your home screen and reinstall using the alternate link"

## Errors
- Failed save: "Couldn't save — try again"

## Privacy Statement

Moonflow stores everything only on this device. Nothing is uploaded, synced, or shared — there's no account and no server involved at any point. The only way data ever leaves your phone is if you choose to export it yourself.

**With accounts on (ADR-053, `VITE_ACCOUNTS=1`):** the above stays true for anyone who doesn't sign in. Onboarding says: "Everything you log stays on this phone. An account is optional, only for syncing your devices." · "Without an account the app sends nothing; its security policy allows only Moonflow's own server."

**Birth year (Settings):** "Only used to suggest perimenopause mode from age 40." then, signed in: "Copied to Moonflow's server with your cycle settings." · not signed in: "Stays on this phone unless you sign in to an account."

**Export data (Settings):** signed in: "Your synced logs are also on Moonflow's server. A backup is a copy only you control." · not signed in: "Your data only exists on this phone — a backup is the only way to keep it safe."

**Account sheet (T98):** "Optional. Sign in to keep your logs in step across your devices. Without an account, everything stays on this phone." · "What an account means": logs and cycle settings, including the birth year if added, copied to Moonflow's server · stored unencrypted, readable by the server's admin, the host and anyone who breaks in · PIN, theme and other phone settings never leave it · no email, the app's owner resets forgotten passwords · delete any time · acknowledgement switch: "I understand my logs are stored on the server unencrypted, where the server's admin can read them" · "Signing out or deleting the account leaves everything on this phone as it is." · Delete: type DELETE. · **Sign-in with days on the phone (ADR-054):** "This phone has N days and your account has M days. They'll be combined…" → Combine and sync · Replace this phone's data → "The N days on this phone will be deleted from this phone and replaced with your account's. Nothing in the account changes. Your PIN and theme stay." · "Want to keep them? Cancel, then Settings → Export data first." · Delete this phone's days and sign in · Back · Cancel.

## Added 2026-09 (Phases 8–11) — source of truth is the code; key strings

**Home:** "Period started today" · "Still on my period" · "Today: Medium flow · 2 symptoms" · "Edit today" · "Log symptoms, mood or notes" · "Logged medium flow for today — Undo" · "N days late / log your period when it starts" · "Predictions paused / keep logging — resume anytime in Settings" · "Expected 22–26 Aug · cycles vary" · "Estimate only — not birth control." · "Back up your data · You haven't backed up yet"

**Log sheet:** "Discard changes?" · "Add a note for today…" / "Add a note…" (past days) · moods "Very low · Low · Okay · Good · Very happy" · "Tags" · "Add your own — e.g. Pill taken"

**PIN:** "Enter your PIN" · "Wrong PIN — 2 tries left" · "Too many attempts — try again in Ns" · "Forgot PIN?" → "Erase everything and start over?" · "Enter your current PIN" · "Set a duress PIN" · "Must be different from your real PIN"

**Settings:** "Backed up N days ago / Never backed up" · "Duress PIN — On/Off" · "Calendar reminders" · "Pause predictions" · "Used for predictions until you've logged two cycles — after that, your own history takes over." · "Erase all data — Type ERASE to confirm" · medical line: "Predictions are estimates from your own logs. This app is not a medical device, can't diagnose anything, and must never be used as birth control."

**Insights:** "Worth knowing" (FIGO nudges, each ending "This is not a diagnosis — …a clinician can tell you whether it's worth looking into.") · "When symptoms show up" · "Search notes, tags, symptoms…" · "N days found" · "Report for your doctor"

**Tone rules (unchanged, reinforced):** calm, never alarming; health notes never say "warning"; neutral words in anything that can leave the app (filenames, calendar titles) when in the discreet install.

## Added in Phase 12
"A new version is ready. — Later / Update" · "Unsaved changes — Save changes / Discard / Keep editing" · "Same as yesterday" · "Cleared 6 Sep — Undo" · "Mark a period → Tap the first and last day of the period → N days selected → Save as period" · "Marked N days as a period — Undo" · "Did you miss logging a period around <date>? One cycle looks about twice as long as usual. — Log it / No, that's right" · "Shortcut links" · calendar speech "period day, heavy flow", "logged", "selected".
