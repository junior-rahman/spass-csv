# How Spcc decrypts a .spass export

This describes what the code in this repository does when you unlock a Samsung Pass `.spass` file. It is here to help with Play’s export-compliance questions. It does not classify the app, and it makes no ECCN or exemption claim.

Spcc decrypts the file on the device, using the export password the user types. It uses only standard algorithms, through the browser or Android WebView Web Crypto API (`crypto.subtle`). The implementation is public under the MIT License (see `web/src/lib/crypto.ts`).

Verified against that source (constants `ITERATIONS`, `SALT_BYTES`, and `IV_BYTES`, and the `deriveKey` / `decryptSpass` functions):

- The `.spass` file is treated as Base64. After decoding, the first 20 bytes are the salt, the next 16 bytes are the AES initialization vector (IV), and the rest is the ciphertext (a multiple of 16 bytes).
- The key is derived with PBKDF2-HMAC-SHA-256, 70,000 iterations, from the user’s export password and that salt.
- The ciphertext is decrypted with AES-CBC, 256-bit key, using that IV.
- The result must be valid UTF-8 and look like a Samsung Pass export. If the password is wrong or the file is not a complete export, unlocking fails and nothing is shown.

Spcc does not implement its own cryptography. It does not send the file or the password off the device. It does not include a custom or proprietary crypto library.

To read the code: `web/src/lib/crypto.ts`. To build it yourself: see README.
