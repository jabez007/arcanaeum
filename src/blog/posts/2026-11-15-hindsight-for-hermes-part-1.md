---
title: "Hindsight for Hermes, Part 1: My Agent Wrote Its Own Memory Installer"
date: 2026-11-15
author: jabez007
tags:
  - hindsight
  - hermes-agent
  - postgresql
  - bash-scripting
  - linux
  - homelab
  - ai-agents
  - troubleshooting
excerpt: |
  My Hermes Agent session databases are past a gigabyte, in an LXC with a small disk. Hermes and I picked a
  memory server to run on another machine, and Hermes wrote the installer. Codex fitted it to the real laptop,
  and then one of Codex's own recovery steps broke the next step.
featured: false
draft: false
---

# Hindsight for Hermes, Part 1: My Agent Wrote Its Own Memory Installer

_Or: `restart` doesn't always mean start_

Hermes Agent lives in an LXC on my Proxmox host. That container used to run OpenClaw. After [enough fights with it](#/blog/taming-openclaw-proxmox-lxc), I shut OpenClaw down and gave the container to Hermes instead.

I have at least seven Hermes profiles now, and four or five of them are in regular use. Their session databases are over a gigabyte, and the LXC has a small disk that I've been trying to keep under control. I wanted to move some of that memory to another machine.

My local coding agents already use MemPalace for memory, and I'm happy with it there. I asked Hermes what it thought about Hindsight versus MemPalace for itself, and we landed on Hindsight for two reasons. Hermes supports it out of the box, so I wouldn't spend time tinkering to make MemPalace work with Hermes. And it could run on a different machine, so its storage wouldn't come out of the LXC's disk.

Hermes helped pick its own memory server. Then it wrote the installer.

This is part 1, which gets Hindsight installed and running. Part 2 connects Hermes to it and uses it to shrink those session databases.

## The Hindsight laptop and `molty`

Hindsight and PostgreSQL live on a second laptop running MX Linux, which is Debian 12 with SysV init. I gave `molty` an account there, set up the same way as on my dev laptop for [shared project work](#/blog/shared-project-directory-two-linux-users): a regular user, deliberately outside sudoers. Hermes logs in as `molty` with an SSH key.

## A generic installer, then a specific one

Hermes logged into the Hindsight laptop and wrote an installer and a setup guide for me to run with sudo. For a generic Debian box, it was mostly right.

This isn't a generic box, though. I had Codex, running on the Hindsight laptop itself, review the scripts and rework them for the machine they'd actually run on. The header comment of the final installer sums up what I wanted left out:

```bash
# No Docker, systemd, transcript imports, Codex credential reuse, or model calls.
```

There's no systemd because this laptop uses SysV init, and Supervisor keeps Hindsight running. No transcripts get imported, because I only want agents saving notes on purpose. Hindsight gets its own ChatGPT sign-in for `gpt-6-luna` and never touches Codex's credentials. Setup never calls the model. Embeddings and reranking run locally with ONNX.

The final installer is pinned to this laptop. It checks `/etc/machine-id` and refuses to run anywhere else. Hindsight runs as its own `hindsight` account, listens only on `127.0.0.1:8888`, and reaches PostgreSQL over a Unix socket.

Neither agent could run the privileged parts. Hermes logs in as a non-sudoer, and Codex's attempts stopped at `sudo: a password is required`, which is how I wanted it. Codex wrote and tested the fixes, and I ran the installer, the migration, the login, and the startup in my own terminal.

## The working directory followed me into the service account

The installer has a small helper, `as_hindsight`, that runs commands as the `hindsight` user with `runuser`. The first run died with a permission error from uv. It was trying to read a `uv.toml` in `/home/jabez`.

I'd launched the installer from my home directory, which is private. `runuser` switched the user, but it didn't change the working directory, so uv went looking for its config in a directory the `hindsight` account can't read. Passing absolute paths to the requirements files didn't help, because config discovery happens first. On a box where you run installers from `/tmp` or a readable home, this never shows up.

That's the same trap from my [shared directory post](#/blog/shared-project-directory-two-linux-users), where `sudo -u molty` choked on `/home/jabez/source/repos`. Four months later, a different tool and a different account taught me the same lesson.

Codex reproduced the original failure with the pinned uv binary before fixing it. The fix moves into the service home first. The function body is a subshell, `( ... )` instead of `{ ... }`, so the `cd` never changes the installer's own working directory. With most of its environment variables left out, it looks like this:

```bash
as_hindsight() (
    # runuser preserves cwd; private administrator homes break uv config discovery.
    cd -- "$HOME_DIR" || return
    exec runuser -u hindsight -- env -i HOME="$HOME_DIR" PATH=/usr/bin:/bin "$@"
)
```

If the service home is missing, `cd` fails and the function returns before `runuser` ever runs. `env -i` starts the command with an empty environment, so the service account gets only the variables the function lists and nothing from my shell.

## Getting the database off the NVMe

The Hindsight laptop has a 256 GB NVMe and a 2 TB hard disk mounted at `/home`. The first install put PostgreSQL in its default spot, `/var/lib/postgresql/15/main`, on the NVMe.

Codex's first recommendation was to keep the live database on the NVMe for speed and put only the backups on the hard disk. That's a reasonable default, but it isn't how I use these disks. The NVMe is for application code, which gets written rarely and read often. The hard disk is for data that gets written often, even if it's slower. A memory server's database gets written every time an agent saves something, so it belongs on the hard disk with its backups:

| What                                                                    | Disk     |
| :---------------------------------------------------------------------- | :------- |
| Hindsight app, Python runtime, config, caches, logs                     | NVMe     |
| Live PostgreSQL data, backups, and exports under `/home/hindsight-data` | 2 TB HDD |

Looking at that table again, the logs break my own rule. They get written all the time, and they're still on the NVMe. I missed that in my own setup, so moving them is on the to-do list.

The other trade-off is that backups on the same disk as the database don't survive that disk dying. An off-machine copy is on the to-do list too.

The installer grew a `migrate-storage` command for the move. Before touching anything, it compares the UUID of the filesystem mounted at `/home` with the 2 TB disk's UUID. If that disk ever failed to mount, `/home` would be an empty directory on the NVMe, and anything written under `/home/hindsight-data` would land on the wrong disk without complaint. The script that launches the Hindsight API runs the same check and refuses to start.

The migration refuses unfamiliar paths and any cluster with external WAL or tablespaces, since those need their own plan. It stops Hindsight and PostgreSQL and copies the cluster into a scratch directory with `rsync --checksum`, which compares file contents instead of trusting modification times. Using a scratch directory means an interrupted copy can resume on the next run. Then it runs the same rsync again as a dry run. If that pass would transfer anything, some source file doesn't match its copy, and the script stops with PostgreSQL's configuration untouched. Only after the check passes does it rename the copy into place, point `data_directory` at the new path, and check that the running database reports that path.

Codex tested it against disposable PostgreSQL 15 clusters with 100 synthetic rows, covering repeat runs, interrupted copies, a missing disk, and conflicting targets. The real migration was one command:

```bash
sudo bash /home/jabez/hindsight-setup.sh migrate-storage
```

It didn't work the first time, or the second.

## A lock nobody was holding

The first attempt failed right away:

```text
ERROR: Another Hindsight management operation is active.
```

Nothing else was running. No other management command was in the process list, and the lock record in the kernel pointed at a process that had already exited.

As best I can tell, this one came from Hermes' original version. It took its lock the common way, by opening the lock file on descriptor 9 in the script's own shell and calling `flock` on it. The general shape:

```bash
exec 9>"$LOCK_FILE"
flock -n 9 || die "Another Hindsight management operation is active."
```

A `flock` lock belongs to the open file, not to the process that took it. Every child process the script started inherited descriptor 9, including the daemons it launched. When the script exited, those daemons kept running with a copy of the descriptor, and the lock stayed held. That's also why the kernel's record named a process that no longer existed. It records who took the lock, not who still has the file open.

The fix hands the lock to a separate `flock` process with `--close`. `flock` can run a command but not a shell function, so it starts a fresh Bash that sources the script and calls `run_locked`:

```bash
flock --nonblock --conflict-exit-code 75 --close "$lock_file" \
    /bin/bash -c 'source "$1"; run_locked "$2"' hindsight-management \
    "$(readlink -f "${BASH_SOURCE[0]}")" "$command"
```

The `flock` process holds the lock until the command finishes. `--close` closes the lock file's descriptor before the command starts, so the command and any daemons it launches never get a copy. Sourcing the script doesn't rerun it, because `main` only runs behind a `BASH_SOURCE` check at the bottom.

One thing the fix doesn't do is delete the lock file. That's the tempting shortcut, and it's wrong. If one process has the old file locked and another creates a new file at the same path, they're now locking different files, and both think they're alone.

For the one-time recovery, Codex had me restart the installation's own services so they'd drop their inherited copies of the lock, and then retry with the fixed script.

## `restart` only stopped it

The retry failed with a different error:

```text
ERROR: Supervisor must be running before migration.
```

This one was Codex's. Its recovery steps included `service supervisor restart`, on the reasonable assumption that a restart means stop, then start. On this MX laptop, `restart` stopped Supervisor and left it stopped. The Supervisor log showed it shutting down, and its control socket was gone. Nothing ever started it back up.

> Narrator: _The reviewer needed a reviewer._

The recovery instructions now end with an explicit `service supervisor start`. The installer and the migration also share an `ensure_supervisor` helper that doesn't trust the init script at all. It asks `supervisorctl pid` over the control socket and accepts only a positive number. If Hindsight's config is the only one in `conf.d`, the helper starts Supervisor and waits up to ten seconds for it. If Supervisor manages other programs too, the helper refuses, because starting Supervisor would start those programs as well.

The third attempt worked. PostgreSQL's running command and its configuration both point at `/home/hindsight-data/postgresql/15/main` on the hard disk. The original NVMe copy is still at `/var/lib/postgresql/15/main` as a fallback. It stopped getting writes at the cutover, so going back to it would mean reconciling everything written since.

## Keys, banks, and what gets remembered

Hindsight's API only listens on loopback, so Hermes will reach it through an SSH tunnel as `molty`. Both machines are on my home network, so the tunnel goes straight over the LAN. My [Tailscale setup](#/blog/tailscale-openclaw-proxmox-lxc) is only for reaching specific machines when I'm away from home, and this doesn't need it.

That means two credentials. The SSH key gets Hermes onto the Hindsight laptop as `molty`, and a Hindsight bearer key gets it into the API and the MCP endpoint. Without the bearer key, a request to list banks comes back `401`. Codex wrote a small script to hand that key to `molty` without it passing through my terminal history. It passed tests with synthetic keys, but I haven't run it for real yet.

Hindsight organizes memories into banks, and separate bank names can keep agents' memories apart. This install uses Hindsight's built-in `ApiKeyTenantExtension` with a single key, though, and that key can reach every bank.

Hermes' native Hindsight provider retains conversation turns automatically by default, and I don't want every conversation going into long-term memory. The prepared configuration skips the native provider and connects through MCP instead. It points at a `shared` bank and exposes only three tools, `retain`, `recall`, and `reflect`. While Hindsight is a pilot, some profiles also keep their existing memory provider. If I ever switch to the native provider, the guide says to set `auto_retain: false`.

On the server side, `HINDSIGHT_API_STORE_DOCUMENT_TEXT=false` stops Hindsight from keeping the source text of what gets retained, and LLM tracing is off. Anything retained still goes to Hindsight and to the model, so none of this makes it safe to dump transcripts or credentials into it.

## Where part 1 ends

The current state:

- PostgreSQL runs from the hard disk.
- Hindsight runs as its own account on loopback under Supervisor, logged into its own ChatGPT session.
- An unauthenticated request gets a `401`.
- `molty` can SSH in with its key.

Still to do:

- Hand the API key to `molty` and fetch it into the Hermes profile's `.env`.
- Start the tunnel from the Hermes LXC and add the MCP server to Hermes' config.
- Retain a made-up, harmless note, recall it, reflect on it, and look at what Hindsight actually stored.
- Move Hindsight's logs off the NVMe.
- Take a real backup and restore it into a throwaway database.
- Get backups off this machine, maybe with [the rclone pipeline](#/blog/headless-gdrive-sync-lxc) I already use for my home directory.

The guide also includes an optional systemd user service to keep the tunnel up. It runs on the Hermes side, in the same LXC where `systemctl --user` [gave me trouble with OpenClaw](#/blog/taming-openclaw-proxmox-lxc). We'll see how that goes.

## Final thoughts

- **Switching users doesn't switch directories.** `runuser` and `sudo -u` both keep your working directory. If the new account can't read it, `cd` somewhere it can first.
- **An inherited descriptor can hold a lock after its owner exits.** `flock --close` keeps daemons from taking the lock with them. Deleting the lock file isn't a fix.
- **Read the init script before trusting `restart`.** On this laptop, Supervisor's `restart` only stops it. That goes for the reviewer too.

Shrinking those gigabyte session databases is part 2. The profiles go back through their old sessions, save anything durable to Hindsight, and then turn on the auto-prune that Hermes doctor recommends. So far, the only thing Hindsight has said to anyone is `401`.
