/**
 * Public product page at /product: what TenderShield is, for audit offices and procurement
 * authorities. Every number on it comes from the bundled demonstration tender (TN-2026-014), which
 * is labelled as such; nothing here claims customers or results that do not exist.
 */
import {
  ArrowRight,
  BadgeCheck,
  Boxes,
  FileSearch,
  Fingerprint,
  GitCompareArrows,
  Gavel,
  Network,
  ScanText,
  ShieldCheck,
  Scale,
  Workflow,
} from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { BrandMark } from "../components/Layout";
import { CountUp, DotGrid, WaveLines } from "../components/motion";
import "../styles/product.css";

const WORKSPACE = "/";

/** Adds `is-in` once the element scrolls into view; used for the one statement moment. */
function useInView<T extends Element>(threshold = 0.4) {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setInView(true);
      return;
    }
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        setInView(true);
        io.disconnect();
      }
    }, { threshold });
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);
  return [ref, inView] as const;
}

export function ProductPage() {
  useEffect(() => {
    const prev = document.title;
    document.title = "TenderShield · Procurement assurance for public audit";
    return () => {
      document.title = prev;
    };
  }, []);

  return (
    <div className="pp">
      <a className="pp-skip" href="#main">Skip to content</a>
      <Nav />
      <main id="main">
        <Hero />
        <Pipeline />
        <Restructure />
        <Assurance />
        <Statement />
        <Integrity />
        <Close />
      </main>
      <Footer />
    </div>
  );
}

/* ------------------------------------------------------------------ nav */

function Nav() {
  return (
    <header className="pp-nav">
      <div className="pp-wrap pp-nav__row">
        <a href="/product" className="pp-brand">
          <BrandMark size={30} />
          <span>TenderShield</span>
        </a>
        <nav className="pp-nav__links" aria-label="Product">
          <a href="#pipeline">How it works</a>
          <a href="#restructure">Restructuring</a>
          <a href="#assurance">Bid assurance</a>
          <a href="#integrity">Evidence integrity</a>
        </nav>
        <a className="pp-btn pp-btn--light" href={WORKSPACE}>
          Open<span className="pp-hide-sm">&nbsp;the workspace</span> <ArrowRight size={15} />
        </a>
      </div>
    </header>
  );
}

/* ------------------------------------------------------------------ hero */

function Hero() {
  return (
    <section className="pp-hero" data-enter>
      <div className="pp-hero__ground" aria-hidden>
        <WaveLines className="pp-hero__waves" />
      </div>
      <div className="pp-wrap pp-hero__inner">
        <div className="pp-hero__copy">
          <p className="pp-eyebrow">For audit offices, vigilance cells and procurement authorities</p>
          <h1 className="pp-reveal">
            <span className="pp-reveal__line"><span>Tender assurance</span></span>{" "}
            <em className="pp-reveal__line"><span>auditors can defend.</span></em>
          </h1>
          <p className="pp-hero__lede">
            TenderShield reads the tender and every bid, checks each eligibility rule, maps who is connected to whom
            and builds each flag into a case that cites its clause and page. The evidence state is fingerprinted on
            MST Testnet, so a later edit shows.
          </p>
          <div className="pp-hero__actions">
            <a className="pp-btn pp-btn--saffron pp-btn--lg" href={WORKSPACE}>
              Open the workspace <ArrowRight size={16} />
            </a>
            <a className="pp-btn pp-btn--ghost-light pp-btn--lg" href="#pipeline">
              See how a case is built
            </a>
          </div>
        </div>
        <AppFrame />
      </div>
    </section>
  );
}

/** Live HTML picture of the workspace, filled with the demonstration tender's real figures. */
function AppFrame() {
  return (
    <div className="pp-frame" aria-label="The TenderShield workspace, assurance overview" role="img">
      <div className="pp-frame__bar">
        <i /><i /><i />
        <span>tendershield / TN-2026-014 / assurance</span>
      </div>
      <div className="pp-frame__body">
        <aside className="pp-frame__side">
          <BrandMark size={22} />
          {["Tenders", "Restructuring", "Assurance", "Compliance", "Graph", "Findings", "Integrity"].map((l, i) => (
            <span key={l} className={i === 2 ? "on" : undefined}>{l}</span>
          ))}
        </aside>
        <div className="pp-frame__main">
          <div className="pp-frame__eyebrow">Tender TN-2026-014 · demonstration data</div>
          <div className="pp-frame__title">Integrated Traffic Management System &amp; Smart Road Works</div>
          <div className="pp-frame__stats">
            <div><b><CountUp to={6} delay={700} /></b><span>Bidders</span></div>
            <div><b><CountUp to={18} delay={780} /></b><span>Rules extracted</span></div>
            <div><b><CountUp to={108} delay={860} /></b><span>Checks run</span></div>
            <div className="hot"><b><CountUp to={1} delay={940} /></b><span>Escalated</span></div>
          </div>
          <div className="pp-frame__grid">
            <div className="pp-frame__card">
              <div className="pp-frame__card-h">Findings requiring attention</div>
              {[
                ["HIGH", "Vendor A ↔ Vendor B: coordinated-bidding indicator", "8 evidence items"],
                ["FAIL", "Vendor E: ISO 9001 certificate expired at submission", "1 evidence item"],
                ["LOW", "Vendor A ↔ Vendor E: shared director noted", "2 evidence items"],
                ["DATA", "Vendor F: ownership disclosure missing", "2 evidence items"],
              ].map(([lvl, t, m]) => (
                <div key={t} className="pp-frow">
                  <span className={`pp-rail pp-rail--${lvl}`} />
                  <div>
                    <div className="pp-frow__t">{t}</div>
                    <div className="pp-frow__m">{m}</div>
                  </div>
                  <span className={`pp-pill pp-pill--${lvl}`}>{lvl === "DATA" ? "Gap" : lvl}</span>
                </div>
              ))}
            </div>
            <div className="pp-frame__card pp-frame__graph">
              <div className="pp-frame__card-h">Who is connected to whom</div>
              <MiniGraph />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function MiniGraph() {
  const vendors: [string, number, number, boolean][] = [
    ["A", 70, 70, true],
    ["B", 150, 54, true],
    ["E", 104, 140, false],
    ["C", 214, 130, false],
    ["D", 250, 60, false],
  ];
  const people: [number, number][] = [
    [118, 98],
    [40, 128],
    [196, 92],
    [270, 112],
  ];
  return (
    <svg viewBox="0 0 300 180" className="pp-graph">
      <path className="pp-graph__co" d="M70 70 Q110 40 150 54" />
      <path className="pp-graph__co" d="M70 70 Q80 120 104 140" />
      <path className="pp-graph__co pp-graph__co--thin" d="M150 54 Q140 110 104 140" />
      {[
        [70, 70, 118, 98], [150, 54, 118, 98], [104, 140, 118, 98],
        [70, 70, 40, 128], [214, 130, 196, 92], [250, 60, 196, 92], [214, 130, 270, 112], [250, 60, 270, 112],
      ].map(([x1, y1, x2, y2], i) => (
        <line key={i} className="pp-graph__edge" x1={x1} y1={y1} x2={x2} y2={y2} />
      ))}
      <circle className="pp-graph__pulse" r="3">
        <animateMotion dur="3s" repeatCount="indefinite" path="M70 70 Q110 40 150 54" />
      </circle>
      {people.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="5" className="pp-graph__person" />
      ))}
      {vendors.map(([l, x, y, hot]) => (
        <g key={l} transform={`translate(${x} ${y})`}>
          <rect x="-20" y="-10" width="40" height="20" rx="5" className={hot ? "pp-graph__v hot" : "pp-graph__v"} />
          <text y="4" textAnchor="middle">Vendor {l}</text>
        </g>
      ))}
    </svg>
  );
}

/* ------------------------------------------------------------------ pipeline */

const STAGES: { icon: ReactNode; title: string; body: string }[] = [
  { icon: <ScanText size={18} />, title: "Read the tender", body: "Scope, eligibility clauses and the bill of quantities come out of the PDF with their page numbers." },
  { icon: <Scale size={18} />, title: "Turn clauses into rules", body: "Each eligibility clause becomes a machine-checkable rule an officer can read and correct." },
  { icon: <BadgeCheck size={18} />, title: "Check every bidder", body: "Bidder by rule, a deterministic engine returns pass, fail or insufficient data. Missing evidence is never a fail." },
  { icon: <Network size={18} />, title: "Resolve who is who", body: "Directors, addresses and contacts are matched across bids and past tenders into one relationship graph." },
  { icon: <GitCompareArrows size={18} />, title: "Compare the proposals", body: "Technical bids are compared section by section against this tender's own baseline." },
  { icon: <Gavel size={18} />, title: "Build the case", body: "Signals become findings with their evidence, and an officer records the decision." },
];

function Pipeline() {
  return (
    <section className="pp-section pp-pipeline" id="pipeline">
      <div className="pp-wrap">
        <div className="pp-head">
          <p className="pp-eyebrow">How a case is built</p>
          <h2>From one tender PDF to a case file in six steps.</h2>
          <p className="pp-sub">
            Machine learning finds the signals, the rule engine checks the facts and a person makes every decision.
            Each step leaves its sources attached, so the reasoning can be read back clause by clause.
          </p>
        </div>
        <ol className="pp-steps">
          {STAGES.map((s, i) => (
            <li key={s.title} className="pp-step" style={{ ["--i" as string]: i }}>
              <div className="pp-step__icon">{s.icon}</div>
              <span className="pp-step__n">{String(i + 1).padStart(2, "0")}</span>
              <h3>{s.title}</h3>
              <p>{s.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ restructuring */

function Restructure() {
  return (
    <section className="pp-section pp-restructure" id="restructure">
      <div className="pp-wrap pp-split">
        <div className="pp-head">
          <p className="pp-eyebrow">Restructuring · SDG 9.3</p>
          <h2>Split large contracts so small firms can bid.</h2>
          <p className="pp-sub">
            TenderShield maps the technical dependencies between work items, proposes packages that can stand
            alone, and lists suppliers with published evidence of capability for each. Items that must stay together
            are kept together, with the reason written down.
          </p>
          <ul className="pp-ticks">
            <li><ShieldCheck size={16} /> Three scenarios compared: one contract, recommended, maximum separation</li>
            <li><ShieldCheck size={16} /> Package values from the BOQ, or marked as estimates when it is missing</li>
            <li><ShieldCheck size={16} /> A PDF dossier for the procurement committee</li>
          </ul>
        </div>
        <div className="pp-split__visual" aria-hidden>
          <div className="pp-contract">
            <div className="pp-contract__whole">
              <span>One integrated contract</span>
              <b>₹50.00 Cr</b>
            </div>
            <div className="pp-contract__arrow"><Boxes size={18} /></div>
            <div className="pp-contract__parts">
              <div className="pp-bracket">
                <span className="pp-bracket__why">Kept together: safety-critical control logic and its software are certified together</span>
                {[
                  ["C1", "Software, ICT & control systems", "₹20.0 Cr"],
                  ["C2", "Signalling, traffic & safety control", "₹10.0 Cr"],
                ].map(([id, t, v]) => (
                  <div key={id} className="pp-pkg pp-pkg--keep">
                    <code>{id}</code>
                    <b>{t}</b>
                    <em>{v}</em>
                  </div>
                ))}
              </div>
              {[
                ["C3", "Civil & building construction", "₹10.0 Cr"],
                ["C4", "Operation & maintenance services", "₹10.0 Cr"],
              ].map(([id, t, v]) => (
                <div key={id} className="pp-pkg">
                  <code>{id}</code>
                  <b>{t}</b>
                  <em>{v}</em>
                </div>
              ))}
              <div className="pp-contract__foot">5 feasible structures scored · 300 weight draws for robustness</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ assurance */

const MATRIX = [
  "PPPPPP", "PPPPPP", "PPPPPP", "PPPPPP", "PPPPPP", "PPPPPP", "PPPPPP", "PPPPFP", "PFPFFF",
];

function Assurance() {
  return (
    <section className="pp-section pp-assurance" id="assurance">
      <div className="pp-wrap">
        <div className="pp-head pp-head--center">
          <p className="pp-eyebrow">Bid assurance</p>
          <h2>Every rule, every bidder, every reason.</h2>
          <p className="pp-sub">
            The compliance matrix shows each bidder against each rule. Proposal similarity shows where two technical
            bids read alike, down to the matching passage.
          </p>
        </div>
        <div className="pp-cards">
          <article className="pp-card">
            <header>
              <FileSearch size={16} />
              <h3>Compliance matrix</h3>
            </header>
            <div className="pp-matrix" aria-hidden>
              <div className="pp-matrix__vendors">
                {"ABCDEF".split("").map((v) => <span key={v}>{v}</span>)}
              </div>
              {MATRIX.map((row, r) => (
                <div key={r} className="pp-matrix__row">
                  <span className="pp-matrix__rule">R{String(r + 1).padStart(2, "0")}</span>
                  {row.split("").map((c, i) => (
                    <i key={i} className={`c-${c}`} style={{ ["--d" as string]: `${(r * 6 + i) * 18}ms` }} />
                  ))}
                </div>
              ))}
            </div>
            <p>Missing evidence shows as insufficient data and is never counted as a fail. The AI never declares a bidder compliant.</p>
          </article>
          <article className="pp-card">
            <header>
              <GitCompareArrows size={16} />
              <h3>Proposal similarity</h3>
            </header>
            <div className="pp-sim" aria-hidden>
              <div className="pp-sim__score">
                <b>80.8%</b>
                <span>Vendor A ↔ Vendor B · +41 pts over the median</span>
              </div>
              {[
                ["Risk management", 94],
                ["Implementation method", 87],
                ["Quality assurance", 85],
                ["Deployment schedule", 84],
                ["Company profile", 46],
              ].map(([l, v]) => (
                <div key={l as string} className="pp-sim__row">
                  <span>{l}</span>
                  <div><i style={{ width: `${v}%` }} className={(v as number) > 70 ? "hot" : undefined} /></div>
                  <em>{v}%</em>
                </div>
              ))}
            </div>
            <p>Pairs far above the tender's median are opened passage by passage, with links to both PDFs.</p>
          </article>
          <article className="pp-card">
            <header>
              <Workflow size={16} />
              <h3>Reasoning you can read</h3>
            </header>
            <ol className="pp-reason" aria-hidden>
              <li><b>Shared director</b> Rajesh K. Sharma sits on both boards</li>
              <li><b>Shared premises</b> Plot 14, Sector 5, Vashi on both registrations</li>
              <li><b>Bid pattern</b> 9 tenders together, winner and runner-up alternating in 8</li>
              <li><b>Proposal text</b> 80.8% similar, 41 points over median</li>
              <li className="verdict"><b>Signal: high</b> refer for human review</li>
            </ol>
            <p>A relationship alone is never treated as proof. The finding says what was seen and an officer decides.</p>
          </article>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ statement (the moment) */

function Statement() {
  const [ref, inView] = useInView<HTMLDivElement>(0.5);
  const lines = [
    ["AI finds", "the signals."],
    ["Rules verify", "the facts."],
    ["The chain protects", "the evidence."],
    ["People make", "the decision."],
  ];
  return (
    <section className="pp-section pp-statement" aria-label="Principles">
      <div ref={ref} className={`pp-wrap pp-statement__inner${inView ? " is-in" : ""}`}>
        {lines.map(([a, b], i) => (
          <p key={a} style={{ ["--i" as string]: i }}>
            <span>{a}</span> <em>{b}</em>
          </p>
        ))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ integrity */

const HASH = "24dc575d0bd4e59f7769e00c817e66d41371261a93b841503c5c81f99f27faec";

function Integrity() {
  return (
    <section className="pp-section pp-integrity" id="integrity">
      <div className="pp-wrap pp-split pp-split--rev">
        <div className="pp-seal" aria-hidden>
          <div className="pp-seal__ring">
            <Fingerprint size={44} />
          </div>
          <div className="pp-seal__rows">
            {[
              ["Rulebook", "e47aa920…ae8d38"],
              ["Compliance", "87a88911…bdfefe"],
              ["Documents", "8d402da5…f03c1b"],
              ["Findings", "2bd8f2b5…7be64c"],
              ["Audit trail", "24852caa…a5754f"],
            ].map(([k, v]) => (
              <div key={k}>
                <span>{k}</span>
                <code>{v}</code>
              </div>
            ))}
            <div className="pp-seal__root">
              <span>Snapshot</span>
              <code>{HASH.slice(0, 16)}…{HASH.slice(-8)}</code>
              <em><BadgeCheck size={14} /> Matches MST Testnet</em>
            </div>
          </div>
        </div>
        <div className="pp-head">
          <p className="pp-eyebrow">Evidence integrity</p>
          <h2>Change one finding and the record shows it.</h2>
          <p className="pp-sub">
            Documents stay off-chain. The rulebook, compliance results, findings, documents and audit trail are
            each fingerprinted, rolled into one SHA-256 snapshot and committed to MST Testnet. Anyone with the
            dossier can verify it later, without trusting the server.
          </p>
          <ul className="pp-ticks">
            <li><ShieldCheck size={16} /> Signed with BridgeKey; the officer's wallet, not ours</li>
            <li><ShieldCheck size={16} /> Every decision lands in an append-only audit trail</li>
            <li><ShieldCheck size={16} /> Role-based access: viewer, officer, administrator</li>
          </ul>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ close + footer */

function Close() {
  return (
    <section className="pp-section pp-close">
      <DotGrid className="pp-close__dots" />
      <div className="pp-wrap pp-close__inner">
        <h2>Bring one live tender. Leave with a case file.</h2>
        <p className="pp-sub pp-sub--light">
          Upload the tender PDF and its bids into the workspace. The restructuring plan, compliance matrix and
          findings are ready for your committee the same day.
        </p>
        <div className="pp-hero__actions">
          <a className="pp-btn pp-btn--saffron pp-btn--lg" href={WORKSPACE}>
            Open the workspace <ArrowRight size={16} />
          </a>
          <a className="pp-btn pp-btn--ghost-light pp-btn--lg" href="mailto:pilots@tendershield.example">
            Ask about a pilot
          </a>
        </div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="pp-footer">
      <div className="pp-wrap pp-footer__row">
        <a href="/product" className="pp-brand pp-brand--dark">
          <BrandMark size={24} />
          <span>TenderShield</span>
        </a>
        <p>Decision support for public procurement. The procurement authority makes every final decision.</p>
        <p className="pp-footer__note">Figures shown come from the bundled demonstration tender TN-2026-014.</p>
      </div>
    </footer>
  );
}
