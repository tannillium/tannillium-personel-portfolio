// Everything a visitor reads about you lives here.
// Photos: drop a file in public/photos/ and set `photo` to its path, e.g.
// photo: "/photos/spiti.jpg". Until then the slot shows an empty frame.

type Pic = { src: string | null; alt: string };

export const site = {
  // The live address. Change this when a custom domain is added on Vercel.
  url: "https://tannillium.vercel.app",
  name: "Tanishq Jain",
  wordmark: "tannillium",
  role: "Software engineer, third year",
  statement: ["Still early.", "Already building."],
  intro:
    "I'm a third-year computer science student in Delhi who builds AI products: knowledge tools.",
  aboutTitle: "A little about me.",
  // Your own photo for the About section; null shows an empty frame.
  portrait: null as string | null, // a path like "/photos/portrait.png" shows a photo under the About title
  about: [
    "I'm a third-year Computer Science student at MAIT, Delhi, with a soft spot for well-organised systems. I reach for keyboard shortcuts before the mouse, and if a task comes up twice, the third time it gets automated.",
    "Most of my work sits where AI meets everyday tools: search across your own notes, a tutor for learning Japanese, small utilities that quietly remove a chore. My rule of thumb: ship something small that works over something big that almost does.",
  ],
  currently: [
    { label: "Solving", text: "A DSA problem every day, and moderating our college-wide algorithms Discord server." },
    { label: "Learning", text: "Japanese, working towards the JLPT N3 with a daily Anki grind and Bunpro grammar reviews." },
    { label: "Listening to", text: "PinkPantheress, Night Tapes and Adele, on repeat." },
    { label: "Playing", text: "Hades II, after loving the first. All-time favourites: Persona 5, Horizon Forbidden West and The Last of Us." },
  ],
  life: {
    title: "Away from the keyboard.",
    intro: "When I'm not at a screen, I'm usually making something, lifting something, or planning the next trip.",
    // Photos are pixelated by design/photos/pixelate.py; a null src shows an
    // empty frame.
    themes: [
      {
        label: "Making",
        title: "3D printing",
        text: "I design small, useful parts and enjoy the slow satisfaction of watching them come together layer by layer.",
        photos: [
          { src: "/photos/printing.png", alt: "A 3D-printed Darkrai figure, held up to the light" },
          { src: "/photos/printing-rayquaza.png", alt: "A 3D-printed Rayquaza in front of the printer" },
          { src: "/photos/printing-dragon.png", alt: "A grey 3D-printed dragon perched on a block" },
        ] as Pic[],
      },
      {
        label: "Training",
        title: "Lifting & swimming",
        text: "Strength training, where progress is measured in kilos and a good playlist does half the work, and swimming, the one hour of the day with no screen in sight.",
        photos: [] as Pic[],
      },
      {
        label: "Exploring",
        title: "Travel",
        text: "The long-term plan is to see as much of the world as I can. Highlights so far: paragliding from the world's second-highest take-off site, and close encounters with a snake, a tiger and a dolphin.",
        photos: [
          { src: "/photos/thailand.png", alt: "Floating in turquoise water under limestone cliffs in Thailand" },
          { src: "/photos/spiti.png", alt: "Standing in a high valley in Spiti, snow-capped peaks behind" },
          { src: "/photos/fort.png", alt: "Under a carved red sandstone gateway in Rajasthan" },
        ] as Pic[],
      },
    ],
  },
  lookingFor:
    "Open to summer 2027 internships in software engineering, AI products and developer tools. Building something unusual with AI? I'd love to hear about it.",
  education: [
    { what: "B.Tech, Computer Science and Technology", where: "MAIT, Delhi", when: "2024 – now", score: "9.21 CGPA" },
    { what: "Class XII", where: "Sardar Patel Vidyalaya, Delhi", when: "2024", score: "93.8%" },
    { what: "Class X", where: "GD Goenka Public School, Delhi", when: "2022", score: "94.8%" },
  ],
  experience: [
    {
      company: "Keyword India Network",
      role: "Software Developer Intern",
      when: "Jul – Sep 2026",
      points: [
        "Built a digital marketing campaign analytics dashboard in TypeScript, with responsive campaign overviews and performance sections.",
        "Added AI-driven interactions through LLM APIs, backed by FastAPI, PostgreSQL and REST APIs.",
      ],
    },
  ],
  projects: [
    {
      name: "Spaced",
      tagline: "AI knowledge platform",
      summary:
        "A Notion-like second brain: nested pages, rich text and meetings, with RAG and hybrid vector search across your own documents. LLMs summarise meetings, pull out action items and draft pages for you.",
      stack: ["Python", "FastAPI", "Next.js", "PostgreSQL", "Qdrant", "OpenAI", "Docker"],
      href: "https://github.com/tannillium/spaced",
    },
    {
      name: "NihonOS",
      tagline: "AI Japanese learning OS",
      summary:
        "A macOS-style desktop in the browser, full of Japanese learning apps. An AI tutor holds conversations, explains grammar, corrects you and runs JLPT practice, with vocabulary revision and progress tracking.",
      stack: ["Next.js", "TypeScript", "Python", "FastAPI", "PostgreSQL", "OpenAI"],
      href: "https://github.com/tannillium/NihonOS",
    },
    {
      name: "SkipSunKiss",
      tagline: "Transit comfort optimiser",
      summary:
        "Tells you which side of the bus or train to sit on to stay out of the sun, working out the sun's direction and height along your route from GPS, time and mode of transport.",
      stack: ["JavaScript", "React", "FastAPI", "Google Maps API", "SunCalc"],
      href: "https://github.com/tannillium/SkipSunKiss",
    },
  ],
  achievements: [
    "500+ algorithm problems solved. 2-star on CodeChef (peak 1652), 1600 max on LeetCode.",
    "Cleared 3 rounds of Smart India Hackathon 2025 with Team SugarCode, building Voicivity, a road-safety reporting platform.",
    "Top 45 of 1,321 teams at VIHAAN 9.0 (DTU). Top 12 of 3,000+ at Azinhack'25 (USAR).",
    "Machine Learning Specialization (Andrew Ng, DeepLearning.AI) and an ML & Data Science bootcamp (Krish Naik).",
    "Founded a college-wide competitive programming community on Discord, with a bot that posts daily DSA challenges.",
  ],
  skills: [
    { label: "Languages", items: "Java, Python, C/C++, TypeScript, JavaScript, SQL" },
    { label: "Building with", items: "FastAPI, Next.js, React, LangChain, FAISS, Qdrant, PostgreSQL, Docker, PyTorch" },
    { label: "Into", items: "RAG, AI agents, LLM APIs, graph neural networks, system design" },
  ],
  email: "jaintanishq0709@gmail.com",
  resume: "/resume.pdf",
  socials: [
    { label: "GitHub", href: "https://github.com/tannillium" },
    { label: "LinkedIn", href: "https://www.linkedin.com/in/tanishq-jain-tannillium/" },
    { label: "LeetCode", href: "https://leetcode.com/u/tannillium/" },
  ],
};
