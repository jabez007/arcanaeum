---
title: "Some Like It Hot: Grafana, Proxmox, and the Overzealous CPU Governor"
date: 2026-12-05
author: jabez007
tags:
  - proxmox
  - grafana
  - alloy
  - prometheus
  - observability
  - homelab
  - linux
  - linux-power-management
  - systemd
  - troubleshooting
excerpt: |
  I wanted to stop juggling SSH sessions just to watch btop.
  Instead, I ended up building a centralized monitoring dashboard,
  investigating HP's elusive fan telemetry, and questioning why
  my repurposed laptop was so determined to reach 95°C.
featured: false
draft: true
---

# Some Like It Hot: Grafana, Proxmox, and the Overzealous CPU Governor

_Or: What btop wasn't telling me_

There is a certain irony in running a homelab full of automation and then SSH-ing into each machine by hand to see how it's doing.

For a while now, my monitoring has been [btop](https://github.com/aristocratos/btop) in a terminal, one machine per tmux window, flipping between them now and then to make sure nothing is cooking itself. I like btop. It's nice to look at and actually useful. But it only tells me what a machine is doing while I'm watching it. It can't tell me how hot the CPU got an hour ago, or whether a temperature spike is a one-off or something that happens every fifteen minutes.

Unless I'm watching the right tmux window at the right time, I have a Schrödinger's server. It is simultaneously fine and on fire until observed. I figured it was time to fix that. I didn't expect the fix to show me my hypervisor spiking into the 90s.

## The search for a single pane of glass

My requirements were modest:

- Centralized monitoring for my Proxmox host and development machines.
- Historical resource utilization.
- Hardware telemetry, particularly CPU temperatures.
- Lightweight agents that could run on Linux.
- Free, preferably open-source.
- The ability to self-host the infrastructure eventually.

That last one is a bit of a contradiction. I like self-hosting things, but I didn't want to self-host my monitoring just yet. For one thing, monitoring a Proxmox server from a service running on that same Proxmox server has an obvious flaw.

> Is the server down?
>
> I don't know. The thing responsible for telling me is also down.

[Beszel](https://beszel.dev/) looked good for lightweight infrastructure monitoring, and [Netdata](https://www.netdata.cloud/) offered something closer to a centralized, real-time btop. I went with [Grafana Cloud](https://grafana.com/products/cloud/) and [Grafana Alloy](https://github.com/grafana/alloy). The free tier gives me somewhere to send telemetry without running another service. Alloy is open source, and the metrics are plain Prometheus, so I can move the backend into my homelab later without redoing the agents.

The architecture is pleasantly boring:

```text
Development laptop ── Alloy ──┐
                              │
Proxmox host ──────── Alloy ──┼── HTTPS ── Grafana Cloud
                              │
Future machines ───── Alloy ──┘
```

No additional inbound firewall rules. No dedicated monitoring LXC. No elaborate infrastructure project masquerading as a prerequisite to another infrastructure project. For once, I was trying to solve the actual problem.

## Getting temperatures out of Alloy

I started with my Dell Inspiron development laptop. Grafana's Linux Server integration comes with dashboards for the usual suspects: CPU utilization, memory, storage, networking, and load averages. The thing I watch most in btop was missing: CPU temperature.

Alloy embeds Prometheus Node Exporter in its [`prometheus.exporter.unix`](https://grafana.com/docs/alloy/latest/reference/components/prometheus/prometheus.exporter.unix/) component, and its `hwmon` and `thermal_zone` collectors expose the hardware monitoring data the Linux kernel provides. A quick trip to Grafana Explore and one PromQL query later, there it was:

```promql
node_thermal_zone_temp
```

I added a time-series panel to the CPU section of the Linux Server dashboard and watched the temperature hover around 55 to 60°C.

Simple enough, except that a temperature sensor isn't necessarily a CPU temperature sensor. Running `sensors` locally showed several readings:

```text
k10temp-pci-00c3
Tctl:         +59.8°C

dell_smm-isa-0000
Processor Fan:    0 RPM
CPU:            +59.0°C
SODIMM:         +37.0°C
Ambient:        +43.0°C

acpitz-acpi-0
temp1:        +59.0°C
```

On this machine the ACPI thermal zone was close enough, but the reading I wanted was `Tctl` from AMD's `k10temp` driver, the processor's own thermal control temperature. Node exporter exposes the temperature readings and their human-readable sensor labels as separate metrics, so I needed a little PromQL sorcery:

```promql
node_hwmon_temp_celsius
* on(job, instance, chip, sensor) group_left(label)
node_hwmon_sensor_label{label="Tctl"}
```

This joins the temperature metric with its sensor label and keeps only the AMD CPU's `Tctl` sensor.

The fan was simpler:

```promql
node_hwmon_fan_rpm
```

The result was zero. That could mean a broken metric, a broken driver, or a broken fan. Then a development task kicked off, the CPU climbed into the low 80s, and Grafana reported 3,000 RPM. Well, that answered that question. The laptop runs passively under light load, and its firmware spins the fan up when it needs cooling.

Now I had CPU activity, temperature, and fan speed on one timeline, which was already more than my tmux windows could give me.

## Adding Proxmox: the connection that wasn't

If you followed my [original Proxmox installation adventure](#/blog/proxmox-laptop-install), you might remember that my hypervisor isn't some glorious rack-mounted enterprise server. It's an old laptop: an HP Laptop 15-ef0xxx with an AMD Ryzen 5 3500U, four cores and eight threads, hostname `lapprox`.

I went back through Grafana's setup, generated another access token, ran the installation script, and the connection test passed. `lapprox` still wasn't anywhere on my dashboard. The Alloy service was running, and my Dell was reporting metrics. My Proxmox host had apparently achieved a state of observability without being observable.

First I checked whether this was a dashboard problem or a collection problem:

```promql
count by (instance, job) (up)
```

Only one instance appeared: my Dell. On `lapprox`, I looked at the Alloy configuration:

```bash
grep -nE '^(prometheus|discovery|otelcol)\.' \
    /etc/alloy/config.alloy
```

```text
1:prometheus.exporter.self "alloy_check" { }
3:discovery.relabel "alloy_check" {
22:prometheus.scrape "alloy_check" {
29:prometheus.relabel "alloy_check" {
39:prometheus.remote_write "metrics_service" {
```

Alloy was configured to monitor itself, not the host. A passing connection test only proves the agent can reach Grafana Cloud. It says nothing about whether the agent collects anything useful. Grafana's [Linux Server integration documentation](https://grafana.com/docs/learning-paths/linux-server-integration/configure-alloy/) does list installing Alloy and configuring the integration as separate steps. I'd done the first and skipped the second.

## Teaching Alloy to monitor the actual machine

I didn't need to reinstall Alloy or generate another token. I needed to extend the existing configuration. The metrics pipeline I added looks like this:

```alloy
prometheus.exporter.unix "integrations_node_exporter" {
}

discovery.relabel "integrations_node_exporter" {
  targets = prometheus.exporter.unix.integrations_node_exporter.targets

  rule {
    target_label = "instance"
    replacement  = constants.hostname
  }

  rule {
    target_label = "job"
    replacement  = "integrations/node_exporter"
  }
}

prometheus.scrape "integrations_node_exporter" {
  targets = discovery.relabel.integrations_node_exporter.output
  forward_to = [
    prometheus.remote_write.metrics_service.receiver,
  ]
  scrape_interval = "60s"
}
```

This is the stripped-down version. My actual configuration also drops some filesystem and network metrics I don't need and adds another relabeling stage. The existing `prometheus.remote_write.metrics_service` component already handles authentication and sending, so there's no reason to duplicate it.

After appending the configuration:

```bash
alloy validate /etc/alloy/config.alloy
systemctl restart alloy
```

there were two machines in Grafana.

That introduced a smaller problem. The stock dashboard panels followed the dashboard's instance selector. My custom temperature and fan panels didn't, so they showed both machines no matter which one I picked. The fix was to use the existing `$instance` variable in my queries:

```promql
node_hwmon_temp_celsius{
  job="integrations/node_exporter",
  instance=~"$instance"
}
* on(job, instance, chip, sensor) group_left(label)
node_hwmon_sensor_label{
  label="Tctl",
  job="integrations/node_exporter",
  instance=~"$instance"
}
```

And for the fan:

```promql
node_hwmon_fan_rpm{
  job="integrations/node_exporter",
  instance=~"$instance"
}
```

Now the whole dashboard followed the instance selector. Well, almost.

## The case of the missing fan

My Dell reported fan speed. My HP reported:

```text
No data
```

Not zero RPM. No data. Those are two very different things, and mixing them up would be a bad idea when the thing in question keeps a CPU from overheating.

`sensors` on `lapprox` showed this:

```text
amdgpu-pci-0400
edge:         +77.0°C

k10temp-pci-00c3
Tctl:         +77.8°C

acpitz-acpi-0
temp1:        +40.0°C
```

There was no fan sensor at all, and the ACPI thermal zone said 40°C while the CPU was approaching 78°C. Had I stuck with `node_thermal_zone_temp`, I would have been looking at an impressively cool server that existed only in the imagination of its firmware. Switching to `Tctl` had been the right call.

The `hp_wmi` kernel module was already loaded, but another one looked promising: `hp_wmi_sensors`.

```bash
modinfo hp_wmi_sensors
modprobe hp_wmi_sensors
sensors
```

The module loaded fine and changed nothing. The driver expects a particular HP WMI interface, mostly found on supported business-class machines, so I checked for it:

```bash
ls /sys/bus/wmi/devices/ | grep -i '8F1F6435'
```

Nothing. My consumer-grade HP apparently didn't receive that particular invitation.

The firmware didn't expose fan speed through ACPI either:

```bash
ls /sys/bus/acpi/devices/*/fan_speed_rpm
# No such file or directory

ls /sys/bus/acpi/devices/ | grep -Ei 'PNP0C0B|INT3404'
# Nothing: no standard ACPI fan devices
```

The kernel's thermal cooling devices were all processor cooling states, and there was no selectable ACPI platform profile.

[NBFC Linux](https://github.com/nbfc-linux/nbfc-linux) can talk to some laptops' embedded controllers directly and expose fan data the standard interfaces don't, but I couldn't establish that my HP's motherboard had a compatible configuration. At that point I had to ask whether I was monitoring my server or starting a firmware reverse-engineering project on the machine that runs my homelab. Both are interesting projects. They don't need to be the same project.

For now, the HP's fan speed stays unavailable, and its firmware stays in charge of the fan.

## The temperature history

While I was chasing the fan, Grafana had been collecting `lapprox`'s temperature history, and it wasn't reassuring:

| Measurement             | Temperature |
| ----------------------- | ----------: |
| Minimum (approximately) |        57°C |
| Median                  |      67.9°C |
| Mean                    |      70.7°C |
| Maximum                 |      93.9°C |

A later reading pushed the peak to 95.3°C.

The Ryzen 5 3500U is rated for a maximum operating temperature of 105°C, so this wasn't an emergency. Still, there's a difference between what a processor can tolerate and what I'd choose for a machine that runs all day.

Every burst of CPU activity produced a matching temperature spike, and when the activity stopped, the temperature settled back around 60°C. The cooling worked. The question was how hard the processor was trying to run in the first place.

## The governor with something to prove

Linux manages processor frequency scaling with a subsystem called [CPUFreq](https://docs.kernel.org/admin-guide/pm/cpufreq.html). Two parts of it matter here:

- The scaling **driver** provides the interface for changing processor performance states.
- The scaling **governor** decides which performance state to use.

Here's what `lapprox` was using:

```bash
cat /sys/devices/system/cpu/cpu0/cpufreq/scaling_driver
```

```text
acpi-cpufreq
```

Then the governor:

```bash
cat /sys/devices/system/cpu/cpu0/cpufreq/scaling_governor
```

```text
performance
```

Ah.

And CPU boost?

```bash
cat /sys/devices/system/cpu/cpufreq/boost
```

```text
1
```

My aging laptop, which spends most of its life waiting for something to happen, was asking for the highest frequency it was allowed, with boost on so the processor could go past its base frequency when conditions allowed. The `performance` governor doesn't pin every core at full speed, since idle states and hardware limits still apply. But whenever a core does work, Linux requests the highest frequency that policy allows.

For a performance-sensitive virtualization server, that might be exactly what you want. For an old laptop running my personal services and Hermes Agent, I doubted it was worth the heat.

The available alternatives:

```bash
cat /sys/devices/system/cpu/cpu0/cpufreq/scaling_available_governors
```

```text
conservative ondemand userspace powersave performance schedutil
```

The one that caught my attention was `schedutil`. Instead of polling like the older governors, `schedutil` picks frequencies from the CPU scheduler's own utilization data. In other words, the requested frequency follows the work the processor actually has. A revolutionary concept, apparently.

## Changing one thing at a time

Along with the governor, I could have disabled boost, capped the maximum frequency, or tried AMD's own power-management drivers. Changing several things at once would have left me unable to explain whatever happened next, so I changed only the governor.

As root on the Proxmox host:

```bash
for policy in /sys/devices/system/cpu/cpufreq/policy*; do
    echo schedutil > "$policy/scaling_governor"
done
```

Then checked the result:

```bash
cat /sys/devices/system/cpu/cpufreq/policy*/scaling_governor
```

```text
schedutil
schedutil
schedutil
schedutil
schedutil
schedutil
schedutil
schedutil
```

All eight policies switched with no reboot, no interrupted containers, and nothing new installed. Boost stayed on. I wasn't trying to turn my hypervisor into a particularly expensive Raspberry Pi. I want the performance available when something needs it, just not requested all the time.

## Making the dashboard part of the experiment

Temperatures alone weren't enough anymore. If they dropped because my workloads were taking twice as long, that's not a win. I wanted CPU utilization, frequency, and temperature side by side.

The average reported scaling frequency is easy to calculate:

```promql
avg by (instance) (
  node_cpu_scaling_frequency_hertz{
    job="integrations/node_exporter",
    instance=~"$instance"
  }
) / 1e9
```

Swap `avg` for `max` to get the fastest reported CPU. Dividing by `1e9` converts hertz to gigahertz. These are the frequencies the kernel's scaling interface reports, not exact clock speeds, especially with boost, but they're fine for comparing governors.

I also added a rolling 24-hour average temperature:

```promql
avg_over_time((
  node_hwmon_temp_celsius{
    job="integrations/node_exporter",
    instance=~"$instance"
  }
  * on(job, instance, chip, sensor) group_left(label)
  node_hwmon_sensor_label{
    label="Tctl",
    job="integrations/node_exporter",
    instance=~"$instance"
  }
)[24h:1m])
```

Swapping `avg_over_time` for `max_over_time` gives the 24-hour peak.

Now the dashboard shows how busy the CPU is, what frequency Linux requests, and how hot the processor gets as work comes and goes. On machines that report it, I can also watch the fan respond.

## Making it survive a reboot

Writing to `/sys` only lasts until the next reboot. A dedicated power-management tool felt like overkill for writing one word into eight files, so I used a small systemd oneshot service at `/etc/systemd/system/cpu-governor.service`:

```ini
[Unit]
Description=Set CPU frequency governor to schedutil
ConditionPathExists=/sys/devices/system/cpu/cpufreq/policy0

[Service]
Type=oneshot
ExecStart=/bin/sh -c 'for policy in /sys/devices/system/cpu/cpufreq/policy*; do echo schedutil > "$policy/scaling_governor" || exit 1; done'
RemainAfterExit=yes

[Install]
WantedBy=multi-user.target
```

`ConditionPathExists` makes systemd skip the unit, without an error, on a machine with no cpufreq policies.

To enable it and apply it immediately:

```bash
systemctl daemon-reload
systemctl enable --now cpu-governor.service
```

A oneshot service applies the setting and exits, so `active (exited)` is the expected status.

Before relying on it, I checked for services that might override the governor:

```bash
systemctl list-unit-files | grep -Ei \
    'cpufreq|cpupower|ondemand|tuned|tlp|power-profiles'
```

The only result:

```text
ksmtuned.service    enabled    enabled
```

Despite its suspiciously relevant name, `ksmtuned` has nothing to do with CPU frequency scaling. It manages Kernel Samepage Merging, which deduplicates identical memory pages across virtual machines. That can stay.

If the experiment doesn't work out, reverting is just as simple:

```bash
systemctl disable --now cpu-governor.service

for policy in /sys/devices/system/cpu/cpufreq/policy*; do
    echo performance > "$policy/scaling_governor"
done
```

I don't need to reboot the hypervisor just to demonstrate that I know how to reboot a hypervisor. I'll verify the persistence during its next scheduled maintenance.

## The experiment continues

The monitoring has only been collecting data for a short time. With `schedutil` active, light workloads averaged a reported frequency of about 1.3 GHz, and some periods of sustained CPU activity peaked around 75 to 85°C instead of the 90s I'd been seeing.

That's promising, but it isn't proof. The workloads weren't identical, the cooling may have been catching up, and the rolling 24-hour statistics still included readings from before the change. As much as I'd like to declare victory on the first graph that agrees with my hypothesis, the point of collecting the telemetry was to stop guessing.

After at least a full day of normal use, I'm looking for:

- Lower average temperatures.
- Fewer excursions above 90°C.
- Frequency scaling that follows CPU activity.
- No noticeable slowdown in my services.
- Boost still available when something needs it.

If that's not enough, disabling boost or looking at the physical cooling comes next. One variable at a time.

**Update, December 8.** The full day of data is in, and the governor alone wasn't enough. With `schedutil` and boost still on, the 24-hour mean was 74.7°C and the peak reached 95.8°C, no better than the `performance` readings above. [Part II](#/blog/proxmox-cpu-boost) covers what happened when I turned boost off.

## What btop couldn't tell me

I started this because flipping between tmux windows was annoying. I ended up with one dashboard for both machines, a fan I still can't see, and a CPU governor that no longer asks for maximum frequency all the time.

A few things I'll remember:

**A running agent isn't a monitored machine.** Alloy passed its connection test on `lapprox` while collecting nothing but its own metrics.

**Know what a sensor measures.** On the HP, the ACPI thermal zone and `Tctl` were nearly 38°C apart.

**Missing data isn't zero.** A stopped fan and a fan you can't read are different problems, and I don't need to reverse-engineer an embedded controller to fill one dashboard panel.

OpenClaw and then Hermes Agent have kept this host busy since the spring. The heat probably isn't new. I just couldn't see it before.

I still have btop installed, and I'm keeping it. But now, when I wonder what my homelab was doing while I wasn't looking, I can find out.

And perhaps `lapprox` can finally stop auditioning for a secondary career as a space heater.

---

## References and further reading

- [ProxMox Laptop Install](#/blog/proxmox-laptop-install)
- [Laptop Lid Interlude](#/blog/laptop-lid-interlude)
- [btop](https://github.com/aristocratos/btop)
- [Grafana Cloud](https://grafana.com/products/cloud/)
- [Grafana Alloy](https://github.com/grafana/alloy)
- [Grafana Alloy Unix Exporter](https://grafana.com/docs/alloy/latest/reference/components/prometheus/prometheus.exporter.unix/)
- [Grafana Linux Server Integration](https://grafana.com/docs/learning-paths/linux-server-integration/configure-alloy/)
- [Prometheus Node Exporter](https://github.com/prometheus/node_exporter)
- [Prometheus Vector Matching](https://prometheus.io/docs/prometheus/latest/querying/operators/#vector-matching)
- [Linux Kernel Documentation: CPU Performance Scaling](https://docs.kernel.org/admin-guide/pm/cpufreq.html)
- [Linux Kernel Documentation: HP WMI Sensors](https://docs.kernel.org/hwmon/hp-wmi-sensors.html)
- [NBFC Linux](https://github.com/nbfc-linux/nbfc-linux)
