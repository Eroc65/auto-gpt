# Remote Chrome sign-in for Claude in Chrome

Lets you get Chrome on your PC signed in to Claude while you're away, so
Claude in Chrome can act in your browser.

`open-claude-signin.js` opens Chrome on your PC at `claude.ai/login` (and the
Claude in Chrome extension page). It can also keep the PC awake. **It never
handles your password.** You finish signing in yourself, over a remote-desktop
connection. Password and 2FA steps stay with you.

## One-time setup (do this while you're at the PC)

1. Install **Chrome Remote Desktop** (https://remotedesktop.google.com/access),
   turn on remote access and set a PIN. Install the Chrome Remote Desktop app
   on your phone.
2. Install the **Claude in Chrome** extension and pin it.
3. Install Node.js 20+ and clone this repo on the PC.
4. Set the PC to not sleep on AC power, or use `--keep-awake` below.
5. Optional: so Claude can start the script for you, connect a Claude Code
   session to this PC (Claude desktop app → Settings → Claude Code →
   Remote Control, and add the repo folder).

## When you're away

1. Start the script on the PC, in one of these ways:
   - Ask a Claude Code session connected to your PC through Remote Control to
     run it, or
   - Start it yourself from Chrome Remote Desktop:
     ```bash
     node scripts/remote-chrome-signin/open-claude-signin.js --keep-awake 4
     ```
2. Open Chrome Remote Desktop on your phone, connect to the PC, and sign in to
   claude.ai in the Chrome window that opened.
3. Open the Claude in Chrome side panel and give it the task.

## Options

| Flag | Meaning |
| --- | --- |
| `--profile "Profile 1"` | Use a specific Chrome profile. The name is in `chrome://version` under Profile Path. |
| `--keep-awake <hours>` | Stop the PC from sleeping for N hours (macOS `caffeinate`, Windows `SetThreadExecutionState`, Linux `systemd-inhibit`). |
| `--no-extension-page` | Open only the sign-in page. |
| `--dry-run` | Print the commands without running them. |

## Security notes

- Use a strong Chrome Remote Desktop PIN, and keep 2FA on your Claude and
  Google accounts.
- While Claude in Chrome runs unattended it can act as you on any site you're
  signed in to. Give it a separate Chrome profile with only the accounts it
  needs (`--profile`).
