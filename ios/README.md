# StructureAI iOS app

This repository contains the native SwiftUI iPhone client and the Xcode project needed to build it.

## App features

- Five-tab interface: Overview, Models, Compare, Activity, and Settings.
- Displays worker connectivity, hardware information, model status, and training metrics.
- Can request shared dataset preparation and start or stop a smoke-training run on a connected worker.
- Compares model generation results from the connected worker.
- Saves the worker access token in the iOS Keychain.

The iPhone app is a control surface. Model training runs on a separately configured StructureAI worker, not locally on the phone.

## Build

Open `StructureAI.xcodeproj` in Xcode 16.4 or newer. Select the `StructureAI` scheme and build for a generic iOS device.

The GitHub Actions workflow builds an **unsigned IPA** and uploads it as the `StructureAI-unsigned-IPA` workflow artifact. An unsigned IPA is a build package, not a ready-to-install signed app. Installation requires signing with an Apple development or distribution identity and a matching provisioning profile.

## Worker connection

In the app's Settings tab, enter the HTTPS URL of your StructureAI worker and its access token. The token is entered at runtime and stored in the device Keychain. No worker token, signing certificate, private key, or provisioning profile is included in this repository.

Use HTTPS for internet connections. Do not expose a worker endpoint without authentication.

## Source

The main research repository remains separate: https://github.com/Raaniscool/StructureAI
