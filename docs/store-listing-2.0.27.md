# Store listing proposal — 2.0.27

Proposal only (Testers Community suggestion 4). Not applied to the Play listing; Play Console shows it to Juel first.
Claims match the 2.0.27 app: on-device decryption, no upload, Play-only network use (updates + Rate), MIT source.
Keywords (Samsung Pass export, .spass to CSV, Samsung Pass to Google Password Manager / 1Password / Bitwarden / Apple Passwords)
are worked into the sentences; no bare keyword list (Play metadata policy forbids keyword stuffing).

## Short description (≤ 80 chars)

```
Convert Samsung Pass .spass exports to CSV offline, on your phone. No upload.
```

## Full description (≤ 4000 chars)

```
Spcc (Spass to CSV Converter) turns a Samsung Pass export (.spass file) into a CSV you can import into 1Password, Google Password Manager, Apple Passwords, Bitwarden, or any other password manager. Move your passwords out of Samsung Pass without typing them in one by one, and without sending them to anyone.

PRIVATE BY DESIGN
• Decrypts your .spass export on your phone, with the export password you type. Nothing is uploaded.
• Works offline. No account, no sign-in, no ads, no analytics, no tracking.
• The app's only network use is Google Play: in-app updates, and the rating dialog if you tap Rate.
• Unlocked logins stay in memory only and are cleared when you change file or leave the app.
• Screenshots are blocked while the app is open, and Android Autofill is turned off inside the app.
• Open source under the MIT License: read or build the code yourself on GitHub (junior-rahman/spass-csv).

HOW IT WORKS
1. In Samsung Wallet or Samsung Pass, go to Settings › Import and export Samsung Pass data › Export data to phone, and set an export password. (Menu names can differ a little between One UI versions.)
2. Open Spcc and choose the .spass file.
3. Enter the export password and tap Unlock.
4. Pick where it goes: 1Password, Google Password Manager, Apple Passwords, Bitwarden, or Other (a generic passwords.csv).
5. Review, then tap Save CSV. A step-by-step guide shows how to import it into your password manager.
A short walkthrough explains these steps the first time you open the app, and you can reopen it from the menu.

ORGANIZE BEFORE YOU SAVE
• Needs a look: logins missing a title, username, or website are flagged for the password manager you picked, so you can fix them before you import.
• Edit any login: title, website, username, password, and notes.
• Merge duplicates: logins with the same website (or app) and username are suggested as merges. Pick which fields to keep, with undo.
• Delete what you don't need, with undo.
• Browse and search your logins, grouped by website.
• Cards, addresses, and notes from your export can be previewed and saved as separate CSV files.

MADE FOR CLEAN IMPORTS
• Formats match what each password manager's CSV importer expects.
• Spcc never invents websites or passwords and never overwrites a real website from your export.
• Usernames and passwords are written exactly as exported, including leading or trailing spaces.
• Spreadsheet formula protection for other text cells.
• Clear errors if you pick a file that isn't a Samsung Pass export or type the wrong export password.

ONE PRICE
$2.99 one-time. No subscription, no in-app purchases, no ads.

GOOD TO KNOW
• You need your Samsung Pass export password (the one you set when exporting), not your Samsung account password.
• The CSV is plain text. Delete it, and the .spass file, after you import.
• Spcc is an independent app and is not affiliated with Samsung.
```
