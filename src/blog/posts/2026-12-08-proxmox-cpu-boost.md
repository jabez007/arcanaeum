---
title: "Some Like It Hot, Part II: The Unnecessary Pursuit of Gigahertz"
date: 2026-12-08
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
  - hermes-agent
  - troubleshooting
excerpt: |
  Changing the CPU governor on my Proxmox host looked promising
  until a full day of telemetry said otherwise. Turning off CPU boost
  cut the daily mean temperature by 16°C, and I gave Hermes a fourth
  CPU to make up for the slower clock.
featured: false
draft: true
---

# Some Like It Hot, Part II: The Unnecessary Pursuit of Gigahertz

_Or: How I made my server slower and somehow ended up with a better server._

In my [previous adventure](#/blog/grafana-proxmox-cpu-governor), I set up Grafana Cloud and Alloy so I could stop flipping between tmux windows to watch btop. The first thing the new dashboard showed me was my Proxmox host regularly passing 90°C.

That host, `lapprox`, is a repurposed HP laptop with an AMD Ryzen 5 3500U: four cores, eight threads, and a cooling system designed for intermittent laptop workloads rather than the questionable ambitions of someone running a miniature software development organization inside an LXC.

My first fix was to switch the CPU frequency governor from `performance` to `schedutil` and leave CPU boost on. The early graphs looked promising. A full day of data did not.

## The inconvenient thing about collecting evidence

Historical telemetry tells you whether a change worked. Occasionally it makes you admit that it didn't.

After more than 24 hours on `schedutil`, I checked Grafana again on the morning of December 7.

| Measurement             | Temperature |
| ----------------------- | ----------: |
| Rolling 24-hour mean    |      74.7°C |
| Rolling 24-hour maximum |      95.8°C |

Well, that's unfortunate.

The frequency panels I'd added to Grafana showed `schedutil` scaling with demand, as promised. But any demanding workload still sent the processor into boost and the temperature into the 90s. Then the work finished, the cooling caught up, and the cycle started over.

AMD rates the Ryzen 5 3500U for a maximum operating temperature of 105°C, so technically the processor was within spec.

Technically, I can also drive my car around in first gear at 5,000 RPM.

That doesn't mean I should.

The mean had gone up, though the workloads and observation windows differed too much to blame the governor for that. What mattered was that the peaks never left the 90s. The governor change hadn't touched the main source of the heat, which was boost.

## The need for speed

The Ryzen 5 3500U has a base clock of 2.1 GHz and a maximum boost clock of 3.7 GHz. That's a big gap.

On a general-purpose laptop, boost makes sense. When I compile something or open an application, I want the processor to raise its frequency and voltage, finish the work quickly, and drop back to a low-power state.

But `lapprox` isn't a general-purpose laptop anymore. It's a server. Containers run around the clock, and my Hermes Agent team builds software, runs tests, and analyzes repositories whenever I've given them something to do. Those bursts of work arrive all day and night, and every one of them was a chance for the processor to show its enthusiasm.

I'd been reluctant to disable boost on an already modest processor. That reluctance assumed I needed all of that performance. I had never checked.

## Turning it off

Linux exposes boost control through CPUFreq, and on `lapprox` disabling it took one command:

```bash
echo 0 > /sys/devices/system/cpu/cpufreq/boost
```

Then I verified the change and looked at the frequency states:

```bash
cat /sys/devices/system/cpu/cpufreq/boost
cat /sys/devices/system/cpu/cpufreq/policy0/{scaling_min_freq,scaling_max_freq,scaling_available_frequencies}
```

```text
0
1400000
2100000
2100000 1700000 1400000
```

No reboot needed. The `acpi-cpufreq` driver exposes three ACPI performance states: 2.1, 1.7, and 1.4 GHz. Boost clocks were never in that list. On x86, the hardware decides when to boost, and whenever `schedutil` asked for the top state, the processor was free to go past 2.1 GHz. With boost off, 2.1 GHz is a real ceiling.

On paper, I'd cut the maximum clock from the advertised 3.7 GHz to 2.1 GHz, about 43% lower. That sounds worse than it is. Clock speed is one part of application performance, and a workload that spends most of its time waiting on the network, the disk, or another service won't run 43% slower on a slower clock.

## Well, that was immediate

The difference showed up in Grafana within minutes. Before, bursts of CPU activity routinely pushed the temperature to between 80°C and 95°C. Afterward, several logical CPUs could stay busy while the processor sat around 50 to 55°C.

I expected an improvement. I didn't expect that much of one.

A few hours later, the most recent hour looked like this:

| Measurement      | Temperature |
| ---------------- | ----------: |
| One-hour mean    |      56.9°C |
| One-hour median  |      57.4°C |
| One-hour maximum |      66.1°C |

The machine hadn't simply run out of work. The processor was still busy for long stretches. It just wasn't trying to cook itself anymore.

One hour against a full day, with different workloads, isn't a fair comparison, and the governor change had already fooled me once. I held off on declaring victory.

## There must be a middle ground, right?

Being unable to leave a working system alone without at least considering how to complicate it, I wondered whether I could keep some of the boost. What if, instead of 3.7 GHz, I let the processor boost to something like 2.7 GHz?

CPUFreq has a `scaling_max_freq` attribute, but it can't do that here. The `acpi-cpufreq` driver has no state between 2.1 GHz and full boost. Any limit at 2.1 GHz or above still lets the driver request the top state, and the top state is what lets the hardware boost all the way to 3.7 GHz.

[RyzenAdj](https://github.com/FlyGoat/RyzenAdj) offers finer control. It can set an AMD mobile processor's sustained power limit, short-term power limits, and thermal target, so boost could stay on inside a cooler envelope, if my hardware cooperated.

But that raised the same question that ended my hunt for the HP's fan telemetry. What problem am I trying to solve? The temperatures were fine, and my services felt as responsive as before. Adding a tool that writes directly to the processor's power-management firmware would fix a problem I hadn't shown I had.

So I left it alone.

Growth as a person, perhaps.

## Hermes wants another CPU

Disabling boost did have one visible cost. Before, the LXC running my Hermes Agent team would spike into the 90s on CPU usage without staying pegged. Now it hit 100% more often and stayed there longer. That made sense. The work hadn't changed, but each CPU now did it more slowly, so a task that used to finish in a short, high-frequency burst ran longer at 2.1 GHz or less.

I didn't notice Hermes responding any slower. The host's one-minute load average briefly passed eight, its logical CPU count, a couple of times, but most of the time the host still had idle CPUs while Hermes sat pinned at its three. Hermes was the bottleneck, not the host, and I wanted some breathing room before 100% became normal.

Hermes had only three logical CPUs partly because I hadn't wanted to add load to a host that was already running hot. Now I had thermal headroom to spare. Instead of making the existing CPUs faster, I gave Hermes a fourth one. From the Proxmox host:

```bash
pct set <CTID> --cores 4
```

This lets the container use four logical CPUs at once. It doesn't reserve four physical cores, and it doesn't guarantee Hermes 33% more throughput, because the container still shares the processor with everything else on the host. But Hermes runs several agents at the same time, and their coding, testing, research, and review often overlap. More parallel capacity suits that kind of work, and it didn't require turning boost back on.

That does break part one's one-variable-at-a-time rule, so the last day of numbers below reflects both changes.

## Making the configuration permanent

Rather than add a second service, I extended the systemd oneshot service from [part one](#/blog/grafana-proxmox-cpu-governor) to disable boost as well. `/etc/systemd/system/cpu-governor.service` now reads:

```ini
[Unit]
Description=Configure CPU governor and disable boost
ConditionPathExists=/sys/devices/system/cpu/cpufreq/policy0

[Service]
Type=oneshot
ExecStart=/bin/sh -c 'for policy in /sys/devices/system/cpu/cpufreq/policy*; do echo schedutil > "$policy/scaling_governor" || exit 1; done'
ExecStart=/bin/sh -c 'echo 0 > /sys/devices/system/cpu/cpufreq/boost'
RemainAfterExit=yes

[Install]
WantedBy=multi-user.target
```

A oneshot service can have several `ExecStart` lines. systemd runs them in order and stops at the first one that fails, so if the governor loop fails, boost stays on. After updating the file:

```bash
systemctl daemon-reload
systemctl restart cpu-governor.service
systemctl status cpu-governor.service --no-pager
systemctl is-enabled cpu-governor.service
```

Every command succeeded, and the service is still enabled. To turn boost back on temporarily:

```bash
echo 1 > /sys/devices/system/cpu/cpufreq/boost
```

Running `systemctl restart cpu-governor.service` turns it off again. `systemctl start` won't, because `RemainAfterExit=yes` keeps the unit marked active after it runs, so systemd has nothing to start. The next boot should turn boost off too, but I haven't rebooted `lapprox` to prove it.

## The morning after

By the morning of December 8, I had a full 24 hours of readings with boost disabled. Here's the whole experiment:

| Governor      | CPU boost | Mean temperature | Peak temperature |
| ------------- | --------- | ---------------: | ---------------: |
| `performance` | Enabled   |           70.7°C |           93.9°C |
| `schedutil`   | Enabled   |           74.7°C |           95.8°C |
| `schedutil`   | Disabled  |           58.8°C |           73.0°C |

With boost on, both governors peaked in the 90s. Turning off boost took nearly 16°C off the daily mean and nearly 23°C off the peak. The most recent three hours averaged 60.5°C and peaked at 72.3°C, with individual CPUs near saturation, Hermes running in bursts, and the load average spiking now and then.

None of these are controlled benchmarks. The `performance` row covers a much shorter period than the other two, and the last row includes Hermes's fourth CPU. Your hardware will give different numbers. On mine, running my workloads, a 16°C drop in the daily mean is hard to argue with, and in normal use I haven't noticed anything getting slower.

## What about the hardware?

That left one question. Had months of agent workloads pushing the processor into the 90s already done damage? I haven't seen thermal shutdowns, unexplained crashes, or other signs of failing hardware. Heat and repeated heating and cooling do age electronics, but I have no evidence this hardware needs replacing.

Heat is also hard on lithium-ion batteries, and this one is effectively the hypervisor's UPS, so I checked it:

```bash
grep -H . /sys/class/power_supply/BAT0/{status,capacity,cycle_count,energy_full,energy_full_design}
```

```text
/sys/class/power_supply/BAT0/status:Full
/sys/class/power_supply/BAT0/capacity:100
/sys/class/power_supply/BAT0/cycle_count:332
/sys/class/power_supply/BAT0/energy_full:36960000
/sys/class/power_supply/BAT0/energy_full_design:36960000
```

The battery claims its full 36.96 Wh design capacity after 332 charge cycles. For a laptop this age, that's suspiciously optimistic, and the firmware's number says nothing about the battery's physical condition anyway. At the next maintenance window, I'll check it for swelling, clean out the cooling system, and maybe replace the thermal paste. That's routine maintenance now, not an emergency fix.

## Sufficient performance

I'd been protecting boost because more performance seemed better by default. Turning it off cut the maximum clock by 43%, and in the first full day nothing I run got noticeably slower, while the daily mean temperature dropped 16°C.

My final configuration is hardly revolutionary:

| Setting                   | Configuration           |
| ------------------------- | ----------------------- |
| CPU frequency driver      | `acpi-cpufreq`          |
| CPU governor              | `schedutil`             |
| CPU boost                 | Disabled                |
| CPU frequency states      | 1.4, 1.7, and 2.1 GHz   |
| Hermes LXC allocation     | 4 logical CPUs          |
| Configuration persistence | systemd oneshot service |
| Monitoring                | Grafana Cloud and Alloy |

I'm not extracting every last ounce of performance from the Ryzen 5 3500U.

I'm extracting enough.

Enough to run my services and keep Hermes busy without sending an aging laptop into the 90s. If that stops being enough, I can try RyzenAdj, give Hermes more CPUs, make the workloads cheaper, or move to better hardware. This time, Grafana will tell me when.

And with winter settling in here in Wisconsin, I suppose I'll have to find something else to supplement the furnace.

---

## References and further reading

- [Some Like It Hot: Grafana, Proxmox, and the Overzealous CPU Governor](#/blog/grafana-proxmox-cpu-governor)
- [Grafana Cloud](https://grafana.com/products/cloud/)
- [Grafana Alloy](https://github.com/grafana/alloy)
- [Prometheus Node Exporter](https://github.com/prometheus/node_exporter)
- [Linux Kernel Documentation: CPU Performance Scaling](https://docs.kernel.org/admin-guide/pm/cpufreq.html)
- [Proxmox VE Container Toolkit Documentation](https://pve.proxmox.com/pve-docs/pct.1.html)
- [RyzenAdj](https://github.com/FlyGoat/RyzenAdj)
- [Hermes Agent](https://github.com/NousResearch/hermes-agent)
