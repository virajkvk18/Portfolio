// All portfolio copy lives here so the 3D code stays free of content.

export const GITHUB = "https://github.com/virajkvk18";
export const LINKEDIN = "https://www.linkedin.com/in/virajkvk/";

// Fictional, generic "panic" headlines for the red stage. Not real quotes.
export const HEADLINES = [
  "AI WILL REPLACE\n40% OF JOBS",
  "IS CODING\nDEAD?",
  "DESIGNERS\nARE NEXT",
  "THE END OF THE\nJUNIOR DEVELOPER",
  "ROBOTS DON'T TAKE\nSICK DAYS",
  "YOUR DEGREE\nIS OBSOLETE",
  "LEARN TO PROMPT\nOR PERISH",
  "WHO NEEDS\nHUMANS?",
];

// `split` is the honest division of labour for each build: what the human
// decided and what the machine was put to work on.
export const PROJECTS = [
  {
    name: "Code-Built Films",
    tint: "#c7ff4a",
    holo: "film",
    tags: ["three.js", "Generative media", "Direction"],
    tagline: "8 films. 6 days. Zero animation apps opened.",
    metric: ["24,816", "frames rendered from code"],
    text: "Eight films with 3D presenters, lip-sync, motion graphics and music, all produced through conversations with an AI model instead of animation software.",
    split: [
      "I write the script, direct every shot, gesture and beat, and push the edit until it feels right.",
      "The machine turns that direction into code: three.js renders the 3D, the lip-sync is matched sound by sound to the voiceover, and the score is composed in code.",
    ],
    more: "The bottleneck isn't software skills anymore. It's story, taste and direction.",
    links: [["Read the post", LINKEDIN + "recent-activity/all/"]],
  },
  {
    name: "Your Last Habit",
    tint: "#b79bff",
    holo: "play",
    tags: ["Automation", "YouTube", "Animated stories"],
    tagline: "A YouTube channel that makes its own animated films.",
    metric: ["14,000+", "frames in one 10-minute film"],
    text: "Animated stories about the invisible machinery of your mind: a 3D world, cartoon characters, a moving camera, and a sound effect on every beat.",
    split: [
      "My job is choosing the direction and deciding what goes out.",
      "The pipeline studies what's working, checks every idea is new, builds each story on a real psychology study, writes the script, voices the characters, animates it in code, mixes the sound, makes the thumbnail and captions, then uploads: a Short every night, a new film every Saturday.",
    ],
    more: "After every upload it reads the numbers. What worked becomes a rule. What didn't gets fixed in the next video.",
    links: [["Read the post", LINKEDIN + "recent-activity/all/"]],
  },
  {
    name: "Rack Focus",
    tint: "#ffd23f",
    holo: "lens",
    tags: ["Local business", "Web", "Content studio"],
    tagline: "We put your gym in focus.",
    metric: ["4 sets", "zero effort for gym owners"],
    text: "An on-site gym content and reels studio in Jabalpur. We plan, shoot at the gym, edit, and hand over ready-to-post reels.",
    split: [
      "I spotted the gap from inside Jabalpur's gym scene: great equipment, real transformations, dead Instagram pages.",
      "The site is a camera viewfinder: rack-focus blur in the hero, scroll-synced reels that play with sound, and a drag-the-dumbbell before/after slider.",
    ],
    image: "/assets/work/rackfocus.jpg",
    links: [
      ["Visit site", "https://rackfocus.vercel.app"],
      ["Code", GITHUB + "/Rack-Focus"],
    ],
  },
  {
    name: "ManageYourStall",
    tint: "#ff8a5c",
    holo: "stall",
    tags: ["Offline-first", "UPI", "Product thinking"],
    tagline: "The stall app for fests and melas.",
    metric: ["Award", "Food Promotion Strategist · Deepotsav 2026"],
    text: "Before: themes, menu, prices and setup bills. During: tap, show an exact-amount UPI QR, issue a token, send it to the kitchen queue, even offline. After: everyone's money comes back first, then the profit is split to the paisa.",
    split: [
      "I built a tracking app for my own food stall, then didn't touch it once in a four-hour rush. So I asked when a stall actually has time for an app, and redesigned around that.",
      "The lesson: watch real users in the real chaos before you build. Even when the user is you.",
    ],
    links: [
      ["Try it", "https://manageyourstall.vercel.app"],
      ["Code", GITHUB + "/manageyourstall"],
    ],
  },
  {
    name: "DabbaDoc",
    tint: "#7fe0a2",
    holo: "jar",
    tags: ["HealthTech", "AI", "Next.js"],
    tagline: "Preventive food intelligence for Indian kitchens.",
    metric: ["1st", "DesignTank 2026"],
    text: "Turns food labels and receipts into clear nutrition checks, additive alerts, and healthier Indian alternatives.",
    more: "Taken from idea to a complete startup case: product strategy, business model, branding, marketing, and pitch. It won 1st place at DesignTank 2026, an AI startup design challenge.",
    links: [["Live product", "https://lnkd.in/dXAg2W46"]],
  },
  {
    name: "LearnLens",
    tint: "#5f8bff",
    holo: "book",
    tags: ["EdTech", "RAG", "Gemini"],
    tagline: "Context, not rewatching.",
    metric: ["Top 10", "of 380+ teams · TIT Srijan"],
    text: "An AI companion inside LMS video players with contextual Q&A, smart summaries, concept navigation, and spaced-repetition quizzes.",
    more: "Built and pitched in 24 hours as an LMS-native RAG learning companion. It advanced from 380+ teams to the Top 57, the Top 10, and a 3rd Runner-Up finish.",
    links: [],
  },
  {
    name: "CityPramaan",
    tint: "#ff9f5a",
    holo: "city",
    tags: ["AI", "Web3", "TypeScript"],
    tagline: "Public proof for public work.",
    metric: ["Top 20", "BuildVerse 2026"],
    text: "AI + Web3 civic accountability for reporting infrastructure issues, verifying repairs with proof, and keeping a transparent public repair history.",
    more: "A national deep-tech finalist at BuildVerse 2026, placed in the Top 20.",
    image: "/assets/citypramaan-thumbnail.png",
    links: [
      ["Live", "https://city-pramaan.vercel.app"],
      ["Code", GITHUB + "/CityPramaan"],
    ],
  },
  {
    name: "SealPay",
    tint: "#ffd166",
    holo: "lock",
    tags: ["Web3", "Escrow", "AI"],
    tagline: "Fund → proof → release.",
    metric: ["Finalist", "Global Buildathon"],
    text: "AI + blockchain escrow for safer freelancer and vendor payments through fund locking, proof submission, and transparent deal tracking.",
    more: "Advanced to the finals at Global Buildathon.",
    image: "/assets/work/sealpay.jpg",
    links: [
      ["Live", "https://sealpay-fawn.vercel.app"],
      ["Code", GITHUB + "/SealPay"],
    ],
  },
];

export const MORE_PROJECTS = [
  {
    name: "SkillWorth.exe",
    tags: ["LLMs", "ATS", "JavaScript"],
    text: "An AI career architect with ATS scoring, industry mapping across 50+ sectors, and a guided mentor terminal.",
    image: "/assets/skillworth-thumbnail.png",
    links: [["Live", "https://skill-worth-woad.vercel.app"], ["Code", GITHUB + "/SkillWorth"]],
  },
  {
    name: "Bharat Chunav Mitra",
    tags: ["CivicTech", "Gemini", "11 languages"],
    text: "An accessible multilingual election guide with explainers, a voter-registration wizard, civic learning tools, and a Gemini assistant.",
    image: "/assets/work/chunavmitra.jpg",
    links: [["Live", "https://chunav-mitra.vercel.app"], ["Details", "https://lnkd.in/giK2J6A4"]],
  },
  {
    name: "Weburate",
    tags: ["Venture", "Web development", "In progress"],
    text: "A practical web-development studio helping small businesses and professionals build clear, mobile-friendly websites. Currently building with Aanya Jain.",
    links: [["Visit Weburate", "https://weburate.online/"]],
  },
  {
    name: "Manu's Mom's Cake",
    tags: ["Client", "Local SEO", "Responsive"],
    text: "A warm, ordering-focused web presence for a 100% eggless home bakery in Jabalpur, with ordering flows and live estimates.",
    image: "/assets/manumom-thumbnail.png",
    links: [["Visit website", "https://manumomscake.in/"]],
  },
  {
    name: "Viraj Transforms",
    tags: ["Coaching", "Web", "UX"],
    text: "A personal training platform built on 4+ years of competitive powerlifting: instant goal selection, real transformation case studies, and frictionless trial booking.",
    links: [["Visit site", "https://viraj-transforms.vercel.app"], ["Code", GITHUB + "/virajtransforms"]],
  },
  {
    name: "Borrow it in 10",
    tags: ["Pitch", "Gamma", "30-minute sprint"],
    text: "An 11-slide pitch deck built in a 30-minute sprint at Imagine with Gamma, Jabalpur. The idea: rentals delivered in ten minutes and collected when you're done, by riders who would otherwise ride back empty.",
    links: [["Read the post", LINKEDIN + "recent-activity/all/"]],
  },
  {
    name: "EarnIQ",
    tags: ["FinTech", "Gemini", "Base"],
    text: "An AI quiz platform where Gemini evaluates answers and qualifying learners receive policy-controlled USDC rewards on Base.",
    links: [["Live demo", "https://lnkd.in/geJfShT9"]],
  },
  {
    name: "MedTriage",
    tags: ["Healthcare", "Agents", "PyTorch"],
    text: "A clinical reasoning sandbox for patient prioritization, drug-interaction checks, and evidence-backed decisions under time constraints.",
    links: [["Explore project", "https://lnkd.in/gaJ5q82S"]],
  },
  {
    name: "Anomaly AI",
    tags: ["Python", "ML", "Streamlit"],
    text: "Isolation Forest analysis for uploaded datasets and real-time system metrics.",
    links: [["Explore code", GITHUB + "/AI_anomaly_detection_app"]],
  },
  {
    name: "EcoSmart Bin",
    tags: ["Next.js", "TensorFlow.js", "Firebase"],
    text: "Computer vision for e-waste recognition, recycling rewards, and nearby smart-bin discovery.",
    links: [["Explore code", GITHUB + "/smart-waste-website"]],
  },
];

// The design studio ring. Every image is the user's own work.
export const DESIGN = [
  { src: "/assets/work-idk-sticker-pack.png", title: "idk? sticker pack and mascot" },
  { src: "/assets/figma-merch-tshirts.png", title: "idk? streetwear merch" },
  { src: "/assets/thumb-jobs-are-dead.png", title: "Jobs Are Dead, Skills Aren't" },
  { src: "/assets/work-growthsq-event-posters.png", title: "Event posters" },
  { src: "/assets/figma-idk-badge.png", title: "idk? crew ID pass" },
  { src: "/assets/thumb-education-trap.png", title: "Education Trap" },
  { src: "/assets/work-spiderman-poster.png", title: "Spider-Man typographic poster" },
  { src: "/assets/figma-growthsq-standees.png", title: "Build With AI standees" },
  { src: "/assets/thumb-corporate-paglus.png", title: "Types of Corporate Paglus" },
  { src: "/assets/work-growthsq-memeathon.png", title: "Memeathon carousel" },
  { src: "/assets/figma-idk-certificate.png", title: "idk? bootcamp certificate" },
  { src: "/assets/thumb-how-to-be-consistent.png", title: "How To Be Consistent" },
  { src: "/assets/work-growthsq-campaign-suite.png", title: "Social announcement suite" },
  { src: "/assets/preview-chaibhutta-newspaper.png", title: "Event newspaper poster" },
];

// `shape` is the word the particle sculpture forms for that milestone.
export const JOURNEY = [
  {
    shape: "idk?",
    when: "Oct 2026 — now",
    kicker: "Creative Executive",
    title: "idk? (previously Growth Square)",
    text: "Designing visual assets, promotional collateral and brand identity for a builder-first community, including the launch video for its new identity.",
    link: ["idk.social", "https://idk.social"],
  },
  {
    shape: "50+",
    when: "2024 — now",
    kicker: "Freelance graphic designer",
    title: "Thumbnails, overlays and content systems",
    text: "Designed 50+ video thumbnails for live-streaming channels, built stream overlays for 3+ brands, and worked end to end from scriptwriting to the final edit.",
    link: ["Design portfolio", "/virajgraphicdesigner/"],
  },
  {
    shape: "B.Tech",
    when: "2024 — 28",
    kicker: "Education",
    title: "B.Tech in Computer Science Engineering",
    text: "AI & ML specialization at Baderia Global Institute of Engineering and Management, Jabalpur.",
  },
  {
    shape: "W",
    when: "2026 — now",
    kicker: "Founder experience",
    title: "Building Weburate with Aanya Jain",
    text: "Co-building a web studio for small businesses; delivered its first production client platform for Manu's Mom's Cake with ordering flows, live estimates, local SEO, and mobile-first UX.",
    link: ["Weburate", "https://weburate.online/"],
  },
  {
    shape: "1st",
    when: "2026",
    kicker: "Winner · Product",
    title: "DesignTank 1st Place — DabbaDoc",
    text: "Turned a preventive food-health product into a complete startup case across product strategy, business model, branding, marketing, and pitch.",
  },
  {
    shape: "380+",
    when: "2026",
    kicker: "Podium · Build with AI",
    title: "TIT Srijan 3rd Runner-Up — LearnLens",
    text: "Built and pitched an LMS-native RAG learning companion in 24 hours; advanced from 380+ teams to the Top 57, Top 10, and final podium.",
  },
  {
    shape: "Top 20",
    when: "2026",
    kicker: "National finalist",
    title: "BIOTHON, BuildVerse & Global Buildathon",
    text: "Reached the BIOTHON Grand Finale from 1,200+ registered participants, placed in BuildVerse's Top 20 with CityPramaan, and advanced with SealPay at Global Buildathon.",
  },
  {
    shape: "2 PRs",
    when: "2026",
    kicker: "Open source",
    title: "GSSoC contributor with merged production work",
    text: "Shipped two merged pull requests: an end-to-end cancellation pipeline for Heliox-OS and IndexedDB workout persistence for spectrax_1.",
    link: ["GSSoC profile", "https://lnkd.in/gpuzpQ96"],
  },
  {
    shape: "130+",
    when: "Nov 2026",
    kicker: "Imagine with Gamma · Jabalpur",
    title: "An 11-slide deck in a 30-minute sprint",
    text: "One rooftop, one afternoon and 130+ people building live. The prompt is the first draft; the thinking is still yours.",
  },
  {
    shape: "190+",
    when: "Ongoing",
    kicker: "Problem solving",
    title: "190+ algorithmic problems",
    text: "Practicing across LeetCode and Codeforces with work spanning graphs, dynamic programming, greedy methods, and binary search.",
    link: ["LeetCode", "https://leetcode.com/u/Virajkvk/"],
  },
];

// One note per finger of the hybrid hand, plus the palm.
export const ANATOMY = [
  { anchor: "thumb", side: "left", fig: "Fig. a", title: "Graphic & visual design", text: "Figma · Illustrator · Photoshop · After Effects · brand systems" },
  { anchor: "index", side: "left", fig: "Fig. b", title: "Applied AI & ML", text: "RAG pipelines · multi-agent systems · LangChain · PyTorch · FAISS" },
  { anchor: "palm", side: "left", fig: "Fig. f", title: "Taste & direction", text: "Story, product thinking and knowing what to build. The part that stays human." },
  { anchor: "middle", side: "right", fig: "Fig. c", title: "Backend systems", text: "FastAPI · Node.js · PostgreSQL · async workflows · auth · real-time" },
  { anchor: "ring", side: "right", fig: "Fig. d", title: "Product frontends", text: "Next.js · React · TypeScript · three.js · responsive interfaces" },
  { anchor: "pinky", side: "right", fig: "Fig. e", title: "Autonomous workflows", text: "Agents · generative media pipelines · Docker · GitHub Actions" },
];

// The rules on the glass in the red chapter.
export const PRINCIPLES = [
  ["01", "Human first.", "I decide what is worth making. The machine helps me make it."],
  ["02", "Taste is the job.", "AI can give a thousand options. Choosing one is still mine."],
  ["03", "Automate the boring.", "If I do it twice, I build a system for the third time."],
  ["04", "Ship, then polish.", "A working version today beats a perfect plan next month."],
  ["05", "Check the machine.", "Every output gets read, tested and owned by a person."],
  ["06", "Stay curious.", "A new tool every week. Same question: does it help someone?"],
];

// The coins that orbit the hand in the first chapter: [label, sub-label, tint].
export const TOOLS = [
  ["Claude", "thinking partner", "#ff6243"],
  ["Figma", "design", "#5368ff"],
  ["Three.js", "3D on the web", "#111111"],
  ["GSAP", "motion", "#7fae1c"],
  ["Remotion", "films in code", "#5368ff"],
  ["n8n", "automation", "#ff6243"],
  ["Python", "glue", "#7fae1c"],
  ["Premiere", "edit", "#111111"],
];
