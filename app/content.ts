// Everything a visitor reads about you lives here.
// Photos: drop a file in public/photos/ and set `photo` to its path, e.g.
// photo: "/photos/spiti.jpg". Until then the slot shows an empty frame.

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
  portrait: null as string | null,
  about: [
    "I'm Tanishq, a third-year CS student at MAIT in Delhi. I like things organised, I live on keyboard shortcuts, and anything I do twice is a thing I'd rather automate the third time. Some of my best evenings are late-night debugging sessions.",
    "Most of what I build sits around AI: search over your own notes, a tutor for the Japanese I'm learning, small tools that take a chore away. I'd rather ship something small that works than something big that almost does.",
  ],
  currently: [
    { label: "Solving", text: "DSA every day. Goal: 500 questions by the end of January." },
    { label: "Learning", text: "Japanese, preparing for the JLPT N4." },
    { label: "Listening to", text: "PinkPantheress, Night Tapes and Adele." },
    { label: "Playing", text: "Hades II, after finishing Hades. Persona 5, Horizon Forbidden West and The Last of Us are all-time favourites." },
  ],
  life: {
    title: "Away from the keyboard.",
    intro: [
      "I'm properly into 3D printing: designing small things, watching them come up layer by layer, and fixing whatever went wrong on the last print. I also do strength training, and there's always music on.",
      "My long-term plan is simple: travel a lot. These are the places so far.",
    ],
    facts: [
      "Paragliding from the world's second-highest take-off site.",
      "Held a snake. Touched a tiger, and a dolphin.",
    ],
    hobby: { label: "On the printer", caption: "3D printing", photo: null as string | null },
    places: [
      { name: "Spiti", note: "Amazing.", photo: null as string | null },
      { name: "Thailand", note: "", photo: null as string | null },
      { name: "Singapore", note: "", photo: null as string | null },
      { name: "Dubai", note: "", photo: null as string | null },
      { name: "Jaisalmer", note: "", photo: null as string | null },
    ],
  },
  lookingFor:
    "I'm looking for a summer 2027 internship in software engineering, AI products or developer tools. And if you're also building weird AI stuff, drop me a message.",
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
