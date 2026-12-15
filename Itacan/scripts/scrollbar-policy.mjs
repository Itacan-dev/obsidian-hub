import {execFile} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import {readdir, rename, unlink} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {promisify} from 'node:util';

// Windows locks an executing image against deletion but allows a rename.
// Keep running observers alive and leave the next package free of old helpers.
export async function releaseScrollbarPolicy(output) {
  if (process.platform !== 'win32') return;
  const parent = path.dirname(output);
  const program = path.join(output, 'main', 'scrollbar-policy.exe');
  try {
    for (const name of await readdir(parent)) {
      if (!/^scrollbar-policy\.[a-f0-9-]{36}\.old$/.test(name)) continue;
      try { await unlink(path.join(parent, name)); }
      catch (error) { if (error.code !== 'EPERM' && error.code !== 'ENOENT') throw error; }
    }
    await unlink(program);
  } catch (error) {
    if (error.code === 'ENOENT') return;
    if (error.code !== 'EPERM' || error.syscall !== 'unlink' || path.resolve(error.path) !== path.resolve(program)) throw error;
    await rename(program, path.join(parent, 'scrollbar-policy.' + randomUUID() + '.old'));
  }
}

// Build with Windows' own .NET Framework and WinRT metadata. Missing tooling
// or an older Windows API leaves the native scrollbar available.
export async function buildScrollbarPolicy(directory) {
  if (process.platform !== 'win32') return;
  try {
    const root = process.env.SystemRoot;
    const framework = path.join(root, 'Microsoft.NET', 'Framework', 'v4.0.30319');
    const metadata = path.join(root, 'System32', 'WinMetadata');
    await promisify(execFile)(path.join(framework, 'csc.exe'), [
      '/nologo', '/target:exe', '/platform:anycpu', '/optimize+',
      '/reference:' + path.join(framework, 'System.Runtime.dll'),
      '/reference:' + path.join(framework, 'System.Runtime.InteropServices.WindowsRuntime.dll'),
      '/reference:' + path.join(metadata, 'Windows.UI.winmd'),
      '/reference:' + path.join(metadata, 'Windows.Foundation.winmd'),
      '/out:' + path.join(directory, 'scrollbar-policy.exe'),
      fileURLToPath(new URL('./ScrollbarPolicy.cs', import.meta.url))
    ], {windowsHide:true, timeout:15000});
  } catch (error) {
    console.warn('Using native Windows scrollbars. Preference helper unavailable.', error.stdout || error.message);
  }
}
