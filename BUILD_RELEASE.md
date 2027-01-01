# Rebuild GSCC Desktop 0.3.2

Standard EXE installer: NSIS 3.11, official compiler. The `dist` folder contains
prebuilt GSCC.exe and the three redistributable SDK DLLs. Project code and
installer source are separate and auditable. Redistributable licenses are in
`third-party`.

To rebuild the desktop executable on a Windows build machine, obtain Microsoft
WebView2 SDK 1.0.4443.33 from NuGet and unpack the official release. Use the .NET
Framework 4.8 compiler or current Roslyn C# compiler, explicitly reference the
.NET Framework 4.8 assemblies and the two SDK DLLs in `lib/net462`. Build
`desktop/GSCC.cs` and `desktop/AssemblyInfo.cs` as x64 WinExe with
`desktop/gscc.ico`. Copy the compiled GSCC.exe plus `Microsoft.Web.WebView2.Core.dll`,
`Microsoft.Web.WebView2.WinForms.dll` and `runtimes/win-x64/native/WebView2Loader.dll`
into `dist/`. No other SDK/runtime DLLs need to be distributed. Keep notices.

With NSIS installed and your working directory at the project root, run:

```
makensis -NOCD installer/nsis/GSCC.nsi
```

The script produces `GSCC_Setup_V0.3.2_x64.exe`. NSIS uses its normal 32-bit
installer stub and installs the x64 application on 64-bit Windows. The source
package can be tested using `npm run check` and `npm test` (Node.js 22+).

Before a public release, validate the full install/uninstall/repair flow on a
clean Windows Server 2022 test VM; verify with Defender, sign the executable and
publish a SHA-256 checksum. Do not use any exclusion or policy bypass to
interpret a failed security scan as a pass.
