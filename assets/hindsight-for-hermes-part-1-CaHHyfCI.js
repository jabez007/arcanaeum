const e="2026-11-15-hindsight-for-hermes-part-1",t="hindsight-for-hermes-part-1",s={title:"Hindsight for Hermes, Part 1: My Agent Wrote Its Own Memory Installer",date:"2026-11-15",author:"jabez007",tags:["hindsight","hermes-agent","postgresql","bash-scripting","linux","homelab","ai-agents","troubleshooting"],excerpt:`My Hermes Agent session databases are past a gigabyte, in an LXC with a small disk. Hermes and I picked a
memory server to run on another machine, and Hermes wrote the installer. Codex fitted it to the real laptop,
and then one of Codex's own recovery steps broke the next step.
`,featured:!1,draft:!1},o=12,n=[{id:"section-1",title:"The Hindsight laptop and molty"},{id:"section-2",title:"A generic installer, then a specific one"},{id:"section-3",title:"The working directory followed me into the service account"},{id:"section-4",title:"Getting the database off the NVMe"},{id:"section-5",title:"A lock nobody was holding"},{id:"section-6",title:"restart only stopped it"},{id:"section-7",title:"Keys, banks, and what gets remembered"},{id:"section-8",title:"Where part 1 ends"},{id:"section-9",title:"Final thoughts"}],a=`<p><em>Or: <code>restart</code> doesn’t always mean start</em></p>
<p>Hermes Agent lives in an LXC on my Proxmox host. That container used to run OpenClaw. After <a href="#/blog/taming-openclaw-proxmox-lxc">enough fights with it</a>, I shut OpenClaw down and gave the container to Hermes instead.</p>
<p>I have at least seven Hermes profiles now, and four or five of them are in regular use. Their session databases are over a gigabyte, and the LXC has a small disk that I’ve been trying to keep under control. I wanted to move some of that memory to another machine.</p>
<p>My local coding agents already use MemPalace for memory, and I’m happy with it there. I asked Hermes what it thought about Hindsight versus MemPalace for itself, and we landed on Hindsight for two reasons. Hermes supports it out of the box, so I wouldn’t spend time tinkering to make MemPalace work with Hermes. And it could run on a different machine, so its storage wouldn’t come out of the LXC’s disk.</p>
<p>Hermes helped pick its own memory server. Then it wrote the installer.</p>
<p>This is part 1, which gets Hindsight installed and running. Part 2 connects Hermes to it and uses it to shrink those session databases.</p>
<h2 id="section-1" tabindex="-1">The Hindsight laptop and <code>molty</code></h2>
<p>Hindsight and PostgreSQL live on a second laptop running MX Linux, which is Debian 12 with SysV init. I gave <code>molty</code> an account there, set up the same way as on my dev laptop for <a href="#/blog/shared-project-directory-two-linux-users">shared project work</a>: a regular user, deliberately outside sudoers. Hermes logs in as <code>molty</code> with an SSH key.</p>
<h2 id="section-2" tabindex="-1">A generic installer, then a specific one</h2>
<p>Hermes logged into the Hindsight laptop and wrote an installer and a setup guide for me to run with sudo. For a generic Debian box, it was mostly right.</p>
<p>This isn’t a generic box, though. I had Codex, running on the Hindsight laptop itself, review the scripts and rework them for the machine they’d actually run on. The header comment of the final installer sums up what I wanted left out:</p>
<div class="example"><button type="button" class="copy-code" aria-live="polite">Copy code</button><pre><code class="hljs language-bash"><span class="hljs-comment"># No Docker, systemd, transcript imports, Codex credential reuse, or model calls.</span>
</code></pre>
</div><p>There’s no systemd because this laptop uses SysV init, and Supervisor keeps Hindsight running. No transcripts get imported, because I only want agents saving notes on purpose. Hindsight gets its own ChatGPT sign-in for <code>gpt-6-luna</code> and never touches Codex’s credentials. Setup never calls the model. Embeddings and reranking run locally with ONNX.</p>
<p>The final installer is pinned to this laptop. It checks <code>/etc/machine-id</code> and refuses to run anywhere else. Hindsight runs as its own <code>hindsight</code> account, listens only on <code>127.0.0.1:8888</code>, and reaches PostgreSQL over a Unix socket.</p>
<p>Neither agent could run the privileged parts. Hermes logs in as a non-sudoer, and Codex’s attempts stopped at <code>sudo: a password is required</code>, which is how I wanted it. Codex wrote and tested the fixes, and I ran the installer, the migration, the login, and the startup in my own terminal.</p>
<h2 id="section-3" tabindex="-1">The working directory followed me into the service account</h2>
<p>The installer has a small helper, <code>as_hindsight</code>, that runs commands as the <code>hindsight</code> user with <code>runuser</code>. The first run died with a permission error from uv. It was trying to read a <code>uv.toml</code> in <code>/home/jabez</code>.</p>
<p>I’d launched the installer from my home directory, which is private. <code>runuser</code> switched the user, but it didn’t change the working directory, so uv went looking for its config in a directory the <code>hindsight</code> account can’t read. Passing absolute paths to the requirements files didn’t help, because config discovery happens first. On a box where you run installers from <code>/tmp</code> or a readable home, this never shows up.</p>
<p>That’s the same trap from my <a href="#/blog/shared-project-directory-two-linux-users">shared directory post</a>, where <code>sudo -u molty</code> choked on <code>/home/jabez/source/repos</code>. Four months later, a different tool and a different account taught me the same lesson.</p>
<p>Codex reproduced the original failure with the pinned uv binary before fixing it. The fix moves into the service home first. The function body is a subshell, <code>( ... )</code> instead of <code>{ ... }</code>, so the <code>cd</code> never changes the installer’s own working directory. With most of its environment variables left out, it looks like this:</p>
<div class="example"><button type="button" class="copy-code" aria-live="polite">Copy code</button><pre><code class="hljs language-bash">as_hindsight() (
    <span class="hljs-comment"># runuser preserves cwd; private administrator homes break uv config discovery.</span>
    <span class="hljs-built_in">cd</span> -- <span class="hljs-string">&quot;<span class="hljs-variable">$HOME_DIR</span>&quot;</span> || <span class="hljs-built_in">return</span>
    <span class="hljs-built_in">exec</span> runuser -u hindsight -- <span class="hljs-built_in">env</span> -i HOME=<span class="hljs-string">&quot;<span class="hljs-variable">$HOME_DIR</span>&quot;</span> PATH=/usr/bin:/bin <span class="hljs-string">&quot;<span class="hljs-variable">$@</span>&quot;</span>
)
</code></pre>
</div><p>If the service home is missing, <code>cd</code> fails and the function returns before <code>runuser</code> ever runs. <code>env -i</code> starts the command with an empty environment, so the service account gets only the variables the function lists and nothing from my shell.</p>
<h2 id="section-4" tabindex="-1">Getting the database off the NVMe</h2>
<p>The Hindsight laptop has a 256 GB NVMe and a 2 TB hard disk mounted at <code>/home</code>. The first install put PostgreSQL in its default spot, <code>/var/lib/postgresql/15/main</code>, on the NVMe.</p>
<p>Codex’s first recommendation was to keep the live database on the NVMe for speed and put only the backups on the hard disk. That’s a reasonable default, but it isn’t how I use these disks. The NVMe is for application code, which gets written rarely and read often. The hard disk is for data that gets written often, even if it’s slower. A memory server’s database gets written every time an agent saves something, so it belongs on the hard disk with its backups:</p>
<table>
<thead>
<tr>
<th style="text-align:left">What</th>
<th style="text-align:left">Disk</th>
</tr>
</thead>
<tbody>
<tr>
<td style="text-align:left">Hindsight app, Python runtime, config, caches, logs</td>
<td style="text-align:left">NVMe</td>
</tr>
<tr>
<td style="text-align:left">Live PostgreSQL data, backups, and exports under <code>/home/hindsight-data</code></td>
<td style="text-align:left">2 TB HDD</td>
</tr>
</tbody>
</table>
<p>Looking at that table again, the logs break my own rule. They get written all the time, and they’re still on the NVMe. I missed that in my own setup, so moving them is on the to-do list.</p>
<p>The other trade-off is that backups on the same disk as the database don’t survive that disk dying. An off-machine copy is on the to-do list too.</p>
<p>The installer grew a <code>migrate-storage</code> command for the move. Before touching anything, it compares the UUID of the filesystem mounted at <code>/home</code> with the 2 TB disk’s UUID. If that disk ever failed to mount, <code>/home</code> would be an empty directory on the NVMe, and anything written under <code>/home/hindsight-data</code> would land on the wrong disk without complaint. The script that launches the Hindsight API runs the same check and refuses to start.</p>
<p>The migration refuses unfamiliar paths and any cluster with external WAL or tablespaces, since those need their own plan. It stops Hindsight and PostgreSQL and copies the cluster into a scratch directory with <code>rsync --checksum</code>, which compares file contents instead of trusting modification times. Using a scratch directory means an interrupted copy can resume on the next run. Then it runs the same rsync again as a dry run. If that pass would transfer anything, some source file doesn’t match its copy, and the script stops with PostgreSQL’s configuration untouched. Only after the check passes does it rename the copy into place, point <code>data_directory</code> at the new path, and check that the running database reports that path.</p>
<p>Codex tested it against disposable PostgreSQL 15 clusters with 100 synthetic rows, covering repeat runs, interrupted copies, a missing disk, and conflicting targets. The real migration was one command:</p>
<div class="example"><button type="button" class="copy-code" aria-live="polite">Copy code</button><pre><code class="hljs language-bash"><span class="hljs-built_in">sudo</span> bash /home/jabez/hindsight-setup.sh migrate-storage
</code></pre>
</div><p>It didn’t work the first time, or the second.</p>
<h2 id="section-5" tabindex="-1">A lock nobody was holding</h2>
<p>The first attempt failed right away:</p>
<div class="example"><button type="button" class="copy-code" aria-live="polite">Copy code</button><pre><code class="hljs language-text">ERROR: Another Hindsight management operation is active.
</code></pre>
</div><p>Nothing else was running. No other management command was in the process list, and the lock record in the kernel pointed at a process that had already exited.</p>
<p>As best I can tell, this one came from Hermes’ original version. It took its lock the common way, by opening the lock file on descriptor 9 in the script’s own shell and calling <code>flock</code> on it. The general shape:</p>
<div class="example"><button type="button" class="copy-code" aria-live="polite">Copy code</button><pre><code class="hljs language-bash"><span class="hljs-built_in">exec</span> 9&gt;<span class="hljs-string">&quot;<span class="hljs-variable">$LOCK_FILE</span>&quot;</span>
flock -n 9 || die <span class="hljs-string">&quot;Another Hindsight management operation is active.&quot;</span>
</code></pre>
</div><p>A <code>flock</code> lock belongs to the open file, not to the process that took it. Every child process the script started inherited descriptor 9, including the daemons it launched. When the script exited, those daemons kept running with a copy of the descriptor, and the lock stayed held. That’s also why the kernel’s record named a process that no longer existed. It records who took the lock, not who still has the file open.</p>
<p>The fix hands the lock to a separate <code>flock</code> process with <code>--close</code>. <code>flock</code> can run a command but not a shell function, so it starts a fresh Bash that sources the script and calls <code>run_locked</code>:</p>
<div class="example"><button type="button" class="copy-code" aria-live="polite">Copy code</button><pre><code class="hljs language-bash">flock --nonblock --conflict-exit-code 75 --close <span class="hljs-string">&quot;<span class="hljs-variable">$lock_file</span>&quot;</span> \\
    /bin/bash -c <span class="hljs-string">&#x27;source &quot;$1&quot;; run_locked &quot;$2&quot;&#x27;</span> hindsight-management \\
    <span class="hljs-string">&quot;<span class="hljs-subst">$(readlink -f <span class="hljs-string">&quot;<span class="hljs-variable">\${BASH_SOURCE[0]}</span>&quot;</span>)</span>&quot;</span> <span class="hljs-string">&quot;<span class="hljs-variable">$command</span>&quot;</span>
</code></pre>
</div><p>The <code>flock</code> process holds the lock until the command finishes. <code>--close</code> closes the lock file’s descriptor before the command starts, so the command and any daemons it launches never get a copy. Sourcing the script doesn’t rerun it, because <code>main</code> only runs behind a <code>BASH_SOURCE</code> check at the bottom.</p>
<p>One thing the fix doesn’t do is delete the lock file. That’s the tempting shortcut, and it’s wrong. If one process has the old file locked and another creates a new file at the same path, they’re now locking different files, and both think they’re alone.</p>
<p>For the one-time recovery, Codex had me restart the installation’s own services so they’d drop their inherited copies of the lock, and then retry with the fixed script.</p>
<h2 id="section-6" tabindex="-1"><code>restart</code> only stopped it</h2>
<p>The retry failed with a different error:</p>
<div class="example"><button type="button" class="copy-code" aria-live="polite">Copy code</button><pre><code class="hljs language-text">ERROR: Supervisor must be running before migration.
</code></pre>
</div><p>This one was Codex’s. Its recovery steps included <code>service supervisor restart</code>, on the reasonable assumption that a restart means stop, then start. On this MX laptop, <code>restart</code> stopped Supervisor and left it stopped. The Supervisor log showed it shutting down, and its control socket was gone. Nothing ever started it back up.</p>
<blockquote>
<p>Narrator: <em>The reviewer needed a reviewer.</em></p>
</blockquote>
<p>The recovery instructions now end with an explicit <code>service supervisor start</code>. The installer and the migration also share an <code>ensure_supervisor</code> helper that doesn’t trust the init script at all. It asks <code>supervisorctl pid</code> over the control socket and accepts only a positive number. If Hindsight’s config is the only one in <code>conf.d</code>, the helper starts Supervisor and waits up to ten seconds for it. If Supervisor manages other programs too, the helper refuses, because starting Supervisor would start those programs as well.</p>
<p>The third attempt worked. PostgreSQL’s running command and its configuration both point at <code>/home/hindsight-data/postgresql/15/main</code> on the hard disk. The original NVMe copy is still at <code>/var/lib/postgresql/15/main</code> as a fallback. It stopped getting writes at the cutover, so going back to it would mean reconciling everything written since.</p>
<h2 id="section-7" tabindex="-1">Keys, banks, and what gets remembered</h2>
<p>Hindsight’s API only listens on loopback, so Hermes will reach it through an SSH tunnel as <code>molty</code>. Both machines are on my home network, so the tunnel goes straight over the LAN. My <a href="#/blog/tailscale-openclaw-proxmox-lxc">Tailscale setup</a> is only for reaching specific machines when I’m away from home, and this doesn’t need it.</p>
<p>That means two credentials. The SSH key gets Hermes onto the Hindsight laptop as <code>molty</code>, and a Hindsight bearer key gets it into the API and the MCP endpoint. Without the bearer key, a request to list banks comes back <code>401</code>. Codex wrote a small script to hand that key to <code>molty</code> without it passing through my terminal history. It passed tests with synthetic keys, but I haven’t run it for real yet.</p>
<p>Hindsight organizes memories into banks, and separate bank names can keep agents’ memories apart. This install uses Hindsight’s built-in <code>ApiKeyTenantExtension</code> with a single key, though, and that key can reach every bank.</p>
<p>Hermes’ native Hindsight provider retains conversation turns automatically by default, and I don’t want every conversation going into long-term memory. The prepared configuration skips the native provider and connects through MCP instead. It points at a <code>shared</code> bank and exposes only three tools, <code>retain</code>, <code>recall</code>, and <code>reflect</code>. While Hindsight is a pilot, some profiles also keep their existing memory provider. If I ever switch to the native provider, the guide says to set <code>auto_retain: false</code>.</p>
<p>On the server side, <code>HINDSIGHT_API_STORE_DOCUMENT_TEXT=false</code> stops Hindsight from keeping the source text of what gets retained, and LLM tracing is off. Anything retained still goes to Hindsight and to the model, so none of this makes it safe to dump transcripts or credentials into it.</p>
<h2 id="section-8" tabindex="-1">Where part 1 ends</h2>
<p>The current state:</p>
<ul>
<li>PostgreSQL runs from the hard disk.</li>
<li>Hindsight runs as its own account on loopback under Supervisor, logged into its own ChatGPT session.</li>
<li>An unauthenticated request gets a <code>401</code>.</li>
<li><code>molty</code> can SSH in with its key.</li>
</ul>
<p>Still to do:</p>
<ul>
<li>Hand the API key to <code>molty</code> and fetch it into the Hermes profile’s <code>.env</code>.</li>
<li>Start the tunnel from the Hermes LXC and add the MCP server to Hermes’ config.</li>
<li>Retain a made-up, harmless note, recall it, reflect on it, and look at what Hindsight actually stored.</li>
<li>Move Hindsight’s logs off the NVMe.</li>
<li>Take a real backup and restore it into a throwaway database.</li>
<li>Get backups off this machine, maybe with <a href="#/blog/headless-gdrive-sync-lxc">the rclone pipeline</a> I already use for my home directory.</li>
</ul>
<p>The guide also includes an optional systemd user service to keep the tunnel up. It runs on the Hermes side, in the same LXC where <code>systemctl --user</code> <a href="#/blog/taming-openclaw-proxmox-lxc">gave me trouble with OpenClaw</a>. We’ll see how that goes.</p>
<h2 id="section-9" tabindex="-1">Final thoughts</h2>
<ul>
<li><strong>Switching users doesn’t switch directories.</strong> <code>runuser</code> and <code>sudo -u</code> both keep your working directory. If the new account can’t read it, <code>cd</code> somewhere it can first.</li>
<li><strong>An inherited descriptor can hold a lock after its owner exits.</strong> <code>flock --close</code> keeps daemons from taking the lock with them. Deleting the lock file isn’t a fix.</li>
<li><strong>Read the init script before trusting <code>restart</code>.</strong> On this laptop, Supervisor’s <code>restart</code> only stops it. That goes for the reviewer too.</li>
</ul>
<p>Shrinking those gigabyte session databases is part 2. The profiles go back through their old sessions, save anything durable to Hindsight, and then turn on the auto-prune that Hermes doctor recommends. So far, the only thing Hindsight has said to anyone is <code>401</code>.</p>
`,i={id:e,slug:t,frontmatter:s,readingTime:o,sections:n,content:a};export{a as content,i as default,s as frontmatter,e as id,o as readingTime,n as sections,t as slug};
