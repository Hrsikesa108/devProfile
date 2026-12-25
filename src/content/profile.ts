export const person = {
  name: "Aravind Cherala",
  role: "Full Stack Developer",
  email: "c108aravind@gmail.com",
  phone: "+91 94904 26426",
};

export const badge = {
  title: ["DEVELOPER", "CARD"],
  year: "2026",
  role: "FULL STACK // REACT + NODE",
  photo: "/lovable-uploads/bb3db991-6d5a-4078-9032-0c87ec96c73e.png",
  rows: [
    { label: "NAME", value: "A. CHERALA" },
    { label: "FOCUS", value: "MERN + TYPESCRIPT" },
    { label: "EXP", value: "4+ YEARS" },
    { label: "EMAIL", value: "C108ARAVIND@GMAIL.COM" },
  ],
};

export interface Project {
  title: string;
  /** Three short lines printed on the ticket: what it is, role, main tech. */
  rows: [string, string, string];
  key: string;
  text: string;
  note?: string;
  live: string;
  shot: {
    src: string;
    width: number;
    height: number;
    /** The page's own background, used to fill the laptop display below the shot. */
    background: string;
  };
}

export const projects: Project[] = [
  {
    title: "MIRRASIA",
    rows: ["COMPANY REGISTRATION", "FULL STACK", "REACT + NODE + MONGODB"],
    key: "// mirrasia",
    text: "— sign in and apply for company registration in Hong Kong, with secure authentication and application workflows.",
    live: "https://onestop.mirrasia.com",
    shot: {
      src: "/lovable-uploads/mirrasiaOneStop.png",
      width: 1767,
      height: 798,
      background: "#fbfcfd",
    },
  },
  {
    title: "BLUESTAR ELD",
    rows: ["VEHICLE TRACKING", "FULL STACK", "REACT + NODE + POSTGRESQL"],
    key: "// bluestar eld",
    text: "— a smart fleet platform: company, driver and vehicle management, real-time GPS and FMCSA-compliant logs.",
    live: "https://bluestareld.com/",
    shot: {
      src: "/lovable-uploads/blueStar.png",
      width: 1712,
      height: 850,
      background: "#f9fafb",
    },
  },
  {
    title: "TASTY KITCHEN",
    rows: ["RESTAURANT E-COMMERCE", "FRONTEND", "REACT + REST API"],
    key: "// tasty kitchen",
    text: "— a restaurant e-commerce demo: browse menus, select food and check out the order.",
    note: "demo login: rahul / rahul@2021",
    live: "https://tkpracfrnt.ccbp.tech/",
    shot: {
      src: "/lovable-uploads/tastyKitchen.png",
      width: 1558,
      height: 862,
      background: "#ffffff",
    },
  },
];

export const about = [
  "I'm a dedicated Full Stack Developer specializing in React and Node.js (MERN) with strong TypeScript skills, having over 4 years of experience. I design and build reliable, scalable web apps with clean, maintainable code.",
  "I have hands-on experience creating RESTful APIs, integrating third‑party services, and implementing secure authentication (OAuth, JWT, Social login). I'm comfortable managing deployments and production environments.",
  "I actively participate across the SDLC—coding, debugging, testing, and reviewing architecture—to deliver performant, user‑centric solutions.",
];

export const experience = [
  {
    company: "Tech Valley Pvt Ltd, Noida",
    title: "Full Stack Software Developer (MERN Stack)",
    dates: "Feb 2023 – Present",
    highlights: [
      "Built and optimized MERN applications with TypeScript",
      "Designed REST APIs and implemented OAuth/JWT authentication",
      "Handled deployments and production performance tuning",
    ],
  },
  {
    company: "Enmovil Pvt Ltd, Hyderabad",
    title: "Full Stack Software Developer (MERN Stack)",
    dates: "Jul 2021 – Feb 2023",
    highlights: [
      "Developed features across frontend (React) and backend (Node/Express)",
      "Integrated third‑party APIs and services",
      "Participated across SDLC: coding, debugging, testing, reviews",
    ],
  },
  {
    company: "Progressive Digital Media, Hyderabad",
    title: "Secondary Researcher (Web Data Scraping)",
    dates: "Jul 2014 – Feb 2016",
    highlights: [
      "Conducted web data collection and research to support analysis",
    ],
  },
];

export const skills = [
  {
    title: "Frontend Development",
    items: [
      { name: "React/Next.js", level: 95 },
      { name: "TypeScript", level: 90 },
      { name: "JavaScript (ES6+)", level: 95 },
      { name: "HTML5/CSS3", level: 90 },
      { name: "Tailwind CSS", level: 85 },
    ],
  },
  {
    title: "Backend Development",
    items: [
      { name: "Node.js/Express", level: 90 },
      { name: "Authentication (OAuth/JWT)", level: 85 },
      { name: "PostgreSQL", level: 85 },
      { name: "MongoDB", level: 85 },
      { name: "REST APIs", level: 90 },
    ],
  },
  {
    title: "DevOps & Cloud",
    items: [
      { name: "AWS Services", level: 70 },
      { name: "CI/CD Pipelines", level: 75 },
      { name: "Linux/Unix", level: 80 },
      { name: "Git/GitHub", level: 95 },
    ],
  },
];

export const tools = [
  "React", "Node.js", "Express.js", "MongoDB", "Tailwind CSS", "Vite", "Redux",
  "Jotai", "Docker", "VS Code", "Postman", "Jira", "Webpack", "Redis", "Nginx",
  "Vercel", "MySQL",
];
