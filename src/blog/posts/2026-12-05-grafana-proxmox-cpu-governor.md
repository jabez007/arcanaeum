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

_Or: How an attempt to replace a few tmux windows turned into an investigation of laptop firmware, Linux power management, and the thermal ambitions of an aging AMD processor._

There is a certain irony in running a homelab full of automation and then manually SSH-ing into each machine to see how it's doing.

For quite some time, my monitoring strategy has consisted of opening a terminal, connecting to a machine, and running [btop](https://github.com/aristocratos/btop). Repeat for the next machine. Throw everything into tmux and occasionally flip between windows to make sure nothing is actively trying to cook itself.

It works. I genuinely like btop. It's one of those terminal applications that manages to be both aesthetically pleasing and genuinely useful.

But btop has one rather inconvenient limitation: it tells me what's happening on the machine I'm looking at, while I'm looking at it.

What happened an hour ago? How hot did the CPU get while I was away? Is that temperature spike an isolated incident or something that happens every fifteen minutes?

Unless I happen to be watching the right tmux window at the right time, my monitoring infrastructure amounts to a Schrödinger's server. It is simultaneously fine and on fire until observed.

I figured it was time to do something about that.

## The search for a single pane of glass

My requirements were reasonably modest:

- Centralized monitoring for my Proxmox host and development machines.
- Historical resource utilization.
- Hardware telemetry, particularly CPU temperatures.
- Lightweight agents that could run on Linux.
- Free, preferably open-source.
- The ability to self-host the infrastructure eventually.

That last requirement came with a bit of a contradiction. As much as I like self-hosting things, I didn't particularly want to self-host my monitoring infrastructure just yet.

For one thing, monitoring the availability of my Proxmox server using a service running on that same Proxmox server has an obvious architectural flaw.

> Is the server down?
>
> I don't know. The thing responsible for telling me is also down.

There were several interesting options. [Beszel](https://beszel.dev/) looked particularly appealing for lightweight infrastructure monitoring, and [Netdata](https://www.netdata.cloud/) offered something closer to a centralized, real-time version of btop.

Ultimately, I settled on [Grafana Cloud](https://grafana.com/products/cloud/) and [Grafana Alloy](https://github.com/grafana/alloy).

Grafana Cloud's free tier gives me somewhere to send my telemetry without having to maintain another service. Alloy is open-source, and the underlying metrics ecosystem is built around Prometheus. If I eventually decide to bring the monitoring infrastructure back into my homelab, I have a reasonable migration path without throwing away everything I've already configured.

The architecture is pleasantly boring:

```text
Development laptop ── Alloy ──┐
                              │
Proxmox host ──────── Alloy ──┼── HTTPS ── Grafana Cloud
                              │
Future machines ───── Alloy ──┘
```

No additional inbound firewall rules. No dedicated monitoring LXC. No elaborate infrastructure project masquerading as a prerequisite to another infrastructure project.

For once, I was trying to solve the actual problem.

## Getting temperatures out of Alloy

I started with my Dell Inspiron development laptop.

Grafana's Linux Server integration provides a collection of dashboards covering the usual suspects: CPU utilization, memory, storage, networking, and load averages.

That was great, but one of the things I watch most frequently in btop was conspicuously absent.

CPU temperature.

Fortunately, Alloy includes an embedded version of Prometheus Node Exporter through its [`prometheus.exporter.unix`](https://grafana.com/docs/alloy/latest/reference/components/prometheus/prometheus.exporter.unix/) component.

Among the available collectors are `hwmon` and `thermal_zone`, which expose hardware monitoring information provided by the Linux kernel.

A quick visit to Grafana Explore and a PromQL query:

```promql
node_thermal_zone_temp
```

And there it was. Temperature data.

I added a time-series panel to the existing CPU section of the Linux Server dashboard and watched the temperature hover somewhere around 55–60°C.

Simple enough.

Except that a temperature sensor isn't necessarily a CPU temperature sensor.

Running `sensors` locally revealed several different readings:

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

The ACPI thermal zone was a reasonable approximation on this particular machine, but the AMD `k10temp` driver was exposing a more useful reading: `Tctl`, the processor's thermal control temperature.

The problem was that Prometheus stores the temperature readings and their human-readable sensor labels as separate metrics.

So, a little PromQL sorcery was required.

```promql
node_hwmon_temp_celsius
* on(job, instance, chip, sensor) group_left(label)
node_hwmon_sensor_label{label="Tctl"}
```

This joins the temperature metric with its corresponding sensor label and filters the result down to the AMD CPU's `Tctl` sensor.

For the fan, things were considerably simpler:

```promql
node_hwmon_fan_rpm
```

The result?

Zero.

Naturally, I wondered whether that was a broken metric, a broken driver, or a broken fan.

Then a development task started running. CPU temperature climbed into the low 80s, and Grafana suddenly reported 3,000 RPM.

Well, that answered that question.

The laptop was perfectly happy to operate passively under light workloads, and its firmware spun up the fan when it actually needed cooling.

More importantly, I now had a historical record of the relationship between CPU activity, temperature, and fan speed.

This was already becoming more useful than my collection of tmux windows.

## Adding Proxmox: the connection that wasn't

Those who followed my [original Proxmox installation adventure](https://archonsarcanaeum.xyz/#/blog/proxmox-laptop-install) might remember that my hypervisor isn't some glorious rack-mounted enterprise server.

It's an old laptop.

Specifically, an HP Laptop 15-ef0xxx running an AMD Ryzen 5 3500U with four physical cores and eight logical CPUs. Its hostname is `lapprox`, because apparently naming things remains one of the two hard problems in computer science.

I went back through Grafana's setup process, generated another access token, ran the installation script, and tested the connection.

Success!

Except that `lapprox` wasn't anywhere in my dashboard.

The Alloy service was running. Grafana said the connection worked. My development laptop was happily reporting metrics.

My Proxmox host, meanwhile, had apparently achieved a state of observability without being observable.

The first thing I did was determine whether this was a dashboard problem or a collection problem.

```promql
count by (instance, job) (up)
```

Only one instance appeared: my Dell.

On `lapprox`, I inspected the Alloy configuration:

```bash
grep -nE '^(prometheus|discovery|otelcol)\.' \
    /etc/alloy/config.alloy
```

The result was revealing:

```text
1:prometheus.exporter.self "alloy_check" { }
3:discovery.relabel "alloy_check" {
22:prometheus.scrape "alloy_check" {
29:prometheus.relabel "alloy_check" {
39:prometheus.remote_write "metrics_service" {
```

Alloy was configured to monitor itself.

It wasn't configured to monitor the host.

The distinction is important. A successful connection test tells me that the agent can communicate with Grafana Cloud. It doesn't necessarily tell me that I've configured the agent to collect anything useful.

Grafana's [Linux Server integration documentation](https://grafana.com/docs/learning-paths/linux-server-integration/configure-alloy/) does, in fact, describe installing Alloy and configuring the integration as separate steps.

I had the transport. I was missing the collection pipeline.

## Teaching Alloy to monitor the actual machine

Rather than reinstalling Alloy or generating yet another access token, I needed to extend the existing configuration.

The essential shape of the additional metrics pipeline looks like this:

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

This is the stripped-down version of the pipeline I added. My actual configuration also excludes some unnecessary filesystem and network metrics and applies an additional relabeling stage.

The important part is that the existing `prometheus.remote_write.metrics_service` component already handles authentication and transmission. There's no reason to duplicate it.

After appending the configuration:

```bash
alloy validate /etc/alloy/config.alloy
systemctl restart alloy
```

And suddenly, there were two machines in Grafana.

Of course, this introduced another minor problem.

The stock dashboard panels respected the selected instance. My custom temperature and fan panels did not.

I was now monitoring both machines simultaneously, even when the dashboard was supposed to be showing only one.

The fix was to incorporate the existing Grafana dashboard variable into my queries.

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

Now I could switch between machines and have the entire dashboard update accordingly.

CPU utilization, load averages, temperatures, fan speeds.

Well, almost.

## The case of the missing fan

My Dell reported fan speed.

My HP reported:

```text
No data
```

Not zero RPM. No data.

Those are two very different things, and conflating them would be a particularly bad idea when monitoring something responsible for keeping a CPU from overheating.

A quick inspection of `sensors` on `lapprox` revealed the following:

```text
amdgpu-pci-0400
edge:         +77.0°C

k10temp-pci-00c3
Tctl:         +77.8°C

acpitz-acpi-0
temp1:        +40.0°C
```

Two interesting things here.

First, unlike the Dell, there was no fan sensor.

Second, the ACPI thermal zone was reporting 40°C while the CPU itself was approaching 78°C.

Had I continued using `node_thermal_zone_temp` as my CPU temperature metric, I would have been looking at an impressively cool server that existed only in the imagination of its firmware.

Switching to `Tctl` had been the right decision.

I spent some time investigating HP's Linux hardware monitoring support. The existing `hp_wmi` kernel module was already loaded, but another module looked promising: `hp_wmi_sensors`.

```bash
modinfo hp_wmi_sensors
modprobe hp_wmi_sensors
sensors
```

The module loaded successfully.

The sensors didn't change.

It turns out that the driver expects a particular HP WMI interface, primarily found on supported business-class machines.

Checking the available WMI devices:

```bash
ls /sys/bus/wmi/devices/ | grep -i '8F1F6435'
```

Nothing.

My consumer-grade HP apparently didn't receive that particular invitation.

I also checked whether the firmware exposed fan speed through ACPI:

```bash
ls /sys/bus/acpi/devices/*/fan_speed_rpm
```

No such file or directory.

Standard ACPI fan devices?

```bash
ls /sys/bus/acpi/devices/ | grep -Ei 'PNP0C0B|INT3404'
```

Nothing.

The thermal cooling devices exposed by the kernel consisted entirely of processor cooling states. No fans. No selectable ACPI platform profile, either.

There are projects like [NBFC Linux](https://github.com/nbfc-linux/nbfc-linux) that can interact directly with laptop embedded controllers, potentially exposing fan information that the standard Linux interfaces don't.

But I couldn't establish that my particular HP motherboard had a compatible configuration.

At this point, I had to ask myself a rather important question.

Was I trying to monitor my server, or was I about to embark on a firmware reverse-engineering project on the machine responsible for running my homelab?

Those are both interesting projects.

They do not need to be the same project.

For now, the HP's fan speed remains unavailable. I'm leaving its firmware responsible for managing the fan.

## A slightly more concerning discovery

While investigating the missing fan telemetry, I had been accumulating temperature history for `lapprox`.

And that history was somewhat less comforting than I would have liked.

| Measurement | Temperature |
|---|---:|
| Minimum (approximately) | 57°C |
| Median | 67.9°C |
| Mean | 70.7°C |
| Maximum | 93.9°C |

Subsequent readings would push that maximum to 95.3°C.

The Ryzen 5 3500U has a manufacturer-specified maximum operating temperature of 105°C, so these readings were not necessarily indicative of imminent catastrophe.

Still, there is a difference between a temperature that a processor is designed to tolerate and a temperature I would voluntarily choose for a machine running continuously.

The more interesting observation was the relationship between CPU utilization and temperature.

Every burst of CPU activity produced a corresponding temperature spike. When the activity subsided, the temperature came back down, generally settling somewhere around 60°C.

That suggested the cooling system was at least functioning.

It also raised another question: how aggressively was the processor trying to run in the first place?

## The governor with something to prove

Linux has a subsystem called [CPUFreq](https://docs.kernel.org/admin-guide/pm/cpufreq.html), which manages processor frequency scaling.

There are two pieces of particular interest here:

- The scaling **driver**, which provides the interface for changing processor performance states.
- The scaling **governor**, which determines how those performance states are selected.

I checked what `lapprox` was using.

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

My aging laptop, which spends considerable portions of its life waiting for something to happen, was configured to request the highest permitted CPU frequency.

It also had boost enabled, allowing the processor to exceed its nominal base frequency when operating conditions permitted.

The `performance` governor doesn't mean every CPU is constantly executing instructions at maximum speed. Idle states still exist, and hardware constraints still apply.

But it does mean that when the processor needs to operate, Linux is asking for the highest frequency available to that policy.

For a performance-sensitive virtualization server, that might be exactly what you want.

For an old laptop hosting my personal services and Hermes Agent infrastructure, I wasn't convinced that it was worth the additional thermal cost.

I checked the available alternatives:

```bash
cat /sys/devices/system/cpu/cpu0/cpufreq/scaling_available_governors
```

```text
conservative ondemand userspace powersave performance schedutil
```

The one that caught my attention was `schedutil`.

Unlike the traditional polling-based governors, `schedutil` uses utilization information from the Linux CPU scheduler to inform frequency selection.

In other words, let the processor's requested frequency respond to the work it actually has to do.

A revolutionary concept, apparently.

## Changing one thing at a time

I could have disabled CPU boost. I could have capped the maximum frequency. I could have started investigating AMD-specific power management drivers.

But changing all three things at once would have left me with no useful explanation for whatever happened afterward.

Instead, I changed the governor and left everything else alone.

As root on the Proxmox host:

```bash
for policy in /sys/devices/system/cpu/cpufreq/policy*; do
    echo schedutil > "$policy/scaling_governor"
done
```

Then verified the change:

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

All eight policies were updated.

No reboot. No interrupted containers. No additional packages.

Most importantly, CPU boost remained enabled.

I wasn't trying to turn my hypervisor into a particularly expensive Raspberry Pi. I still wanted the performance to be available when something actually needed it.

I just didn't want to request more of it than necessary.

## Making the dashboard part of the experiment

At this point, merely looking at CPU temperatures wasn't sufficient.

If temperatures went down because my workloads were taking twice as long to complete, I wouldn't necessarily consider that a victory.

I wanted to monitor CPU utilization, frequency, and temperature together.

The reported average CPU scaling frequency is easy enough to calculate:

```promql
avg by (instance) (
  node_cpu_scaling_frequency_hertz{
    job="integrations/node_exporter",
    instance=~"$instance"
  }
) / 1e9
```

Similarly, the maximum reported frequency across the CPUs:

```promql
max by (instance) (
  node_cpu_scaling_frequency_hertz{
    job="integrations/node_exporter",
    instance=~"$instance"
  }
) / 1e9
```

Dividing by `1e9` converts the readings from Hz to GHz.

These metrics represent the frequencies reported through the kernel's scaling interface. They aren't necessarily precise measurements of instantaneous silicon clock speeds, particularly when boost is involved, but they're still useful for comparing behavior under different governors.

I also added rolling 24-hour temperature statistics.

The average:

```promql
avg_over_time((
  node_hwmon_temp_celsius{instance=~"$instance"}
  * on(job, instance, chip, sensor) group_left(label)
  node_hwmon_sensor_label{label="Tctl"}
)[24h:1m])
```

And the maximum:

```promql
max_over_time((
  node_hwmon_temp_celsius{instance=~"$instance"}
  * on(job, instance, chip, sensor) group_left(label)
  node_hwmon_sensor_label{label="Tctl"}
)[24h:1m])
```

Now I have a dashboard that tells a much more useful story than a single temperature reading.

I can see how busy the CPU is, what frequencies Linux is requesting, how hot the processor gets, and how those temperatures change as workloads come and go.

On machines that support it, I can also see how the fan responds.

The early results were encouraging.

While the initial graph showed repeated spikes into the 90s, some of the subsequent periods of sustained CPU activity were accompanied by temperatures closer to 75–85°C.

That's promising, but it isn't proof.

The workloads weren't identical. The cooling system could have been catching up. The rolling temperature statistics still contained readings from before the governor change.

As much as I would like to declare victory based on the first graph that agrees with my hypothesis, that's not how this is supposed to work.

The point of collecting the telemetry was to stop guessing.

## Making it survive a reboot

Writing to the CPUFreq interfaces in `/sys` changes the running kernel's configuration. It doesn't automatically persist across reboots.

I could install a dedicated power management utility, but that felt somewhat excessive for something that amounts to writing a single word into a handful of files.

This is an excellent use case for a small systemd oneshot service.

The service configuration lives at:

```text
/etc/systemd/system/cpu-governor.service
```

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

To enable it and apply the configuration immediately:

```bash
systemctl daemon-reload
systemctl enable --now cpu-governor.service
```

The nice thing about a oneshot service is that it doesn't need to sit around consuming resources. It applies the configuration and exits.

Seeing `active (exited)` in systemd is expected.

Before relying on it, I also checked for existing services that might override the governor:

```bash
systemctl list-unit-files | grep -Ei \
    'cpufreq|cpupower|ondemand|tuned|tlp|power-profiles'
```

The only result:

```text
ksmtuned.service    enabled    enabled
```

Despite its suspiciously relevant name, `ksmtuned` has nothing to do with CPU frequency scaling. It manages Kernel Samepage Merging, which is useful for deduplicating identical memory pages across virtual machines.

That can stay exactly where it is.

The governor configuration is deliberately limited to `schedutil`. CPU boost is left alone.

If the experiment doesn't work out, reverting is equally straightforward:

```bash
systemctl disable --now cpu-governor.service

for policy in /sys/devices/system/cpu/cpufreq/policy*; do
    echo performance > "$policy/scaling_governor"
done
```

I don't need to reboot the hypervisor just to demonstrate that I know how to reboot a hypervisor. I'll verify the persistence during its next scheduled maintenance.

## The experiment continues

As of writing this, the monitoring infrastructure has only been collecting data for a relatively short period of time.

My initial readings before settling on `schedutil` included:

| Measurement | Reading |
|---|---:|
| Mean CPU temperature | 70.7°C |
| Median CPU temperature | 67.9°C |
| Peak CPU temperature | 93.9°C |

The maximum subsequently reached 95.3°C.

Later, with `schedutil` active, I was seeing average reported frequencies around 1.3 GHz during lighter workloads, with some encouraging temperature behavior during sustained activity.

But I want at least a full day of normal operation before drawing any meaningful conclusions.

What I'm looking for is fairly simple:

- Lower average temperatures.
- Fewer excursions above 90°C.
- Frequency scaling that responds appropriately to CPU activity.
- No noticeable degradation in the responsiveness of my services.
- No unnecessary sacrifice of boost performance.

If that isn't sufficient, disabling boost or investigating the physical cooling system may be the next experiment.

One variable at a time.

## What I actually learned

I started this adventure because switching between tmux windows was annoying.

I ended it with a centralized observability platform, some new familiarity with PromQL, a better understanding of Linux hardware monitoring, an appreciation for the inconsistencies of laptop firmware, and a more deliberate CPU power management configuration for my Proxmox host.

A few lessons in particular are worth remembering.

**A running monitoring agent doesn't mean you're monitoring anything useful.** Verify the entire collection pipeline, not just whether systemd reports that the service is running.

**Understand what a sensor actually measures.** The difference between the ACPI thermal zone and AMD's `Tctl` sensor on my HP was nearly 38°C.

**Missing data is not zero.** A stopped fan and an unavailable fan sensor are fundamentally different conditions.

**Not every missing metric needs to be recovered.** I don't need to reverse-engineer my laptop's embedded controller just to populate one more dashboard panel.

**Measure before optimizing.** And when optimizing, change one thing at a time.

That last point is probably the most important.

I've been running this Proxmox host for quite a while. The temperatures weren't necessarily a new problem. They were a newly visible problem.

That's the difference between having a machine and having observability into that machine.

I still have btop installed. I'm not getting rid of it anytime soon.

But now, when I wonder what my homelab was doing while I wasn't looking, I can actually find out.

And perhaps `lapprox` can finally stop auditioning for a secondary career as a space heater.

---

## References and further reading

- [ProxMox Laptop Install](https://archonsarcanaeum.xyz/#/blog/proxmox-laptop-install)
- [Laptop Lid Interlude](https://archonsarcanaeum.xyz/#/blog/laptop-lid-interlude)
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
