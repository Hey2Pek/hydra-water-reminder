# Security dependency remediation — 16 October 2026

## Current release preparation — 30 October 2026, version 1.1.2

This section supersedes the historical versions and audit counts below. Expo is
57.0.31; the compatible UI, location, notifications and Router patch updates are
installed. `decode-uri-component` is now the official 0.5.1 security release
(GHSA-qr28-fpjm-wq7f), with only its CommonJS compatibility packaging patch.
`node-forge` is pinned to the official 1.4.2 fix; its obsolete local RSA patch was
removed. The local `braces@3.0.3` mitigation remains.

The latest production audit reports **9 package-level warnings: 6 low and 3 high,
0 moderate and 0 critical**. Remaining advisory roots are `deepmerge` and `zod`
in the Expo configuration/CLI dependency graph. They are not imported by the app's
runtime source, but the tooling exposure is not dismissed. No compatible upstream
fix is installed for these remaining roots. Do not force a breaking Zod major
override or accept npm's suggested SDK downgrade merely to clear the report.
The audit is **not clean**; targeted patch validation is not a full security audit.

Build/submission were not started. Native signing and real iPhone acceptance
remain required; see [the release guide](RELEASE_1_1_2.md).

Historical record follows.

Current baseline: Expo SDK 57.0.30, React Native 0.86.3 and Hermes V1 250829098.0.17. The user approved this SDK upgrade after the initial SDK 56 security remediation. The water-goal behavior is unchanged; the exercise grid is horizontally centered without changing card sizes or icons. Security changes are dependency overrides and reproducible source patches, not an advisory ignore list.

## Published fixes and compatibility

| Dependency | Resolution | Validation |
| --- | --- | --- |
| `decode-uri-component` | Override to published 0.5.0 (GHSA-vcc3-ghjq-m6fr). Its upstream scanner remains unchanged; a two-line packaging patch exposes CommonJS for the Router's `query-string` 7.1.3. | Valid Turkish/UTF-8, plus signs, arrays, query round trips, malformed input up to 300,000 characters in a child process with a timeout. |
| `image-size` | Removed by the SDK 57 Metro toolchain (GHSA-5p2g-fcmc-qvqq and GHSA-w3rx-r6r6-pgpr). The temporary SDK 56 override to 2.0.4 is no longer needed. | Lockfile verifies absence of the old package; both Metro copies read the real PNG asset through their internal reader. |
| `xcode → uuid` | Scoped override to published 11.1.1 (GHSA-w5hq-g745-h8pq), retaining CommonJS. | Xcode's 24-character project-ID generation, UUID validity and undersized v5 buffer rejection. |
| `argparse` | Override to 2.0.1, which removes the vulnerable `sprintf-js` dependency (GHSA-hp3w-g68c-fv3c). | Legacy js-yaml 3 CLI help and YAML-to-JSON conversion still work through argparse's backwards-compatible aliases. Deprecation notices are expected, not security failures. |

## Local patches where no fixed release is published

- `braces@3.0.3`: a non-disableable nesting limit of 128 in parsing and each recursive compile/expand/stringify walker prevents the reported deeply nested pattern from exhausting the call stack. Excessive inputs fail with a bounded `SyntaxError`, not a stack overflow. Ordinary patterns and direct AST entry points are covered. This is a local mitigation for GHSA-vfj7-8cjw-p6xm, not an official upstream release or a guarantee against every possible resource-exhaustion input. Untrusted-pattern callers still need error handling.
- `node-forge@1.4.0`: backport the nested DigestAlgorithm element-count check from [upstream PR #1152](https://github.com/digitalbazaar/forge/pull/1152/files) for GHSA-86w9-cpqp-85rv. That PR is open, not a released upstream fix. Tests use generated test-only RSA keys and confirm that valid SHA-256 signatures (with or without optional NULL parameters) pass while an extra nested element is rejected. This is not a general cryptographic audit of Forge.

`patch-package@8.0.1` is a production dependency so EAS/npm installations can apply the patches even when development dependencies are omitted. `postinstall` applies them with `--error-on-fail`, then checks the required dependency versions and patch guards. A failed/missing patch stops installation rather than silently producing an unpatched build. `npm run test:security` executes the behavioral regressions. `patches/` and the verification scripts must remain included in EAS archives. Do not install with `--ignore-scripts` for a release.

## Raw audit is not the same as patched-code verification

The original production audit reported 44 package-level warnings. After the SDK 57 upgrade and security remediation, the production scan reports **0 critical, 0 moderate, 28 high** package-level warnings rooted in the two locally patched dependencies (`braces`, `node-forge`). Upper packages inherit the same warnings. The audit service identifies versions, not these local code changes; warnings have not been suppressed or relabelled. The raw audit is therefore **not clean**, despite the targeted regression tests passing. Recheck the scan and upstream releases before a future release; replace these local patches with official fixes once compatible releases are available. This remediation is not evidence that the entire app is vulnerability-free.

## Release checks

SDK 57 checks: 11 security/compatibility regressions, 333 application tests, TypeScript and ESLint pass. `expo-doctor@1.21.4` now reports **21/21**. Hermes V1 250829098.0.17 is newer than the memory-regression fix in 250829098.0.16; this is checked directly in the installed React Native properties and by Doctor. See [Expo's regression notes](https://expo.dev/changelog/sdk-57#known-regressions).

A fresh SDK 57 `npm ci` successfully re-applied all three patches and passed the install-time verification. Both iOS and Android JavaScript/Hermes exports succeeded. These do not constitute a native device test or a completed store build.

The duplicate `ios.icon` PNG setting was removed. The shared `expo.icon` still selects the same Hydra PNG; a regression test calls the installed iOS icon selector and verifies the preserved bundle identifier. No branding asset was changed. The prior schema check is resolved without converting or replacing the logo.

Do not report the entire release as cleared based on these targeted security fixes.

```sh
npm ci
npm run test:security
npm run typecheck
npm run lint
npm test
npx expo-doctor
npx expo export --platform ios
```

Use a Node version supported by React Native tooling: `^20.19.4 || ^22.13.0 || ^24.3.0 || >=25.0.0`. Checks in this task use Node 24.19.0; the machine's separate Node 22.12.0 executable is below that requirement. A new native build is needed for distribution. An already-started or completed build does not acquire these changes automatically.
