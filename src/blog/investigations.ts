import { getFeaturedPosts } from "./utils/blog-loader";

export interface Investigation {
  id: string;
  subject: string;
  glyph: string;
  title: string;
  introduction: string;
  chapters: { number: string; slug: string; label: string }[];
  experiment?: { action: string; result: string; reset: string };
}

export const laptop: Investigation = {
  id: "proxmox",
  subject: "Proxmox",
  glyph: "M5 5H23V18H5ZM5 18L2 23H26L23 18M12 21H16M10 12L14 8L18 12L14 16Z",
  title: "The server that fell asleep",
  introduction: "I turned a $150 laptop into a Proxmox server. Then I closed the lid.",
  chapters: [
    { number: "I", slug: "proxmox-laptop-install", label: "Install Proxmox on a laptop" },
    { number: "II", slug: "proxmox-wifi-saga", label: "Get Wi-Fi working without Ethernet" },
    { number: "III", slug: "laptop-lid-interlude", label: "Keep it awake with the lid closed" },
  ],
};

export const investigations: Investigation[] = [
  laptop,
  {
    id: "syncthing",
    subject: "Syncthing",
    glyph:
      "M3 12A11 11 0 0 1 23 8L24 4M23 8L18 8M25 16A11 11 0 0 1 5 20L4 24M5 20H10M10 14L14 10L18 14L14 18Z",
    title: "The two clocks of home",
    introduction:
      "My laptop kept looking for my home server on hotel Wi-Fi. I taught it to wait until I got home.",
    chapters: [
      {
        number: "I",
        slug: "dispatcher-for-syncthing",
        label: "Start Syncthing on trusted networks",
      },
    ],
    experiment: {
      action: "Simulate a return home",
      result:
        "NetworkManager recognizes the gateway. Syncthing starts and the two machines can exchange files.",
      reset: "Simulate a trip away",
    },
  },
  {
    id: "wifi",
    subject: "Wi-Fi",
    glyph: "M2 9Q14 -1 26 9M6 14Q14 7 22 14M10 19Q14 15 18 19M13 23H15",
    title: "The missing star",
    introduction: "When the server dropped off Wi-Fi, I lost the SSH session I needed to fix it.",
    chapters: [
      { number: "I", slug: "wifi-recovery-script", label: "Reconnect a server with Bash" },
    ],
    experiment: {
      action: "Reconnect the server",
      result:
        "The script finds no IP address and restarts NetworkManager. The server rejoins Wi-Fi.",
      reset: "Disconnect the server",
    },
  },
  {
    id: "ventoy",
    subject: "Ventoy",
    glyph: "M9 10V3H19V10M11 6V7M17 6V7M7 10H21V25H7ZM11 17L14 14L17 17L14 20Z",
    title: "Worlds in a pocket",
    introduction:
      "One USB stick, several Linux distributions, and a way to remember where I left off.",
    chapters: [
      { number: "I", slug: "ventoy-usb-persistence", label: "Build a persistent Ventoy drive" },
    ],
    experiment: {
      action: "Unpack the drive",
      result:
        "Ventoy lists the disk images on the drive. Each supported system can keep changes in its own persistence file.",
      reset: "Pack the drive",
    },
  },
  {
    id: "ssh",
    subject: "SSH",
    glyph: "M3 25H25M6 25V12Q6 6 14 2Q22 6 22 12V25M10 25V14Q10 9 14 7Q18 9 18 14V25M13 17H15",
    title: "A door into the lab",
    introduction: "I wanted a shell on a spare laptop without having to sit in front of it.",
    chapters: [{ number: "I", slug: "ssh-server-setup", label: "Set up an SSH server at home" }],
    experiment: {
      action: "Open the gateway",
      result:
        "The SSH client connects to the laptop. Once the server authenticates the user, a remote shell opens.",
      reset: "Close the gateway",
    },
  },
  {
    id: "reeve",
    subject: "Minecraft",
    glyph:
      "M14 4V8M12 3A2 2 0 1 0 16 3A2 2 0 1 0 12 3M8 8H20Q24 8 24 12V19Q24 23 20 23H8Q4 23 4 19V12Q4 8 8 8M10 14V17M18 14V17M1 14V18M27 14V18",
    title: "Reeve and the oak door",
    introduction: "I asked Reeve, my Minecraft bot, to harvest wheat. He got as far as the door.",
    chapters: [
      { number: "I", slug: "minecraft-bot-vs-wooden-door", label: "Get Reeve through the door" },
      {
        number: "II",
        slug: "llm-companion-who-is-driving",
        label: "Let Reeve pick a chore",
      },
      {
        number: "III",
        slug: "letting-codex-playtest-my-minecraft-bot",
        label: "Playtest Reeve with Codex",
      },
    ],
    experiment: {
      action: "Send Reeve to the wheat field",
      result:
        "The navigator holds the door open until Reeve clears the threshold, then closes it behind him.",
      reset: "Bring Reeve back inside",
    },
  },
];

export function investigationFor(slug: string) {
  return investigations.find((item) => item.chapters.some((chapter) => chapter.slug === slug));
}

// The generated index is newest first. Unillustrated notes still belong in Recent.
export const featuredInvestigation =
  getFeaturedPosts()
    .map((post) => investigationFor(post.slug))
    .find((item) => item !== undefined) ?? investigations[0];
