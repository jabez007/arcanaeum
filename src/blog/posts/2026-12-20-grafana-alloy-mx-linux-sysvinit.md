---
title: "Homelab Monitoring: Running Grafana Alloy on MX Linux Without systemd"
date: 2026-12-20
author: jabez007
tags:
  - grafana
  - alloy
  - prometheus
  - observability
  - homelab
  - linux
  - mx-linux
  - sysvinit
  - troubleshooting
excerpt: |
  Grafana Alloy's installer assumed systemd, and my MX Linux laptop
  runs SysVinit. A small init script and Debian's daemon package got
  Alloy running without switching init systems. Then I found out
  it was only monitoring itself. Again.
featured: false
draft: true
---

# Homelab Monitoring: Running Grafana Alloy on MX Linux Without systemd

_Or: The same lesson, one machine later_

My Grafana experiment started in [Some Like It Hot](#/blog/grafana-proxmox-cpu-governor), when I wanted my Proxmox host's temperature and CPU usage without SSHing in to run `btop`. Now it's where I check on the whole homelab, including what a machine was doing an hour ago when it got busy.

That post's architecture diagram had a line for "Future machines". After my Dell Inspiron development laptop and my Proxmox host, `lapprox`, the next one was my MX Linux laptop, the same one that runs [Hindsight for my Hermes agents](#/blog/hindsight-for-hermes-part-1).

This one had a wrinkle. It doesn't run systemd.

## A perfectly functional Linux distribution

The laptop, `mx`, runs MX Linux 23.6 Libretto with Fluxbox, on Debian 12 Bookworm for amd64.

Three commands told me what I was working with:

```shell
$ cat /etc/mx-version
MX-23.6_fluxbox_x64 Libretto September 15, 2024

$ ps -p 1 -o comm=
init

$ dpkg --print-architecture
amd64
```

MX 23 boots with SysVinit by default, not systemd. Most software never notices. Installers sometimes do, and Grafana Alloy's was one of them.

## Installing Alloy

I ran the install script Grafana Cloud generated. It downloaded and verified the AMD64 Debian package, installed Alloy 1.23.0, fetched the configuration, and wrote a systemd override with Alloy's environment variables.

Then it tried to start Alloy through systemd:

```text
System has not been booted with systemd as init system (PID 1). Can't operate.
Failed to connect to bus: Host is down
```

Ah. There it is.

The error came _after_ the package had finished installing. Alloy was on disk and configured. The installer just couldn't start it, because it asked a service manager this laptop doesn't run.

The install script also reads a `USE_SYSTEMCTL` variable. Setting it to `0` skips the `systemctl` calls, which avoids the error but still leaves nothing to start Alloy.

MX [can boot with systemd instead](https://mxlinux.org/wiki/system/systemd/), but switching init systems to start one monitoring agent seemed out of proportion. I made Alloy work with the init system I already had.

## Giving Alloy a SysVinit service

Alloy doesn't need systemd. The package's unit file only launches and supervises `alloy run`, and Grafana documents [running it as a standalone binary](https://grafana.com/docs/alloy/latest/set-up/run/binary/).

The installer had already put the rest in place:

| Location                                        | Purpose                                 |
| ----------------------------------------------- | --------------------------------------- |
| `/usr/bin/alloy`                                | Alloy executable                        |
| `/etc/alloy/config.alloy`                       | Collector configuration                 |
| `/var/lib/alloy/data`                           | Persistent collector data               |
| `/etc/systemd/system/alloy.service.d/alloy.env` | Grafana-generated environment variables |

That last file mattered most. The configuration reads its Grafana Cloud API key with `sys.env("GCLOUD_RW_API_KEY")`, and systemd normally loads that file when it starts the service. Without systemd, I had to get the variable into Alloy's environment myself. Rather than copy the key into a script, I reused the existing root-only file.

For supervision, I used Debian's aptly named `daemon` package. It runs a process in the background and respawns it if it exits unexpectedly.

Here's `/etc/init.d/alloy`:

```sh
#!/bin/sh

### BEGIN INIT INFO
# Provides:          alloy
# Required-Start:    $network $remote_fs $syslog
# Required-Stop:     $network $remote_fs $syslog
# Default-Start:     2 3 4 5
# Default-Stop:      0 1 6
# Short-Description: Grafana Alloy
### END INIT INFO

DAEMON=/usr/bin/daemon
NAME=alloy
RUNDIR=/run/alloy-sysv
ENVFILE=/etc/systemd/system/alloy.service.d/alloy.env

daemon_ctl() {
    "$DAEMON" \
        --name="$NAME" \
        --user=alloy \
        --pidfiles="$RUNDIR" \
        "$@"
}

do_start() {
    # daemon drops to the alloy user before writing its PID files,
    # so the alloy user must own this directory.
    install -d -o alloy -g alloy -m 0750 "$RUNDIR"

    # Sourcing works because the file holds plain KEY=value lines.
    # systemd's EnvironmentFile format isn't shell syntax. Here the file
    # runs as root shell code, so spaces, quotes, $, or backslashes in a
    # value could load differently or run as commands.
    set -a
    . "$ENVFILE" || return 1
    set +a

    if [ -z "$GCLOUD_RW_API_KEY" ]; then
        echo "Missing Grafana Cloud API key"
        return 1
    fi

    export HOSTNAME="$(hostname)"
    export ALLOY_DEPLOY_MODE=deb
    export HOME=/var/lib/alloy

    # --inherit only matters with --env. daemon passes its
    # environment through to Alloy either way.
    daemon_ctl \
        --inherit \
        --respawn \
        --chdir=/var/lib/alloy \
        --output=daemon.info \
        -- /usr/bin/alloy run \
        --storage.path=/var/lib/alloy/data \
        /etc/alloy/config.alloy
}

do_stop() {
    [ -d "$RUNDIR" ] || return 0
    daemon_ctl --running || return 0
    daemon_ctl --stop || return 1

    # daemon --stop returns before Alloy exits. Wait for it, or the
    # next start can't take the PID lock.
    i=0
    while daemon_ctl --running; do
        [ "$i" -lt 30 ] || return 1
        sleep 1
        i=$((i + 1))
    done
}

case "$1" in
    start)
        do_start
        ;;
    stop)
        do_stop
        ;;
    restart|force-reload)
        do_stop && do_start
        ;;
    status)
        daemon_ctl --running --verbose
        ;;
    *)
        echo "Usage: $0 {start|stop|restart|status}"
        exit 1
        ;;
esac
```

The wait loop in `do_stop` is what makes `restart` safe. Without it, the new `daemon` finds the old PID lock still held, exits, and reports success anyway, which leaves Alloy stopped.

`--output=daemon.info` sends Alloy's output to syslog, which on this laptop means `/var/log/syslog`.

The script doesn't read `/etc/default/alloy`, where the package's own wrapper gets `CONFIG_FILE` and `CUSTOM_ARGS`. Its `alloy run` arguments match the wrapper's defaults, but anything Grafana's docs tell you to set in that file, like `--server.http.listen-addr`, won't take effect here.

With its LSB header, `update-rc.d` adds the boot links, and `service` handles the rest:

```sh
sudo update-rc.d alloy defaults
sudo service alloy start
sudo service alloy status
sudo service alloy restart
```

Alloy runs as the unprivileged `alloy` user, and its HTTP server stays on the default `127.0.0.1:12345`. The [health check](https://grafana.com/docs/alloy/latest/reference/http/) passed:

```shell
$ curl -f http://localhost:12345/-/healthy
All Alloy components are healthy.
```

Success! Or so I thought.

## Healthy, and only watching itself

Despite the healthy components, the laptop didn't appear in my Linux Server dashboards.

Alloy's internal metrics said it had sent 506 samples to Grafana Cloud, with zero failed and zero pending. Grafana Explore also returned a time series for:

```promql
alloy_build_info{instance="mx"}
```

I've been here before. The first thing I said I'd remember from [my first Grafana post](#/blog/grafana-proxmox-cpu-governor) was "A running agent isn't a monitored machine." I wrote it about `lapprox`, which passed its connection test while collecting nothing but Alloy's own metrics. Then I set up the very next machine and did the same thing.

The generated configuration had one scrape component, `alloy_check`, fed by Alloy's self-monitoring exporter, `prometheus.exporter.self`. Some troubleshooting advice I found also suggested checking for a `remotecfg` block, which is how Alloy fetches configuration from Grafana Fleet Management. I haven't set up Fleet Management, so I didn't expect one, and there wasn't:

```shell
$ sudo grep -nE 'prometheus\.exporter\.unix|prometheus\.scrape|remotecfg' \
    /etc/alloy/config.alloy

22:prometheus.scrape "alloy_check" {
```

## Adding the Linux metrics pipeline

I appended the same pipeline I'd added on `lapprox`. It feeds Alloy's embedded Unix exporter into the existing `prometheus.remote_write.metrics_service` component, so it reuses the generated credentials:

```alloy
prometheus.exporter.unix "linux_host" {}

discovery.relabel "linux_host" {
    targets = prometheus.exporter.unix.linux_host.targets

    rule {
        target_label = "instance"
        replacement  = constants.hostname
    }

    rule {
        target_label = "job"
        replacement  = "integrations/node_exporter"
    }
}

prometheus.scrape "linux_host" {
    targets         = discovery.relabel.linux_host.output
    scrape_interval = "60s"
    forward_to      = [prometheus.remote_write.metrics_service.receiver]
}
```

The `instance` and `job` labels follow the Grafana Linux Server integration's conventions, so the laptop can show up in the same dashboards as my other machines.

Unlike the configuration on `lapprox`, this one doesn't drop anything. It sends everything the Unix exporter's default collectors produce. I'll leave it that way and see how far the free tier stretches.

I restarted Alloy and checked that it came back up, which I no longer take for granted on this laptop since [Supervisor's `restart` only stopped it](#/blog/hindsight-for-hermes-part-1). It had. Alloy's internal metrics now showed two scrape components, `alloy_check` and `linux_host`.

## A third machine reporting to Grafana

The familiar temperature query finally returned data:

```promql
node_hwmon_temp_celsius{instance="mx"}
```

I had five hardware-temperature series, reading 42 to 44°C at the end of the first graph. One is the NVMe drive. I haven't identified the rest, and after the HP's thermal zone and CPU sensor read nearly 38°C apart, I'm not calling any of them the CPU until I have. These should help:

```promql
node_hwmon_chip_names{instance="mx"}

node_thermal_zone_temp{instance="mx"}

{__name__=~"node_power_supply_.*",instance="mx"}
```

After a while, `mx` showed up in the Linux Server dashboards too. That makes three machines sending to the same Grafana Cloud stack, each through its own Alloy.

Two things are still unproven. `update-rc.d` registered the service, but I haven't rebooted to watch it start. I also checked what an upgrade would do. The package's post-install script runs `systemctl restart alloy` whenever `systemctl` exists, and on MX it does, even under SysVinit. I expect that to fail and leave the package half-configured unless I set `RESTART_ON_UPGRADE=false` in `/etc/default/alloy`. The installer also ran `dpkg -i` on a downloaded package instead of adding Grafana's APT repository, so upgrades won't arrive through `apt` anyway.

## Two assumptions

The installer assumed systemd. I assumed, for the second time, that a running Alloy was monitoring its host.

Only the first assumption had anything to do with MX. The exporter reads the same `/proc` and `/sys` files here that it does on `lapprox`. SysVinit only changed how Alloy starts.

The second assumption is all mine. If one of those 42°C readings turns out to be the CPU, `mx` runs a lot cooler than `lapprox`. I'm not assuming that yet. At least one of the first post's lessons stuck.

---

## References and further reading

- [Some Like It Hot: Grafana, Proxmox, and the Overzealous CPU Governor](#/blog/grafana-proxmox-cpu-governor)
- [Hindsight for Hermes, Part 1: My Agent Wrote Its Own Memory Installer](#/blog/hindsight-for-hermes-part-1)
- [Grafana Alloy: Install on Linux](https://grafana.com/docs/alloy/latest/set-up/install/linux/)
- [Grafana Alloy: Run as a standalone binary](https://grafana.com/docs/alloy/latest/set-up/run/binary/)
- [Grafana Alloy: HTTP endpoints](https://grafana.com/docs/alloy/latest/reference/http/)
- [Grafana Alloy: Unix metrics exporter](https://grafana.com/docs/alloy/latest/reference/components/prometheus/prometheus.exporter.unix/)
- [Grafana Alloy: Debugging](https://grafana.com/docs/alloy/latest/troubleshoot/debug/)
- [Grafana Cloud: Linux Server integration](https://grafana.com/docs/grafana-cloud/observe-and-act/monitor-infrastructure/integrations/integration-reference/integration-linux-node/)
- [Debian Bookworm: daemon(1)](https://manpages.debian.org/bookworm/daemon/daemon.1.en.html)
- [MX Linux: systemd](https://mxlinux.org/wiki/system/systemd/)
