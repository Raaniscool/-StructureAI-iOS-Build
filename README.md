# StructureAI iOS Build

A public build-only mirror for the native StructureAI iOS app.

- App source: `ios/StructureAI/`
- Xcode project: `ios/StructureAI.xcodeproj/`
- Build workflow: `.github/workflows/ios-ipa.yml`

Every successful workflow run uploads an unsigned IPA named `StructureAI-unsigned-IPA`. It still requires Apple signing and provisioning before sideload installation.

The main research repository remains private: https://github.com/Raaniscool/StructureAI

No backend, training corpus, worker token, signing certificate, private key, or provisioning profile is included here.

Build workflow trigger check: the app-only IPA workflow runs on README and iOS source updates.
