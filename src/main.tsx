import "@fontsource/orbitron/latin-700.css";
import "@fontsource/lora/latin-400-italic.css";
import "@fontsource/space-mono/latin-400.css";
import "@fontsource/space-grotesk/latin-400.css";
import "@fontsource/space-grotesk/latin-600.css";
import "lenis/dist/lenis.css";
import "./styles.css";
import "./booking/form.css";
import {
  Component,
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createRoot } from "react-dom/client";
import { gsap } from "gsap";
import { initBooking } from "./booking/calendar";
import { site, isPlaceholder } from "./config/site";
import { applySite } from "./metadata";
import { care, chapters, clamp, end, gallery, lab, motion, pad } from "./journey/story";
import { BrainExplorer, CareGuide } from "./journey/BrainExplorer";
import { useJourney } from "./journey/useJourney";

const World = lazy(async () => {
  const [module] = await Promise.all([
    import("./journey/World"),
    document.fonts.load("700 52px Orbitron"),
    document.fonts.load("italic 400 52px Lora"),
    document.fonts.load('400 52px "Space Grotesk"'),
    document.fonts.load('400 16px "Space Mono"'),
  ]);
  return module;
});
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const nav = [
  ["Home", 0],
  ["Explore", gallery],
  ["About", lab],
  ["Contact", end],
] as const;
const FAQ = -1,
  BOOK = -2;

class Guard extends Component<{ children: ReactNode; fail: () => void }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.fail();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function Mark() {
  return (
    <svg viewBox="0 0 50 50" fill="none" stroke="currentColor" strokeWidth="1.45" aria-hidden="true">
      {Array.from({ length: 6 }, (_, i) => (
        <ellipse key={i} cx="25" cy="25" rx="8" ry="23" transform={`rotate(${i * 30} 25 25)`} />
      ))}
    </svg>
  );
}
function Arrow({ angle = 0 }: { angle?: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      style={{ transform: "rotate(" + angle + "deg)" }}
      aria-hidden="true"
    >
      <path d="M3 12h17M13 5l7 7-7 7" />
    </svg>
  );
}

function Questions() {
  const ask = (s: string) => (isPlaceholder(s) ? "Please ask during the consultation." : s);
  const items = [
    [
      "How do I get started?",
      "A free 15-minute video consultation gives you a chance to talk with Kamela about what you’re looking for, scheduling, and fit. If another service makes more sense, you can discuss a referral.",
    ],
    [
      "What do sessions cost?",
      ask(site.feeIndividual) + " " + (isPlaceholder(site.feeDue) ? "" : site.feeDue),
    ],
    ["Do you take insurance?", ask(site.insurance)],
    [
      "How does confidentiality work?",
      "Kamela will explain confidentiality and its limits during informed consent. You can ask about privacy and record keeping before sharing personal details.",
    ],
    [
      "Are virtual sessions offered?",
      "You can meet in Philadelphia or by video where Kamela is authorized to practice. " +
        (isPlaceholder(site.virtualPlatform) ? "" : site.virtualPlatform),
    ],
    [
      "How long does this take?",
      "Individual sessions last " +
        site.sessionLength +
        ". You and Kamela can decide how often to meet and revisit the plan as your needs change.",
    ],
    [
      "What if we aren’t a fit?",
      "You can discuss other options at the consultation or at any time during therapy.",
    ],
    ["What is the cancellation policy?", ask(site.cancellation)],
    [
      "Will I be given a diagnosis?",
      "If a diagnosis is considered, you can discuss what it means and what it would be used for.",
    ],
    [
      "What services are outside the practice?",
      "This is an independent outpatient practice for adults in Philadelphia. It is separate from the City of Philadelphia and Community Behavioral Health. It does not offer emergency response, inpatient or residential care, detox, prescriptions, or intensive outpatient programs.",
    ],
    [
      "What should I put in the booking notes?",
      "Please include scheduling preferences only. Leave personal history, symptoms, and health details for your session.",
    ],
  ];
  return (
    <>
      {items.map(([q, a]) => (
        <details key={q}>
          <summary>{q}</summary>
          <p>{a}</p>
        </details>
      ))}
    </>
  );
}

function Calendar() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    initBooking(ref.current);
  }, []);
  return (
    <>
      {site.scheduler.mode === "builtin" && site.booking.delivery === "local" && (
        <p className="notice">
          Calendar preview · Use sample details only. Requests stay in this browser and are not sent to
          Kamela.
        </p>
      )}
      <div ref={ref} id="booking-root" />
    </>
  );
}

function Detail({
  id,
  open,
  close,
  lite,
}: {
  id: number;
  open: (id: number) => void;
  close: () => void;
  lite: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const item = care[id];
  // Close while the dialog is still attached so focus returns to the trigger
  // and the scroll lock observer always receives the open attribute change.
  useLayoutEffect(() => {
    const el = ref.current!;
    el.showModal();
    el.scrollTop = 0;
    gsap.fromTo(
      el,
      { opacity: 0, y: lite ? 0 : 24 },
      { opacity: 1, y: 0, duration: lite ? 0 : 0.39, delay: item && !lite ? 0.19 : 0 },
    );
    return () => {
      el.close();
    };
  }, [id, lite, item]);
  function dismiss() {
    gsap.to(ref.current, { opacity: 0, duration: lite ? 0 : 0.18, overwrite: true, onComplete: close });
  }
  return (
    <dialog
      ref={ref}
      aria-labelledby="detail"
      className={id === BOOK ? "calendar" : item ? "care-dialog" : ""}
      data-lenis-prevent=""
      onCancel={(e) => {
        e.preventDefault();
        dismiss();
      }}
      onClick={(e) => {
        if (e.target === ref.current) dismiss();
      }}
    >
      <article>
        <button className="close circle" onClick={dismiss} aria-label="Close">
          ×
        </button>
        <span className="micro">
          {item ? "Areas of care   /   " + pad(id + 1) : site.name + "   /   Philadelphia"}
        </span>
        <h2 id="detail">{item?.title ?? (id === FAQ ? "Common questions" : "Request a time")}</h2>
        {item ? (
          <>
            <CareGuide item={item} />
            <h3 className="micro">In therapy</h3>
            <p>{item.copy}</p>
          </>
        ) : id === FAQ ? (
          <Questions />
        ) : (
          <Calendar />
        )}
        {id !== BOOK && (
          <button className="btn" onClick={() => open(BOOK)}>
            View calendar <Arrow angle={-45} />
          </button>
        )}
        {item && (
          <button className="link" onClick={() => open(FAQ)}>
            Common questions
          </button>
        )}
        {!item && (
          <p className="safety">
            This practice does not provide emergency care. In the U.S., call or text <a href="tel:988">988</a>{" "}
            in a crisis or call <a href="tel:911">911</a> for an emergency.
          </p>
        )}
      </article>
    </dialog>
  );
}

function App() {
  const [stop, setStop] = useState(0);
  const [detail, setDetail] = useState<number | null>(null);
  const [lite, setLite] = useState(reduced.matches);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [menu, setMenu] = useState(false);
  const ready = useCallback(() => setLoaded(true), []);
  const fail = useCallback(() => {
    setFailed(true);
    setLite(true);
  }, []);
  const open = useCallback(
    (id: number) => {
      if (id >= 0 && motion.position >= gallery - 0.5) {
        motion.selected = id;
        gsap.to(motion, { zoom: 1, duration: lite ? 0 : 0.76, ease: "power3.inOut", overwrite: true });
      }
      setMenu(false);
      setDetail(id);
    },
    [lite],
  );
  function close() {
    setDetail(null);
    gsap.to(motion, {
      zoom: 0,
      duration: lite ? 0 : 0.68,
      ease: "power3.inOut",
      overwrite: true,
      onComplete: () => {
        motion.selected = -1;
      },
    });
  }
  useJourney(lite, setStop, open);
  useEffect(() => {
    const change = () => setLite(reduced.matches);
    reduced.addEventListener("change", change);
    return () => reduced.removeEventListener("change", change);
  }, []);
  useEffect(() => {
    if (loaded || lite) return;
    const timer = setTimeout(fail, 23000);
    return () => clearTimeout(timer);
  }, [loaded, lite, fail]);
  useEffect(() => {
    setMenu(false);
  }, [stop]);
  const go = (n: number) => {
    setMenu(false);
    motion.navigate(n);
  };
  const chapter = chapters.reduce((acc, [, n], i) => (stop >= n ? i : acc), 0);
  const inGallery = stop >= gallery && stop < lab;
  const index = clamp(stop - gallery, 0, care.length - 1);
  const item = care[index];
  const busy = !lite && !loaded;
  return (
    <div
      className={lite ? "lite" : "cinematic"}
      onKeyDown={(e) => {
        if (e.key === "Escape") setMenu(false);
      }}
    >
      <div className="track" style={{ height: 100 + 70 * end + "svh" }} />
      <main
        className="viewport"
        aria-label="Kamela practice"
        onClick={() => {
          if (menu) setMenu(false);
        }}
      >
        {!lite ? (
          <div className="world" aria-hidden="true">
            <Guard fail={fail}>
              <Suspense fallback={null}>
                <World ready={ready} fail={fail} />
              </Suspense>
            </Guard>
          </div>
        ) : (
          <div className={"still " + (stop >= lab + 1 ? "warm" : "")}>
            {stop === 0 ? (
              <div className="still-care" role="group" aria-label="Areas of care">
                {care.map((item, i) => (
                  <button key={item.slug} onClick={() => open(i)}>
                    {item.title}
                  </button>
                ))}
              </div>
            ) : (
              stop >= gallery && <Mark />
            )}
          </div>
        )}
        <header>
          <button className="brand" onClick={() => go(0)}>
            <Mark />
            {site.name}
          </button>
          <nav aria-label="Main navigation">
            {nav.map(([name, n], i) => (
              <button
                key={n}
                aria-current={stop >= n && stop < (nav[i + 1]?.[1] ?? end + 1) ? "location" : undefined}
                onClick={() => go(n)}
              >
                {name}
              </button>
            ))}
          </nav>
        </header>
        <aside aria-label="Journey progress">
          <div className="rail">
            {chapters.map(([name, n], i) => (
              <button
                key={name}
                onClick={() => go(n)}
                aria-current={i === chapter ? "step" : undefined}
                aria-label={name}
                title={name}
              />
            ))}
          </div>
        </aside>
        {stop < gallery && (
          <section className="hero">
            <div className="kicker micro">Behavioral therapy</div>
            <h1>
              A space
              <br />
              to feel
              <br />
              <em>human.</em>
            </h1>
            {stop === 0 && (
              <button className="btn explore" onClick={() => go(gallery)}>
                Explore care <Arrow angle={-45} />
              </button>
            )}
            <button
              type="button"
              className="introText"
              disabled={stop !== 1}
              aria-haspopup="dialog"
              title="Open booking calendar"
              onClick={() => open(BOOK)}
            >
              Private therapy for adults with {site.name}. Meet in Philadelphia or online.
              <span className="sr"> Open booking calendar</span>
            </button>
          </section>
        )}
        {!lite && stop === 0 && <BrainExplorer open={open} />}
        {inGallery && (
          <>
            {lite && (
              <button
                className="litePanel"
                style={{
                  background:
                    "linear-gradient(140deg," + item.second + "77,#080a20 54%," + item.color + "77)",
                }}
                onClick={() => open(index)}
              >
                {item.title}
              </button>
            )}
            <div className="galleryBar">
              <button className="circle" aria-label="Previous" onClick={() => go(stop - 1)}>
                <Arrow angle={180} />
              </button>
              <button className="read micro" onClick={() => open(index)} aria-label={"Open " + item.title}>
                <span>
                  {pad(index + 1)} / {pad(care.length)}
                </span>{" "}
                View details <Arrow angle={-45} />
              </button>
              <button className="circle" aria-label="Next" onClick={() => go(stop + 1)}>
                <Arrow />
              </button>
            </div>
          </>
        )}
        {stop === lab && (
          <section className="about block">
            <span className="micro">About the practice</span>
            <h2>
              One dedicated
              <br />
              therapist.
            </h2>
            <p>
              From your first conversation to your last session, you’ll meet with {site.name}. Together,
              you’ll look at patterns in your day and choose one change to practice between visits.
            </p>
            {!isPlaceholder(site.license) && <p>{site.license}</p>}
            {!isPlaceholder(site.languages) && <p>{site.languages}</p>}
            <button className="btn" onClick={() => open(FAQ)}>
              Common questions <Arrow angle={-45} />
            </button>
          </section>
        )}
        {stop === lab + 1 && (
          <section className="reflection block">
            <h2>Take a moment.</h2>
          </section>
        )}
        {stop === end && (
          <section className="contact block">
            <span className="micro">{site.cityLine} &nbsp; / &nbsp; Online</span>
            <h2>Let’s talk.</h2>
            <p>Start with a free 15-minute consultation.</p>
            <button className="btn" onClick={() => open(BOOK)}>
              Request a time <Arrow angle={-45} />
            </button>
            <button className="link" onClick={() => open(FAQ)}>
              Common questions
            </button>
            {!isPlaceholder(site.email) && <a href={"mailto:" + site.email}>{site.email}</a>}
            {!isPlaceholder(site.phoneDisplay) && (
              <a href={"tel:" + site.phoneDisplay.replace(/[^+\d]/g, "")}>{site.phoneDisplay}</a>
            )}
            {!isPlaceholder(site.address) && <p>{site.address}</p>}
          </section>
        )}
        <footer>
          <div className="index" onClick={(e) => e.stopPropagation()}>
            {menu && (
              <div className="menu">
                {(inGallery ? care.map((c, i) => [c.title, gallery + i] as const) : chapters).map(
                  ([name, n], i) => (
                    <button key={name} aria-current={n === stop ? "true" : undefined} onClick={() => go(n)}>
                      {pad(i + 1)} &nbsp;{name}
                    </button>
                  ),
                )}
              </div>
            )}
            <button className="chapters micro" aria-expanded={menu} onClick={() => setMenu(!menu)}>
              <svg width="19" height="15" viewBox="0 0 19 15" stroke="currentColor">
                <path d="M0 2h18M0 7h12M0 12h15" />
              </svg>
              <span>
                {pad(chapter + 1)} <i>/ {pad(chapters.length)}</i>
              </span>
              <b>{chapters[chapter][0]}</b>
            </button>
          </div>
          {!inGallery && (
            <button className="scroll micro" onClick={() => go(stop === end ? 0 : stop + 1)}>
              <Arrow angle={stop === end ? -90 : 90} />
              {stop === end ? "Back to top" : "Scroll to explore"}
            </button>
          )}
          {!failed && (
            <button
              className="motion micro"
              aria-label="Motion"
              aria-pressed={!lite}
              onClick={() => {
                setLoaded(false);
                setLite(!lite);
              }}
            >
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor">
                <circle cx="10" cy="10" r="9" />
                <path d={lite ? "M8 6L14 10L8 14Z" : "M8 6v8M12 6v8"} />
              </svg>
              <span>Motion {lite ? "off" : "on"}</span>
            </button>
          )}
        </footer>
        <span aria-live="polite" className="sr">
          {inGallery ? item.title : chapters[chapter][0]}
        </span>
      </main>
      {detail !== null && <Detail id={detail} open={open} close={close} lite={lite} />}
      <div className="cursor" />
      {busy && (
        <div className="loader" role="status">
          <Mark />
          <span className="micro">Kamela</span>
          <i />
        </div>
      )}
    </div>
  );
}
applySite();
createRoot(document.getElementById("root")!).render(<App />);
