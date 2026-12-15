# SCROLL-01 · System scrollbar preferences

SB-03 A gives the operating system priority. The [main process](../../main/app.cjs) starts one [preference observer](../../main/scrollbar-policy.cjs) for the application window. The [sandboxed preload](../../main/preload.cjs) exposes `window.itacan.onScrollbarPolicy(callback)`. It returns an unsubscribe function. The callback receives only `auto`, `always` or `native`. It subscribes before requesting the initial value and discards a late initial reply if a live change arrived first. No library, Settings or network access is involved.

| Result | Meaning for [the renderer](../../renderer/ui/scrollbar.js) |
|---|---|
| `native` | Initial state, unavailable or ambiguous signal, observer failure or accessibility override. Leave Chromium in control. |
| `auto` | The system explicitly allows hiding. Eligible regions can use the shared reveal and fade behavior. |
| `always` | Keep at least the ordinary thumb visible whenever an eligible region overflows. |

Geometry has a separate veto. The measured gutter tests whether the application can safely fit the treatment. A preference is never inferred from its thickness. [Electron nativeTheme](https://www.electronjs.org/docs/latest/api/native-theme) high contrast, inverted colors and Windows forced colors take priority. Changes re-evaluate the latest preference. The renderer also watches forced colors and increased contrast. Reduced motion remains independent.

## Windows

The [small Windows helper](../../scripts/ScrollbarPolicy.cs) subscribes to [UISettings.AutoHideScrollBarsChanged](https://learn.microsoft.com/en-us/uwp/api/windows.ui.viewmanagement.uisettings.autohidescrollbarschanged?view=winrt-26100) before its initial read of [AutoHideScrollBars](https://learn.microsoft.com/en-us/uwp/api/windows.ui.viewmanagement.uisettings.autohidescrollbars?view=winrt-26100). This API requires Windows 10 version 1903 or later. True means automatic hiding. False means always visible. Each event reads the current value again.

Electron starts the helper hidden, without a shell or arguments. Standard output carries one policy per line. The helper blocks on its input pipe. A resume notification requests a fresh read. Closing the pipe releases the WinRT subscription and ends the process. Failure to start, unreadable values, loss of the pipe or process exit leave native rendering available. There is no polling or preference write.

### Build and distribution

- The [Windows development launcher](../../Open%20Itacan.cmd) starts Electron with `--itacan-dev`. After obtaining the single-instance lock, the application runs [the regular build](../../scripts/build.mjs). Both a source launch and `npm.cmd run build` invoke [the same compilation step](../../scripts/scrollbar-policy.mjs).
- Build the Windows payload on Windows. The system .NET Framework compiler and WinRT metadata produce `build/app/main/scrollbar-policy.exe`. No package install is needed for the helper. Windows locks a running executable against deletion. A rebuild moves that busy helper outside the package under `build/`. Its existing observer continues running. A subsequent build removes the retired file once it is unlocked.
- Ship the unpacked `build/app` tree as `resources/app` with the helper beside the main process files. The packaged application runs the existing executable directly. Keep the executable on disk. A future archive format or signed installer needs its own packaging check.
- Non-Windows builds omit the helper. If compiler or metadata is unavailable the Windows build warns and continues. Check for the executable and run the package proof before qualifying a Windows release. A missing or blocked helper gives native scrollbars.

## Other platforms

On macOS [Electron systemPreferences](https://www.electronjs.org/docs/latest/api/system-preferences) subscribes to `AppleShowScrollBarsSettingChanged`, reads the `AppleShowScrollBars` string and reads again on change and resume. Explicit `Always` and `WhenScrolling` map to `always` and `auto` respectively. Automatic, unknown and absent values stay native because [AppKit's preferred style](https://developer.apple.com/documentation/appkit/nsscroller/preferredscrollerstyle?language=objc) can depend on the input device. Overlay geometry still disqualifies styling. Window teardown removes the distributed notification and Electron listeners. Linux and other unresolved environments keep native controls.

## Focused proof

The platform checks used Windows 10.0.26300, Electron 45.4.1 and Chromium 156.0.8078.100. The user's system setting was left untouched. Offscreen testing used disposable profiles and no personal library.

| Check | Result and scope |
|---|---|
| Direct read and source startup | A separate WinRT read returned true. The real `--itacan-dev` branch rebuilt the source and delivered `auto` through the sandboxed preload. The test bootstrap suppressed window display, focus and fullscreen. The window reported opacity 0 and no focus. |
| Helper and packaged path | [Windows package proof](../../test/scrollbar-policy.desktop.mjs) observed `auto` on the initial read, retired the running helper from a scratch build, received `auto` on refresh and verified exit 0 on pipe closure and subsequent cleanup. A temporary Electron distribution with `resources/app` and a hidden startup harness reported `app.isPackaged` true. The production main and preload delivered `auto`. With a simulated missing compiler and absent executable, the same package delivered `native`. Both windows reported opacity 0 and no focus. |
| Isolated events | All four [policy tests](../../test/scrollbar-policy.test.mjs) passed. They cover split messages, duplicate suppression, automatic and always-visible switches, accessibility precedence, resume, helper failure, macOS defaults, unknown platforms, cleanup and out-of-order preload replies. These use simulated event sources. |

Reproduce from the Itacan directory with `node --test test/scrollbar-policy.test.mjs`, then on Windows run `npm.cmd run build` and `node test/scrollbar-policy.desktop.mjs`. The latter stages and removes a disposable unpacked package. An earlier Playwright driver stalled on teardown after both readings. The final bounded package harness records its result in the temporary profile and exits directly. Normal close workflows are outside this probe.

Physical qualification remains for a live Windows accessibility toggle in both directions, actual sleep and resume, high contrast and assistive technology, macOS hardware and Linux desktop behavior. The successful Windows subscription and simulated updates do not establish delivery of an actual settings change. A release signature, archive or installer was outside this local verification.
