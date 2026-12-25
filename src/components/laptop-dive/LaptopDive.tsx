import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import { flushSync } from "react-dom";
import { person, projects } from "@/content/profile";
import { CASE_PLATE, CUTOUT, PLATE } from "./assets";
import Badge from "./Badge";
import { createEngine, type Engine } from "./engine";
import InfoPanels, { type Panel } from "./InfoPanels";
import "./laptop-dive.css";

/** Width / height of the laptop display in the frame. */
const DISPLAY_RATIO = 894.4 / 604.7;

const SCRIPT = "full-stack dev";

/**
 * In the photo the word is split so the man's head stands between the "V" and
 * the "I" instead of covering a letter. Phones show it whole, above him.
 */
const Wordmark = ({ id, split }: { id: string; split: boolean }) => (
  <svg className="wm pre" viewBox={split ? "0 0 1440 260" : "0 0 1440 240"} preserveAspectRatio="none" aria-hidden="true">
    <defs>
      <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffffff" />
        <stop offset=".5" stopColor="#f1f5f3" stopOpacity=".9" />
        <stop offset="1" stopColor="#d7e6de" stopOpacity={split ? ".28" : ".3"} />
      </linearGradient>
    </defs>
    {split ? (
      <g fill={`url(#${id})`}>
        <text x="14" y="214" textLength="700" lengthAdjust="spacingAndGlyphs">ARAV</text>
        <text x="980" y="214" textLength="446" lengthAdjust="spacingAndGlyphs">IND</text>
      </g>
    ) : (
      <text x="10" y="210" textLength="1420" lengthAdjust="spacingAndGlyphs" fill={`url(#${id})`}>
        ARAVIND
      </text>
    )}
  </svg>
);

const LaptopDive = () => {
  const rootRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<Engine | null>(null);
  const [index, setIndex] = useState(0);
  const [panel, setPanel] = useState<Panel | null>(null);

  useEffect(() => {
    const engine = createEngine(rootRef.current!, {
      caseCount: projects.length,
      showCase: (i) => flushSync(() => setIndex(i)),
    });
    engineRef.current = engine;
    document.documentElement.classList.add("ld-lock");
    return () => {
      engine.destroy();
      document.documentElement.classList.remove("ld-lock");
    };
  }, []);

  useEffect(() => {
    engineRef.current?.setPaused(panel !== null);
  }, [panel]);

  // After a mouse click, drop focus so Space goes back to driving the scene.
  const drive = (action: "toHero" | "toCase" | "next" | "prev") => (e: MouseEvent<HTMLElement>) => {
    if (e.detail > 0) e.currentTarget.blur();
    engineRef.current?.[action]();
  };
  const swing = () => engineRef.current?.swingBadge();

  const project = projects[index];

  return (
    <>
      <div className="ld" ref={rootRef}>
        <h1 className="sr-only">
          {person.name}, {person.role}
        </h1>

        <div className="stage">
          <div className="frame">
            <img className="plate" src={PLATE} alt="" />
            <Wordmark id="wm-frame" split />
            <img className="cut" src={CUTOUT} alt="" />
            <Badge onHover={swing} />
            <div className="script pre" aria-hidden="true">{SCRIPT}</div>
            <video className="trans" muted playsInline preload="auto" aria-hidden="true" />
            <img className="caseplate" src={CASE_PLATE} alt="" />
            <div className="screen">
              {projects.map(({ title, shot }) => (
                <div className="shot" key={title} style={{ background: shot.background }}>
                  <img
                    src={shot.src}
                    width={shot.width}
                    height={shot.height}
                    alt={`${title} screenshot`}
                    style={{ "--zoom": shot.width / shot.height / DISPLAY_RATIO } as CSSProperties}
                  />
                </div>
              ))}
              <div className="flash" />
            </div>
            <div className="screen-hit" onClick={drive("next")} />
          </div>
        </div>

        <div className="ui">
          <div className="m-only m-wm"><Wordmark id="wm-mobile" split={false} /></div>
          <div className="m-only m-badge"><Badge onHover={swing} /></div>
          <div className="m-only m-script"><div className="script pre" aria-hidden="true">{SCRIPT}</div></div>

          <nav>
            <button className="tag t1 pre" type="button" onClick={drive("toHero")}>home</button>
            <button className="tag t2 pre" type="button" onClick={drive("toCase")}>projects</button>
            <button className="tag t3 pre" type="button" onClick={() => setPanel("about")}>about me</button>
            <button className="tag t4 pre" type="button" onClick={() => setPanel("contact")}>discuss a project</button>
          </nav>

          <button className="logo" type="button" onClick={drive("toHero")}>ARAVIND</button>
          <div className="hint pre" aria-hidden="true"><i />scroll into the work</div>

          <div className="ticket">
            <s /><s /><s /><s />
            <h2>{project.title}</h2>
            <div className="rows">
              {project.rows.map((row) => <div key={row}>{row}</div>)}
            </div>
          </div>

          <div className="desc">
            <div className="k">{project.key}</div>
            <p>{project.text}</p>
            <div className="links">
              {project.note && <span>{project.note}</span>}
              <a href={project.live} target="_blank" rel="noopener noreferrer">visit live site ↗</a>
            </div>
            <div className="num">
              {String(index + 1).padStart(2, "0")} / {String(projects.length).padStart(2, "0")}
            </div>
          </div>

          <button className={index === 0 ? "nav-case prev dim" : "nav-case prev"} type="button" onClick={drive("prev")}>
            <span className="c">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6" /></svg>
            </span>
            <span>previous <br />case</span>
          </button>
          <button className="nav-case next" type="button" onClick={drive("next")}>
            <span className="c">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
            </span>
            <span>next <br />case</span>
          </button>
        </div>
      </div>

      <InfoPanels panel={panel} onClose={() => setPanel(null)} />
    </>
  );
};

export default LaptopDive;
