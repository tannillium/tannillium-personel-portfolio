import Sky from "./components/Sky";
import Cursor from "./components/Cursor";
import Controls from "./components/Controls";
import Lights from "./components/Lights";
import BigEye from "./components/BigEye";
import Floaters from "./components/Floaters";
import { site } from "./content";

function Arrow({ dir = "right" }: { dir?: "right" | "down" | "up-right" }) {
  const rotate = dir === "down" ? 90 : dir === "up-right" ? -45 : 0;
  return (
    <svg
      viewBox="0 0 16 16"
      width="14"
      height="14"
      aria-hidden="true"
      style={{ transform: `rotate(${rotate}deg)` }}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M2.5 8h11M9 3.5 13.5 8 9 12.5" />
    </svg>
  );
}

function Mark() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <circle cx="12" cy="12" r="5" fill="currentColor" />
      <ellipse cx="12" cy="12" rx="10.5" ry="3.6" transform="rotate(-18 12 12)" fill="none" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  );
}

export default function Home() {
  const year = new Date().getFullYear();

  return (
    <>
      <Sky />
      <Lights />
      <Cursor />

      <header className="nav">
        <a href="#top" className="wordmark">
          <Mark />
          <span>{site.wordmark}</span>
        </a>
        <nav aria-label="Primary">
          <a href="#about">About</a>
          <a href="#work">Work</a>
          <a href="#contact">Contact</a>
          <a href={site.resume} target="_blank" rel="noreferrer">
            Resume
          </a>
        </nav>
      </header>

      <main id="top">
        <Floaters />
        <section className="hero" aria-labelledby="hero-title">
          <BigEye />
          <h1 id="hero-title" className="display">
            {site.statement[0]}
            <br />
            {site.statement[1]}
          </h1>
          <Controls />

          <div className="hero-right">
            <p className="intro">
              <span className="intro-name">{site.name}.</span> {site.intro}
            </p>
            <div className="actions">
              <a className="btn btn-primary" href={`mailto:${site.email}`}>
                Say hello <Arrow dir="up-right" />
              </a>
              <span className="or">or</span>
              <a className="btn btn-quiet" href="#about">
                Read more <Arrow dir="down" />
              </a>
            </div>
          </div>
        </section>

        <section id="about" className="about" aria-labelledby="about-title">
          <div className="about-side">
            <h2 id="about-title" className="h2">
              {site.aboutTitle}
            </h2>
            <Photo src={site.portrait} alt="Tanishq" label="Your photo" className="portrait" />
          </div>
          <div className="about-body">
            {site.about.map((para) => (
              <p key={para}>{para}</p>
            ))}
            <dl className="facts">
              {site.education.map((ed) => (
                <div key={ed.what} className="fact">
                  <dt>{ed.what}</dt>
                  <dd>
                    {ed.where} · {ed.when} · <strong>{ed.score}</strong>
                  </dd>
                </div>
              ))}
            </dl>
            <a className="link" href={site.resume} target="_blank" rel="noreferrer">
              Download my resume <Arrow />
            </a>
          </div>
        </section>

        <section id="currently" className="currently" aria-labelledby="currently-title">
          <h2 id="currently-title" className="h2">
            Currently.
          </h2>
          <dl className="now">
            {site.currently.map((c) => (
              <div key={c.label} className="now-row">
                <dt>{c.label}</dt>
                <dd>{c.text}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section id="work" className="work" aria-labelledby="work-title">
          <h2 id="work-title" className="h2">
            Things I&rsquo;ve built.
          </h2>
          <ol className="projects">
            {site.projects.map((pr, i) => (
              <li key={pr.name} className="project">
                <span className="project-no">{String(i + 1).padStart(2, "0")}</span>
                <div className="project-main">
                  <h3 className="project-name">
                    <a href={pr.href} target="_blank" rel="noreferrer">
                      {pr.name} <Arrow dir="up-right" />
                    </a>
                  </h3>
                  <p className="project-tag">{pr.tagline}</p>
                  <p className="project-summary">{pr.summary}</p>
                  <ul className="chips" aria-label="Built with">
                    {pr.stack.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section id="experience" className="experience" aria-labelledby="exp-title">
          <h2 id="exp-title" className="h2">
            Where I&rsquo;ve worked.
          </h2>
          <div className="exp-list">
            {site.experience.map((x) => (
              <article key={x.company} className="exp">
                <header className="exp-head">
                  <h3>{x.company}</h3>
                  <span className="exp-when">{x.when}</span>
                </header>
                <p className="exp-role">{x.role}</p>
                <ul>
                  {x.points.map((pt) => (
                    <li key={pt}>{pt}</li>
                  ))}
                </ul>
              </article>
            ))}
            <dl className="skills">
              {site.skills.map((s) => (
                <div key={s.label}>
                  <dt>{s.label}</dt>
                  <dd>{s.items}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section id="wins" className="wins" aria-labelledby="wins-title">
          <h2 id="wins-title" className="h2">
            Along the way.
          </h2>
          <ul className="wins-list">
            {site.achievements.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>
        </section>

        <section id="life" className="life" aria-labelledby="life-title">
          <div className="life-head">
            <h2 id="life-title" className="h2">
              {site.life.title}
            </h2>
            <div className="life-body">
              {site.life.intro.map((para) => (
                <p key={para}>{para}</p>
              ))}
              <ul className="life-facts">
                {site.life.facts.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            </div>
          </div>
          <ul className="places">
            <li className="place place-hobby">
              <Photo src={site.life.hobby.photo} alt={site.life.hobby.caption} label={site.life.hobby.caption} />
              <span className="place-name">{site.life.hobby.label}</span>
            </li>
            {site.life.places.map((pl) => (
              <li key={pl.name} className="place">
                <Photo src={pl.photo} alt={pl.name} label={pl.name} />
                <span className="place-name">{pl.name}</span>
                {pl.note && <span className="place-note">{pl.note}</span>}
              </li>
            ))}
          </ul>
        </section>

        <section id="contact" className="contact" aria-labelledby="contact-title">
          <h2 id="contact-title" className="h2">
            Say hello.
          </h2>
          <p className="looking">{site.lookingFor}</p>
          <a className="email" href={`mailto:${site.email}`}>
            {site.email}
          </a>
          <ul className="socials">
            {site.socials.map((s) => (
              <li key={s.label}>
                <a href={s.href} target="_blank" rel="noreferrer">
                  {s.label} <Arrow dir="up-right" />
                </a>
              </li>
            ))}
          </ul>
        </section>
      </main>

      <footer className="footer">
        <span>
          © {year} {site.name}
        </span>
        <span>Built by hand with Next.js</span>
      </footer>
    </>
  );
}

// A photo in a pixel frame; with no photo yet, an empty frame that says what
// goes there.
function Photo({ src, alt, label, className = "" }: { src: string | null; alt: string; label: string; className?: string }) {
  return (
    <figure className={`photo ${src ? "" : "is-empty"} ${className}`.trim()}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={alt} loading="lazy" />
      ) : (
        <figcaption>
          <span aria-hidden="true">+</span>
          {label}
          <small>photo coming soon</small>
        </figcaption>
      )}
    </figure>
  );
}
