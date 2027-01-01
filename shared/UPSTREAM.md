# Upstream shared modules

MIT modules from https://github.com/NARBEHOUSE/Narbehouse.github.io/tree/main/bennyshub/shared, retrieved 13 December 2026. Upstream baseline blob identifiers:

- platform.js: bcc58f46a1625e7793d399fce6e2fa8b21d8d5f6
- scan-status-badge.js: e29ae4c448ac58fbcc42f67a8ab434f23e82f01e
- choice-scan.js: 4bf8dc9f86b083d1a1123675bbd34dc7644c6940
- choice-scan-adapter.js: b736a81d206a3423ff47da9d578a3cfc7cf2c6a3
- scan-manager.js: 8b6cc36d19386b40a0442ac2e72fe529301000c7
- voice-manager.js: bc298f7fa3937fb37b54d49255b7697c5430053f
- safe-audio.js: e6cab3d7087302975e14c26bf37f8efa3ad94c14
- ios-audio-fix.js: a6b84ac7d855b881f2684ac2e5ab182c864dd4ca
- communication-channel.js: 5853d2447f33e92bb8743ec6f2ff3a65694ff0e8
- communication-speech.js: c9930c6f8eeb757572c2bd3f1bb009e3b655a0ec

Standalone communication speaker worker assets are not included in this foundation. Same-origin hub communication integration and external-frame settings transport need validation. Standard browser voice fallback remains available.

Local voice-manager, communication-speech and iOS wake-up adaptations restrict offline launches to local device voices without changing the saved settings. The upstream scanner and platform input boundary remain unchanged.
