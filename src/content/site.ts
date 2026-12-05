/**
 * ─────────────────────────────────────────────────────────────────────────────
 *  SITE CONTENT — this is the only file you need to edit.
 *  Every string, link, project and label on the site is read from here.
 * ─────────────────────────────────────────────────────────────────────────────
 */

export const site = {
  /** Full name. Used in the About meta row and the footer. */
  name: 'Aadarsh Sharma',
  /** The word in the big display type. Keep it short — it is set at 17vw. */
  shortName: 'Aadarsh',
  /** Wordmark in the fixed header. Swap for `shortName` if you prefer. */
  wordmark: 'CodeofAadarsh',
  /** Job title, set right under the giant type. */
  role: 'Creative Developer',
  /** Where the character is based — bottom-left corner label. */
  basedIn: 'Based in India',
  /** Bottom-right corner label. */
  reach: 'Clients worldwide',
  /** Bottom-left corner label. */
  status: 'Independent',
  email: 'hello@aadarsh.dev',
  meta: {
    title: 'Aadarsh Sharma — Creative Developer',
    description:
      'Websites and stores that sell, 3D people remember, and automation that gives your team its time back. Designed and built by Aadarsh Sharma.',
  },
  links: [
    { label: 'GitHub', href: 'https://github.com/' },
    { label: 'LinkedIn', href: 'https://linkedin.com/' },
    { label: 'X', href: 'https://x.com/' },
    { label: 'Dribbble', href: 'https://dribbble.com/' },
  ],
  /**
   * 3D credits. The hands are CC0; the figure is Mixamo's Xbot.
   */
  credits: [
    {
      label: 'Human Hands with armature (CC0)',
      href: 'http://www.blendswap.com/blends/view/92895',
    },
    {
      label: 'Character: Mixamo Xbot',
      href: 'https://www.mixamo.com/',
    },
  ],
}

export const nav = [
  { label: 'Work', href: '#work' },
  { label: 'About', href: '#about' },
  { label: 'Services', href: '#services' },
  { label: 'Contact', href: '#contact' },
]

/** Act one — the two big display lines over the 3D sky. */
export const hero = {
  lines: ['Websites that sell.', 'AI that never sleeps.'],
  /** Small caption under the display type, bottom right. */
  caption:
    "I'm Aadarsh, a web developer. I design and build your website, your online store, and the AI tools that do the busywork for you, so more people find you, trust you, and buy from you.",
  /** The label with the little arrow pointing at the character. */
  pointer: "That's me, on my third coffee.",
  /** The day / sunset / night switch under the pointer. */
  moods: [
    { id: 'day', label: 'Day' },
    { id: 'sunset', label: 'Sunset' },
    { id: 'night', label: 'Night' },
  ],
}

/** Act two — the paper section with the character standing on it. */
export const statement = {
  label: 'What I do',
  headline: 'Creative Developer.',
  lead:
    'I care about one thing: that your site does its job. Not just looking good, but bringing in sales, answering your customers’ questions, and working perfectly on launch day and every day after.',
  /** Right-hand service list. */
  services: [
    { title: 'Websites', desc: 'that bring you customers' },
    { title: '3D & animated sites', desc: 'people remember' },
    { title: 'Online stores', desc: 'built to sell' },
    { title: 'AI assistants', desc: 'that work while you sleep' },
  ],
}

export type Project = {
  id: string
  title: string
  client: string
  year: string
  role: string
  summary: string
  /** Colour pair used to draw the generative cover art. */
  palette: 'ember' | 'graphite' | 'glass'
  tags: string[]
}

export const projects: Project[] = [
  {
    id: 'atlas',
    title: 'Atlas Storefront',
    client: 'Atlas Goods',
    year: '2025',
    role: 'Design + build',
    summary:
      'A storefront rebuilt around one metric: revenue per session. Checkout in two taps, and a 3D product viewer that replaced the photo carousel.',
    palette: 'ember',
    tags: ['Next.js', 'Shopify', 'Three.js'],
  },
  {
    id: 'relay',
    title: 'Relay Assistant',
    client: 'Relay Support',
    year: '2025',
    role: 'Full stack',
    summary:
      'A support agent that answers 70% of tickets before a human sees them, wired into the helpdesk it already had, with no migration.',
    palette: 'graphite',
    tags: ['React', 'Node', 'LLM'],
  },
  {
    id: 'mono',
    title: 'Mono Studio',
    client: 'Mono Studio',
    year: '2024',
    role: 'Art direction + dev',
    summary:
      'An animated portfolio for a motion studio — scroll-driven scenes that load fast and still feel cinematic on a phone.',
    palette: 'glass',
    tags: ['WebGL', 'GSAP', 'Vite'],
  },
]

export const about = {
  label: 'About',
  meta: [
    { k: 'Based', v: 'India' },
    { k: 'Available', v: 'For select projects' },
    { k: 'Experience', v: '5+ years' },
  ],
  /** Short name set huge under the meta row. */
  display: 'Aadarsh',
  paragraphs: [
    'I build the kind of website people remember — fast, sharp, and full of small moments that make a brand feel alive. Most of my work starts the same way: a real problem, a real deadline, and a site that has to pay for itself.',
    'I work end to end. Strategy and copy, design and motion, then the engineering to make it hold up under real traffic. If it needs a 3D scene, an AI layer, or a store that survives a launch spike, it is all in scope.',
  ],
  /** Skills grid, two columns. */
  skills: [
    { group: 'Build', items: ['React / Next.js', 'TypeScript', 'Node', 'Tailwind'] },
    { group: 'Make', items: ['Three.js / WebGL', 'GSAP', 'Blender', 'Figma'] },
    { group: 'Ship', items: ['Vercel', 'Shopify', 'Postgres', 'Playwright'] },
    { group: 'Smarter', items: ['Claude / GPT APIs', 'RAG pipelines', 'Vector search', 'Automation'] },
  ],
  /** The green / yellow block headings used on the skills grid. */
  skillHighlights: [
    { title: 'Design that ships', desc: 'Figma to production, no handoff gap.' },
    { title: 'Built to last', desc: 'Accessible, fast, and easy to hand over.' },
  ],
}

export const process = {
  label: 'How it works',
  title: 'Four steps, no mystery.',
  note: 'Two to six weeks, start to launch',
  steps: [
    { n: '01', label: 'Call', copy: 'Thirty minutes on what you sell and who buys it.' },
    { n: '02', label: 'Shape', copy: 'Scope, structure and a plan you can see before code.' },
    { n: '03', label: 'Build', copy: 'Design and engineering in the same loop, weekly demos.' },
    { n: '04', label: 'Launch', copy: 'Ship, measure, then keep improving every month.' },
  ],
}

export const contact = {
  label: 'Contact',
  headline: 'Let’s build the thing.',
  text: 'Tell me what you sell and who you want to reach. I reply to every message within a day.',
  cta: 'Start a project',
}
