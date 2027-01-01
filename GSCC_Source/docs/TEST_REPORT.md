# GSCC Desktop 0.3.0 – Build and test report (2027-01-01)

## Completed
- New standard installer built with NSIS 3.11 (Debian 3.11-1). The Debian package
  index was verified using the Debian archive keyring; hashes of downloaded
  NSIS packages matched the signed index. Previous hand-written PE launcher
  and bootstrap scripts were excluded from the new project/distribution.
- GSCC.exe was compiled as a 64-bit Windows GUI executable with Microsoft's
  Roslyn compiler 4.11, against the .NET Framework 4.8 reference assemblies
  and WebView2 SDK 1.0.4443.33. Target machine compilation is not required.
  The redistributable WebView2 SDK DLLs and notices are included. The runtime
  installer is obtained from Microsoft if needed and its Authenticode signature
  is checked on Windows before execution. The release executable itself is unsigned.
- NSIS packaging was inspected with 7-Zip, full archive extraction succeeded;
  every GSCC payload file was compared with the source distribution.
- JavaScript syntax checked; 41/41 automated Node tests passed (including
  HTTP auth/CSRF smoke tests, data preservation, discovery and catalog tests).
- Added a test exercising actual setup stdout for fresh and reset credentials, checking the dialog extraction pattern and that neither generated password is saved in plaintext. Password display/copy uses a dedicated read-only Windows Forms dialog; UI and clipboard must still be verified on Windows.
- NSIS main window is hidden while the visible settings assistant is active; PowerShell console is hidden for presentation only. The installer restores its main window on exit. This is not a change to execution policy or Defender.
- PowerShell scripts parsed successfully with System.Management.Automation
  7.4.22 AST parser; this is a syntax check, not execution under Windows 5.1.
- All explicitly invoked PowerShell commands in this release omit execution
  policy overrides. No Defender settings are changed. Old recognized tasks
  that use execution policy overrides must be explicitly renewed rather than
  invoked from the new start helpers.
- No game files, passwords, user data or access tokens included.

- 0.3.0 regression tests cover the previous exact firewall error's summary,
  non-colliding variable names, old stored events, redacted technical logs,
  expansion profiles, Modrinth query validation/response filtering, and mocked-DOM
  rendering of status cards, planned catalogue and mods preview.
- Actual live Modrinth request for a NeoForge 1.21.1 example returned 52 hits,
  including 20 server-compatible metadata results in the first page.
- Browser execution was attempted but the Chromium executable was unavailable;
  the visible frontend was tested with mock-DOM unit tests, not visually in a browser.

## Not validated here
- Native installation on Windows Server 2022 and UAC behavior, actual WebView2
  rendering, runtime installer, scheduled tasks, system uninstall and SteamCMD.
- Microsoft Defender scan of this new installer; no assurance of non-detection.
  Do not disable Defender or change policy if a file is blocked. Submit for
  analysis via Microsoft Security Intelligence.
- Game compatibility: 116 catalog entries; six start adapter previews. Start,
  shutdown and game-specific options require per-game Windows tests.

The installer is for supervised testing, not a fully validated public release.

## 0.3.1
- 54 automated Node tests passed (including 13 additional pagination,
  CurseForge, path validation, download hash, package metadata, update monitor,
  provider directory and mock-DOM UI tests).
- Live Modrinth search at offset 0 and 20 returned 20 different hits per page
  out of 1997 for MC 1.21.1 / Fabric modpacks. Live versions query returned 15
  records for Cobblemon Official Modpack [Fabric].
- Native x64 desktop and stop utilities compiled against .NET Framework 4.8.
  Native Task Scheduler COM/WMI, installer, archive preparation with real large
  packs, CurseForge API with a real user key, SmartScreen, Defender and actual
  game runtime are NOT validated on Windows here.
- No third-party mod execution, game files, passwords, user data or API keys bundled.
- Update preparation, not in-place server update: existing worlds untouched.

## 0.3.2
- 59 automated Node tests passed. New tests cover local encrypted credentials,
  credential persistence/removal, failed validation preserving an existing key,
  official endpoint validation (mocked), manual ZIP import and rejection of
  invalid input. Real local HTTP integration test checks auth/CSRF, key
  status without secrets, import and related links without a key.
- Mock-DOM regression verifies no pinned Create Live 4 card, pagination and
  provider/import controls.
- Real approved CurseForge API key not available: connection validation against
  the official API was tested with mock responses only.
- Manual upload tested using a synthetic ZIP; no third-party archive was
  executed/extracted. A large live Windows upload and native WebView2 behavior
  remain untested. No automatic Minecraft start or install from imported ZIP.
