export const portfolioData = {
  personal: {
    name: "Ayush Aryan",
    preferredName: "Ayush",
    pronouns: "he/him",
    title: "Indie Builder - Crypto & Web3",
    roleTaglines: [
      "Indie Builder",
      "Crypto & Web3",
      "TypeScript & React",
      "Linux & Tooling"
    ],
    verbList: ["build", "ship", "tinker", "learn", "refine"],
    location: "Uttarakhand, India",
    timeZone: "Asia/Kolkata",
    utcOffset: 5.5, // IST (UTC+5:30)
    email: "contact@ayusharyan.in",
    statusText: "Open to interesting projects & Web3 collaborations",
    qrCode: "/qr-dark.png",
    qrCodeDark: "/qr-dark.png",
    qrCodeLight: "/qr-light.png",
    chanhCard: {
      role1: {
        title: "Working on",
        company: "KeepAlive",
        url: "https://github.com/ayusharyaneth/keepalive"
      },
      location: "Uttarakhand, India",
      email: "contact@ayusharyan.in",
      socials: {
        twitter: "https://x.com/ayusharyaneth",
        github: "https://github.com/ayusharyaneth/",
        telegram: "https://t.me/ayusharyaneth",
        linkedin: "https://www.linkedin.com/in/theayusharyan",
        buymeacoffee: "https://buymeacoffee.com/ayusharyaneth"
      }
    },
    shortBio:
      "B.Pharm student by day, indie builder by night. Experimenting with TypeScript, React, and Linux to turn everyday friction into clean, useful tools.",
    storyBullets: [
      "B.Pharm student exploring software development and practical digital tools.",
      "Building lightweight utilities across TypeScript, React, Android tooling, and Linux.",
      "Active in crypto & Web3, turning everyday friction into clean, useful software."
    ],
    stats: [
      { label: "Location", value: "India", detail: "Uttarakhand (IST)" },
      { label: "Focus", value: "Web3 & Tools", detail: "Android, Linux & Web" },
      { label: "Stack", value: "TS / React", detail: "Node.js, Bash & Linux" },
      { label: "Open Source", value: "GitHub", detail: "@ayusharyaneth" }
    ]
  },

  about: {
    eyebrow: "// about",
    headline: "Building practical tools for Android, Linux, and everyday workflows.",
    intro:
      "I'm a B.Pharm student exploring software development and practical digital tools. Outside of pharmacy coursework, I enjoy experimenting with new technologies and turning everyday problems into useful projects.",
    meta: [
      { label: "Name", value: "Ayush Aryan" },
      { label: "Academic", value: "B.Pharm" },
      { label: "Location", value: "Uttarakhand, India" }
    ],
    story: {
      label: "01 / Story",
      title: "From pharmacy coursework to building practical software.",
      paragraphs: [
        "Studying pharmacy trains you to think systematically—paying attention to how small components interact, testing assumptions carefully, and respecting real-world constraints. That same mindset is what drew me to software.",
        "Outside of my B.Pharm classes, I spend time exploring how everyday tools work under the hood. Instead of chasing abstract theory, I learn by building small utilities for problems I run into myself—whether that's inspecting an Android APK from Telegram or keeping a lightweight Linux VPS responsive without heavy overhead."
      ]
    },
    interests: {
      label: "02 / Beyond Academics",
      title: "Five areas I consistently come back to.",
      items: [
        {
          index: "01",
          area: "Android Application Development",
          detail: "Exploring Android app workflows, APK behavior, and mobile-first utilities built for daily use."
        },
        {
          index: "02",
          area: "Software Development & Automation",
          detail: "Writing TypeScript, Node.js, and shell scripts that remove repetitive manual steps."
        },
        {
          index: "03",
          area: "Linux, VPS & System Administration",
          detail: "Managing lightweight Linux environments, root-free user services, tmux sessions, and uptime scripts."
        },
        {
          index: "04",
          area: "Open-Source Projects",
          detail: "Publishing practical repositories on GitHub and learning transparently by sharing code."
        },
        {
          index: "05",
          area: "Fintech & Personal Finance",
          detail: "Exploring privacy-first money tracking, local encrypted storage, and financial clarity tools."
        }
      ]
    },
    approach: {
      label: "03 / Approach",
      title: "How I learn and build.",
      principles: [
        {
          name: "Solve real friction first",
          text: "Every project starts with a concrete problem I actually want fixed."
        },
        {
          name: "Prefer lightweight tools",
          text: "Simple, understandable systems with minimal dependencies age better than bloated setups."
        },
        {
          name: "Experiment in the open",
          text: "Reading docs, testing on real hardware, and shipping small iterations beats passive tutorials."
        }
      ]
    },
    currentFocus: {
      label: "04 / Current Focus",
      title: "What I'm exploring next.",
      body: "Balancing B.Pharm coursework with hands-on software experiments—refining Linux and Android utilities, iterating on personal finance ideas like Acuranza, and staying curious around Web3 and crypto tooling."
    }
  },

  skills: {
    eyebrow: "// skills",
    headline: "Languages, tooling, and areas of exploration.",
    intro:
      "Organized by what I actively use across my public repositories versus topics I'm currently exploring—without arbitrary percentages or inflated claims.",
    groups: [
      {
        id: "development",
        status: "practical",
        label: "01 / Development & Web",
        navLabel: "Development",
        items: [
          { name: "TypeScript", note: "DroidScan bot & typed workflows" },
          { name: "JavaScript", note: "Interactive web apps & scripting" },
          { name: "React & Vite", note: "Component UI & personal portfolio" },
          { name: "Node.js", note: "Bot backends & streaming APIs" },
          { name: "HTML5 & CSS3", note: "Responsive layouts & design tokens" }
        ]
      },
      {
        id: "infrastructure",
        status: "practical",
        label: "02 / Infrastructure",
        navLabel: "Infrastructure",
        items: [
          { name: "Git & GitHub", note: "Version control & GitHub Actions" },
          { name: "Workflow Automation", note: "Drift-free scheduling & CLI scripts" },
          { name: "AI Automation", note: "LLM integrations & automated workflows" }
        ]
      },
      {
        id: "analytics",
        status: "practical",
        label: "03 / Markets & Analytics",
        navLabel: "Analytics",
        items: [
          { name: "Technical Analysis", note: "Charting & market structure" },
          { name: "Data Analysis", note: "Quantitative data & interpretation" },
          { name: "Financial Research", note: "Market research & financial audits" },
          { name: "P&L Management", note: "Risk & performance tracking" },
          { name: "Research & Documentation", note: "Structured research & project planning" }
        ]
      },
      {
        id: "exploring",
        status: "exploring",
        label: "04 / Currently Exploring",
        navLabel: "Exploring",
        badge: "Exploring",
        items: [
          { name: "Personal Finance Technology", note: "Privacy-first expense & goal tracking" },
          { name: "Crypto & Web3 Tooling", note: "On-chain ecosystems & decentralized apps" },
          { name: "UI/UX Implementation", note: "Typography, motion, and keyboard flows" }
        ]
      }
    ],
    evidence: [
      { name: "DroidScan", detail: "TypeScript · Node.js · VirusTotal v3", url: "https://github.com/ayusharyaneth/DroidScan" },
      { name: "KeepAlive", detail: "Bash · Linux · tmux & systemd", url: "https://github.com/ayusharyaneth/keepalive" },
      { name: "Ayush Portfolio", detail: "React 19 · Vite · Motion & Lenis", url: "https://github.com/ayusharyaneth/Ayush-Aryan" }
    ]
  },

  socials: [
    {
      name: "GitHub",
      username: "@ayusharyaneth",
      url: "https://github.com/ayusharyaneth/",
      stats: { primary: "Open Source", secondary: "DroidScan, KeepAlive & more" },
      bio: "Building practical tools for Android, Linux, and everyday workflows."
    },
    {
      name: "Twitter / X",
      username: "@ayusharyaneth",
      url: "https://x.com/ayusharyaneth",
      stats: { primary: "Crypto & Web3", secondary: "AyushAryan.eth" },
      bio: "Crypto and Web3 builder sharing experiments, tools, and thoughts."
    },
    {
      name: "Telegram",
      username: "@ayusharyaneth",
      url: "https://t.me/ayusharyaneth",
      stats: { primary: "Direct Chat", secondary: "Fastest response" },
      bio: "Direct messaging and quick conversations."
    },
    {
      name: "LinkedIn",
      username: "theayusharyan",
      url: "https://www.linkedin.com/in/theayusharyan",
      stats: { primary: "Connect", secondary: "Indie Builder" },
      bio: "B.Pharm student & indie software builder."
    }
  ],

  projects: [
    {
      id: "droidscan",
      category: "Security & Bots",
      status: "Active",
      eyebrow: "01 / Telegram Security Bot",
      dateLabel: "TypeScript · Bot",
      title: "DroidScan",
      tagline: "Telegram-Based Android APK Security Scanner",
      description:
        "Telegram-based Android APK security scanner powered by VirusTotal API v3, streaming large-file support (>20 MB via self-hosted Bot API), and optional NVIDIA NIM AI summaries.",
      metrics: "VirusTotal v3 · >20 MB Streaming · NVIDIA NIM",
      image: "/projects/droidscan.svg",
      featured: true,
      demoUrl: "https://github.com/ayusharyaneth/DroidScan",
      githubUrl: "https://github.com/ayusharyaneth/DroidScan",
      technologies: ["TypeScript", "Node.js", "grammY", "VirusTotal API v3", "NVIDIA NIM", "Telegram Bot API"],
      caseStudy: {
        problem: "Scanning Android APKs on mobile often hits Telegram's 20 MB bot upload limit and leaves users with raw, hard-to-parse AV engine tables.",
        solution: "Built a TypeScript bot with grammY supporting self-hosted Bot API streaming for >20 MB APKs, VirusTotal API v3 analysis, and optional NVIDIA NIM AI threat summaries.",
        outcome: "Delivers fast, readable APK security verdicts directly inside Telegram without leaving the chat."
      }
    },
    {
      id: "keepalive",
      category: "Linux & CLI",
      status: "Active",
      eyebrow: "02 / Linux Utility",
      dateLabel: "Bash · Linux",
      title: "KeepAlive",
      tagline: "Lightweight, Root-Free VPS Keep-Alive Heartbeat",
      description:
        "Lightweight, root-free VPS keep-alive heartbeat in pure Bash — runs bounded CPU/disk workload bursts (plus optional network & vmstat beats) in a persistent tmux session or systemd user service with drift-free scheduling and IST logging.",
      metrics: "Pure Bash · Root-Free · tmux & systemd",
      image: "/projects/keepalive.svg",
      featured: true,
      demoUrl: "https://github.com/ayusharyaneth/keepalive",
      githubUrl: "https://github.com/ayusharyaneth/keepalive",
      technologies: ["Bash", "Linux", "tmux", "systemd", "vmstat"],
      caseStudy: {
        problem: "Free-tier cloud VPS instances frequently reclaim idle machines, while heavy monitoring agents waste scarce RAM or require root access.",
        solution: "Engineered a zero-dependency pure Bash script running bounded CPU/disk bursts and optional network/vmstat beats with drift-free scheduling and IST logging.",
        outcome: "Runs reliably in user space via tmux or systemd --user with minimal resource overhead."
      }
    },
    {
      id: "ayush-portfolio",
      category: "Web & UI",
      status: "Active",
      eyebrow: "03 / Personal Website",
      dateLabel: "React 19 · Vite 8",
      title: "Ayush Portfolio",
      tagline: "Interactive Personal Portfolio & Identity Hub",
      description:
        "Personal portfolio built with React 19, Vite 8, Motion, and Lenis. Features an interactive identity card with live IST clock, command palette, GitHub contribution heatmap, and Web Audio micro-interactions.",
      metrics: "React 19 · Motion · Lenis Smooth Scroll",
      image: "/projects/portfolio.svg",
      featured: true,
      demoUrl: "https://ayusharyan.in",
      githubUrl: "https://github.com/ayusharyaneth/Ayush",
      technologies: ["React 19", "Vite 8", "Motion", "Lenis", "Lucide React", "Oxlint"],
      caseStudy: {
        problem: "Most developer portfolios feel static and generic, failing to reflect personal craft or real projects in one place.",
        solution: "Built a modular React + Vite site with keyboard-first command palette navigation, smooth Lenis scrolling, tactile Web Audio cues, and a data-driven architecture.",
        outcome: "Deployed as a fast, responsive home on the web at ayusharyan.in showcasing real open-source work."
      }
    }
  ],

  experience: [
    {
      company: "Linear Dynamics",
      role: "Lead Product & Design Engineer",
      period: "2024 — Present",
      location: "San Francisco, CA (Hybrid)",
      summary:
        "Leading the frontend architecture and design systems team. Built real-time collaborative canvas editors, reduced bundle size by 42%, and spearheaded the design language overhaul.",
      achievements: [
        "Shipped the v3 timeline view, driving a 28% increase in daily active user collaboration sessions.",
        "Created an internal design token system adopted across 8 multi-platform apps.",
        "Mentored 6 junior and mid-level engineers in component architecture and CSS performance."
      ],
      skills: ["React 19", "TypeScript", "WebGL", "Design Systems", "WebSockets"]
    },
    {
      company: "Supabase Partner Labs",
      role: "Senior Full-Stack Engineer",
      period: "2022 — 2024",
      location: "Remote, Global",
      summary:
        "Built developer tooling and interactive query visualization explorers. Implemented real-time replication dashboards and high-speed Postgres log inspection consoles.",
      achievements: [
        "Architected an open-source schema migrator with rollback capabilities used by 14,000 developers.",
        "Optimized client-side query execution and caching, cutting latency from 180ms to 24ms.",
        "Authored 12 technical guides with over 150k unique developer reads."
      ],
      skills: ["Next.js", "PostgreSQL", "Go", "Docker", "TailwindCSS"]
    },
    {
      company: "Stripe",
      role: "Software Engineer — Developer Experience",
      period: "2020 — 2022",
      location: "Seattle, WA",
      summary:
        "Engineered developer documentation interactive sandboxes, webhook event debuggers, and SDK generator pipelines for modern web frameworks.",
      achievements: [
        "Rebuilt the interactive API playground with instant payload mock preview and client code generation in 7 languages.",
        "Maintained 99.999% availability for public documentation test endpoints.",
        "Received internal Spot Award for design engineering craft."
      ],
      skills: ["TypeScript", "React", "Ruby", "GraphQL", "AWS"]
    }
  ],

  theCollection: [
    {
      category: "Security Research",
      count: "06 Responsibly Disclosed",
      items: [
        { title: "Google", desc: "Cross-site scripting in internal developer portal", bounty: "Hall of Fame" },
        { title: "Apple", desc: "Webkit Safari origin isolation flaw", bounty: "Recognized" },
        { title: "Meta", desc: "Group permission leak in developer sandbox API", bounty: "Hall of Fame" },
        { title: "Cloudflare", desc: "Worker edge cache bypass vulnerability", bounty: "Disclosed" },
        { title: "Amazon", desc: "Clickjacking mitigation bypass on public documentation", bounty: "Resolved" },
        { title: "HackerRank", desc: "Stored script injection in code sandbox runner", bounty: "Bounty Awarded" }
      ]
    },
    {
      category: "Milestones & Honors",
      count: "05 Recognitions",
      items: [
        { title: "Apple WWDC Scholar", desc: "Selected for innovative iOS CoreAudio spatial prototype", year: "2022" },
        { title: "Forbes 30 Under 30", desc: "Featured in Technology & Enterprise Software category", year: "2024" },
        { title: "Product Hunt Golden Kitty", desc: "Nominee in Developer Tooling & Productivity", year: "2023" },
        { title: "HackMIT Grand Prize", desc: "First place overall for distributed collaborative whiteboard", year: "2021" },
        { title: "IEEE Senior Member", desc: "Recognized for contributions to real-time web protocols", year: "2025" }
      ]
    },
    {
      category: "Writing & Press",
      count: "04 Published Articles",
      items: [
        { title: "The 16ms Frame Budget in Modern Web Apps", desc: "A deep dive into GPU composition, reflows, and micro-animations" },
        { title: "Why Design Engineers Are the Future of Software", desc: "The convergence of typography, shaders, and systems programming" },
        { title: "Building Audio-Reactive Interfaces with Web Audio", desc: "Synthesizing musical feedback without external assets" },
        { title: "Featured on The Pragmatic Engineer", desc: "Case study on building high-density desktop dashboards" }
      ]
    }
  ],

  curriculumVitae: {
    eyebrow: "// curriculum vitae",
    headline: "Financial Research & Analysis | Data Interpretation",
    website: "https://ayusharyan.in",
    websiteLabel: "ayusharyan.in",
    orcid: "0009-0005-0633-4487",
    orcidUrl: "https://orcid.org/0009-0005-0633-4487",
    workPreference: "Part-Time",
    roles: [
      "B.Pharm",
      "Web3",
      "Financial Research & Analysis",
      "Data Interpretation"
    ],
    summaryLead:
      "B.Pharm student with experience in financial research and data analysis, developing skills in pharmaceutical research, quality analysis, and data interpretation.",
    summaryBody: [
      "Combining an analytical approach to problem-solving and continuous learning across pharmacy, market research, and practical software development."
    ],
    summaryPillars: [
      { label: "Domain", value: "Pharmaceutical & Quality Analysis" },
      { label: "Markets", value: "Financial Research & Data Interpretation" }
    ],
    education: [
      {
        qualification: "Bachelor of Pharmacy (B.Pharm)",
        status: "Ongoing",
        location: "JBIT College of Pharmacy, Dehradun, UK",
        focus: "Core training in pharmaceutical sciences, laboratory evaluation, and structured analytical thinking."
      },
      {
        qualification: "Intermediate (Class XII)",
        status: "2021 – 2023",
        location: "Bengali Tola Inter College, Varanasi, UP",
        focus: "Senior secondary education building analytical foundations ahead of undergraduate pharmacy studies."
      },
      {
        qualification: "High School (Class X)",
        status: "2020 – 2021",
        location: "UHS, Siwan, Bihar",
        focus: "Built core academic discipline and foundational problem-solving skills during secondary schooling."
      }
    ],
    experience: [
      {
        highlights: [
          "Shipped lightweight TypeScript, Node.js, and React 19 utilities with minimal dependencies and keyboard-first UX.",
          "Automated Telegram APK scanning via VirusTotal API v3, >20 MB self-hosted Bot API streaming, and optional NVIDIA NIM summaries.",
          "Built root-free pure Bash VPS keep-alive tooling with tmux, systemd --user persistence, drift-free scheduling, and IST logging."
        ]
      }
    ],
    certifications: []
  },

  support: {
    quickSupport: [
      {
        label: "PayPal",
        url: "https://paypal.me/AyushAryanEth",
        subtext: "One-time gift via PayPal"
      },
      {
        label: "Buy Me a Coffee",
        url: "https://buymeacoffee.com/ayusharyaneth",
        subtext: "Fuel my late-night builds"
      }
    ],
    crypto: [
      {
        key: "ETH",
        label: "ETH / EVM",
        networks: ["Arbitrum One", "Base", "Ethereum", "Optimism"],
        addresses: {
          "Arbitrum One": { badge: "Arbitrum", address: "0xbEE165dED55593372C40C0Bfb6580d36B8d7F44d" },
          Base: { badge: "Base", address: "0xbEE165dED55593372C40C0Bfb6580d36B8d7F44d" },
          Ethereum: { badge: "ERC-20", address: "0xbEE165dED55593372C40C0Bfb6580d36B8d7F44d" },
          Optimism: { badge: "Optimism", address: "0xbEE165dED55593372C40C0Bfb6580d36B8d7F44d" }
        }
      },
      {
        key: "SOL",
        label: "SOL",
        badge: "SOL",
        address: "Yctpjzezrtg8PzcDQBHxszSJofnb7x3RuL1CQke6EGu"
      },
      {
        key: "USDC",
        label: "USDC",
        networks: ["Arbitrum One", "Base", "BEP20", "Ethereum", "Optimism", "Polygon", "TRC20"],
        addresses: {
          "Arbitrum One": { badge: "Arbitrum", address: "0xbEE165dED55593372C40C0Bfb6580d36B8d7F44d" },
          Base: { badge: "Base", address: "0xbEE165dED55593372C40C0Bfb6580d36B8d7F44d" },
          BEP20: { badge: "BEP-20", address: "0xbEE165dED55593372C40C0Bfb6580d36B8d7F44d" },
          Ethereum: { badge: "ERC-20", address: "0xbEE165dED55593372C40C0Bfb6580d36B8d7F44d" },
          Optimism: { badge: "Optimism", address: "0xbEE165dED55593372C40C0Bfb6580d36B8d7F44d" },
          Polygon: { badge: "Polygon", address: "0xbEE165dED55593372C40C0Bfb6580d36B8d7F44d" },
          TRC20: { badge: "TRC-20", address: "TKGZQafokVFrWEKEcm6CZoyzFssRfYmYbN" }
        }
      },
      {
        key: "USDT",
        label: "USDT",
        networks: ["Arbitrum One", "Base", "BEP20", "Ethereum", "Optimism", "Polygon", "TRC20"],
        addresses: {
          "Arbitrum One": { badge: "Arbitrum", address: "0xbEE165dED55593372C40C0Bfb6580d36B8d7F44d" },
          Base: { badge: "Base", address: "0xbEE165dED55593372C40C0Bfb6580d36B8d7F44d" },
          BEP20: { badge: "BEP-20", address: "0xbEE165dED55593372C40C0Bfb6580d36B8d7F44d" },
          Ethereum: { badge: "ERC-20", address: "0xbEE165dED55593372C40C0Bfb6580d36B8d7F44d" },
          Optimism: { badge: "Optimism", address: "0xbEE165dED55593372C40C0Bfb6580d36B8d7F44d" },
          Polygon: { badge: "Polygon", address: "0xbEE165dED55593372C40C0Bfb6580d36B8d7F44d" },
          TRC20: { badge: "TRC-20", address: "TKGZQafokVFrWEKEcm6CZoyzFssRfYmYbN" }
        }
      }
    ]
  }
};

