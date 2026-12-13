#!/usr/bin/env node
// Opens Google Chrome on THIS computer at the Claude sign-in page so you can
// finish signing in remotely (e.g. from your phone via Chrome Remote Desktop),
// and optionally keeps the computer awake so Claude in Chrome can keep working
// while you are away.
//
// This script never asks for, stores, or types your password. You sign in
// yourself; it only opens the right pages and keeps the machine awake.
//
// Usage:
//   node scripts/remote-chrome-signin/open-claude-signin.js [options]
//
// Options:
//   --profile <name>     Chrome profile directory to use, e.g. "Default" or
//                        "Profile 1" (see chrome://version -> Profile Path).
//   --keep-awake <hours> Prevent the computer from sleeping for N hours
//                        (default 0 = don't). Display may still turn off.
//   --no-extension-page  Don't open the Claude in Chrome extension page.
//   --dry-run            Print what would run without launching anything.

import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';

const CLAUDE_LOGIN_URL = 'https://claude.ai/login';
// Chrome Web Store search for the official extension; avoids hard-coding an ID.
const EXTENSION_URL =
  'https://chromewebstore.google.com/search/Claude%20in%20Chrome';

function parseArgs(argv) {
  const opts = { profile: null, keepAwakeHours: 0, extensionPage: true, dryRun: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--profile') opts.profile = argv[++i];
    else if (a === '--keep-awake') opts.keepAwakeHours = Number(argv[++i]);
    else if (a === '--no-extension-page') opts.extensionPage = false;
    else if (a === '--dry-run') opts.dryRun = true;
    else if (a === '-h' || a === '--help') {
      console.log('See the header of this file or README.md for usage.');
      process.exit(0);
    } else {
      console.error(`Unknown option: ${a}`);
      process.exit(2);
    }
  }
  if (!Number.isFinite(opts.keepAwakeHours) || opts.keepAwakeHours < 0) {
    console.error('--keep-awake must be a non-negative number of hours');
    process.exit(2);
  }
  return opts;
}

function findChrome() {
  const candidates = [];
  if (process.platform === 'win32') {
    for (const base of [process.env.PROGRAMFILES, process.env['PROGRAMFILES(X86)'], process.env.LOCALAPPDATA]) {
      if (base) candidates.push(join(base, 'Google', 'Chrome', 'Application', 'chrome.exe'));
    }
  } else if (process.platform === 'darwin') {
    candidates.push('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome');
    if (process.env.HOME) {
      candidates.push(join(process.env.HOME, 'Applications/Google Chrome.app/Contents/MacOS/Google Chrome'));
    }
  } else {
    candidates.push('/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/opt/google/chrome/chrome');
  }
  return candidates.find((p) => existsSync(p)) ?? null;
}

function run(cmd, args, dryRun, { detached = true } = {}) {
  console.log(`> ${cmd} ${args.map((a) => (/\s/.test(a) ? `"${a}"` : a)).join(' ')}`);
  if (dryRun) return null;
  const child = spawn(cmd, args, { detached, stdio: 'ignore', windowsHide: true });
  child.on('error', (err) => console.error(`Failed to start ${cmd}: ${err.message}`));
  if (detached) child.unref();
  return child;
}

function keepAwake(hours, dryRun) {
  if (!hours) return;
  const seconds = Math.round(hours * 3600);
  if (process.platform === 'darwin') {
    // -i: no idle sleep, -s: no system sleep on AC power.
    run('caffeinate', ['-is', '-t', String(seconds)], dryRun);
  } else if (process.platform === 'win32') {
    // ES_CONTINUOUS | ES_SYSTEM_REQUIRED, held for the requested time.
    const ps = [
      "$sig='[DllImport(\"kernel32.dll\")] public static extern uint SetThreadExecutionState(uint f);';",
      "$k=Add-Type -MemberDefinition $sig -Name K -Namespace W -PassThru;",
      '$k::SetThreadExecutionState(0x80000001) | Out-Null;',
      `Start-Sleep -Seconds ${seconds};`,
      '$k::SetThreadExecutionState(0x80000000) | Out-Null',
    ].join(' ');
    run('powershell.exe', ['-NoProfile', '-WindowStyle', 'Hidden', '-Command', ps], dryRun);
  } else {
    run('systemd-inhibit', ['--what=idle:sleep', '--why=Claude in Chrome', 'sleep', String(seconds)], dryRun);
  }
  console.log(`Keeping this computer awake for ${hours} hour(s).`);
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  const chrome = findChrome();
  if (!chrome) {
    console.error('Google Chrome was not found. Install it, or edit findChrome() with its path.');
    process.exit(1);
  }

  const args = ['--new-window'];
  if (opts.profile) args.push(`--profile-directory=${opts.profile}`);
  args.push(CLAUDE_LOGIN_URL);
  if (opts.extensionPage) args.push(EXTENSION_URL);

  run(chrome, args, opts.dryRun);
  keepAwake(opts.keepAwakeHours, opts.dryRun);

  console.log('\nChrome is open at the Claude sign-in page.');
  console.log('Connect with Chrome Remote Desktop (or another remote-desktop app) to finish signing in.');
}

main();
