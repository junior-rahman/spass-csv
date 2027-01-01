# Open source licenses

Spcc is open source under the MIT License. The full license text is in LICENSE.

The Android app and the web page also include the third-party software below. This list matches what is declared in the Android Gradle build and what is actually shipped in the web bundle.

## MIT License — Spcc

Spcc (this app and its source) is licensed under the MIT License. See LICENSE.

## Apache License 2.0 — Android libraries

These libraries are declared as direct dependencies of the Android app and are licensed under the Apache License, Version 2.0:

- AndroidX Activity (androidx.activity:activity)
- AndroidX WebKit (androidx.webkit:webkit)
- AndroidX Fragment (androidx.fragment:fragment)
- Google Play In-App Updates (com.google.android.play:app-update)
- Google Play In-App Review (com.google.android.play:review)

They may pull in other AndroidX, Kotlin, and Google Play libraries, which are also licensed under the Apache License, Version 2.0, including the Kotlin standard library and AndroidX Core, Annotation, Collection, Concurrent, Lifecycle, SavedState, and related modules.

A copy of the Apache License 2.0 is at https://www.apache.org/licenses/LICENSE-2.0

## Google Play Age Signals

The Android app includes Google’s Play Age Signals library (com.google.android.play:age-signals), a direct dependency provided by Google under the Android Software Development Kit License (https://developer.android.com/studio/terms.html) and the Play Age Signals terms of service (https://developer.android.com/google/play/age-signals/overview).

## SIL Open Font License 1.1 — Outfit

The Outfit typeface is bundled in the app (as local font files; no font is fetched from the network). Outfit is Copyright 2021 The Outfit Project Authors and is licensed under the SIL Open Font License, Version 1.1. A copy of the license is at https://openfontlicense.org/open-font-license-official-text/

## Web JavaScript

The shipped web bundle contains only Spcc’s own TypeScript, compiled to JavaScript. No third-party JavaScript libraries are included in the bundle. Development tools (for example TypeScript, esbuild, and Vitest) are used to build and test the project and are not shipped in the app.

## Where to read this in the app

In Spcc, open the menu (⋮) → About & privacy → Open source licenses.
