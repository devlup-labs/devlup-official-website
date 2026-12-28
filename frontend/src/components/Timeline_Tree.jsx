import { useState, useEffect, useContext, useMemo } from "react";
import { ThemeContext } from "../App";
import CircuitTree from "./Timeline/circuitTree";
import RoadmapCard from "./Timeline/roadmapCard";
import CameraRig from "./Timeline/cameraRig";
import { getBranches } from "./Timeline/data";
import LoadState from "./LoadState";

// Two columns of cards need about 860px; below that the single-column layout is used
const TWO_COLUMN_WIDTH = 900;

export default function Timeline_Tree() {
  const { isDarkMode } = useContext(ThemeContext);

  const [branches, setBranches] = useState([]);
  const [status, setStatus] = useState("loading"); // loading | ready | error
  const [attempt, setAttempt] = useState(0);

  const [activeCard, setActiveCard] = useState(null);
  const [cameraFocus, setCameraFocus] = useState(null);
  const [flippedCards, setFlippedCards] = useState({});
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth < TWO_COLUMN_WIDTH : false
  );

  const handleFlip = (id, flipped) => {
    setFlippedCards((prev) => ({
      ...prev,
      [id]: flipped,
    }));
  };

  useEffect(() => {
    getBranches()
      .then((data) => {
        setBranches(data);
        setStatus("ready");
      })
      .catch((err) => {
        console.error(err);
        setStatus("error");
      });
  }, [attempt]);

  // First card of each year, for the jump bar
  const years = useMemo(() => {
    const firstByYear = new Map();
    branches.forEach((b) => { if (b.year && !firstByYear.has(b.year)) firstByYear.set(b.year, b.id); });
    return Array.from(firstByYear, ([year, id]) => ({ year, id }));
  }, [branches]);

  const jumpToYear = (id) => {
    const card = document.querySelector(`.roadmap-card[data-id="${id}"]`);
    if (!card) return;
    const top = card.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.3;
    window.scrollTo({ top, behavior: "instant" });
    card.querySelector("[role=button]")?.focus({ preventScroll: true });
  };

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < TWO_COLUMN_WIDTH);
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  if (status === "loading") return <LoadState loading title="Loading the timeline" />;
  if (status === "error") return (
    <LoadState title="The timeline didn't load" message="The site couldn't reach the server. Check your connection and try again." actionLabel="Try again" onAction={() => { setStatus("loading"); setAttempt((n) => n + 1); }} />
  );
  if (branches.length === 0) return (
    <LoadState title="No milestones yet" message="Events and project launches will show up here." />
  );

  const containerHeight = 400 + branches.length * 240;

  return (
    <div
      style={{
          minHeight: containerHeight,
          backgroundImage: isDarkMode ? "url('/bg_dark.jpeg')" : "url('/bg_light.jpeg')",
      }}
      className={`relative overflow-clip ${isMobile ? "pt-40" : "pt-64"} transition-all duration-500 bg-cover bg-fixed bg-center`}
    >
      <CameraRig focus={cameraFocus} reset={!cameraFocus} />

      {/* HEADING */}
      <div className={`absolute ${isMobile ? "top-20 px-4" : "top-24"} w-full flex justify-center z-20 pointer-events-none`}>
        <div className="bg-[var(--bg-blog_card)] shadow-lg rounded-lg px-8 py-6 text-center max-w-2xl border border-gray-200">
          <h1
            className={`${isMobile ? "text-2xl" : "text-4xl md:text-6xl"} font-bold text-[var(--text-primary)]`}
          >
            Workflow Timeline
          </h1>
          <p className="mt-2 text-lg text-[var(--text-primary)]">
            Defining growth through enduring milestones
          </p>
          {years.length > 1 && (
            <p className="mt-1 text-base text-[var(--text-primary)]">
              {branches.length} milestones, {years[0].year} to {years[years.length - 1].year}
            </p>
          )}
        </div>
      </div>
 
      <div className="scene [filter:drop-shadow(0_40px_120px_rgba(56,189,248,0.25))] [transform-style:preserve-3d] origin-top relative">
        <CircuitTree activeCard={activeCard} flippedCards={flippedCards} branches={branches} isMobile={isMobile} />

        {branches.map((branch) => (
          <RoadmapCard
            key={branch.id}
            {...branch}
            isMobile={isMobile}
            isActive={activeCard === branch.id}
            onActivate={() => {
              setActiveCard(branch.id);
              setFlippedCards({ [branch.id]: true });
            }}
            onDeactivate={() => {
              setActiveCard(null);
              setFlippedCards({});
            }}
            onFlip={(flipped) => handleFlip(branch.id, flipped)}
          />
        ))}
      </div>

      {/* Stays at the bottom of the screen while the timeline is in view */}
      {years.length > 1 && (
        <div className="pointer-events-none absolute inset-0 z-30 flex items-end justify-center">
          <nav aria-label="Jump to year" className="pointer-events-auto sticky bottom-4 mx-3 mb-4 flex max-w-[calc(100vw-1.5rem)] overflow-x-auto rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 shadow-xl [scrollbar-width:none]">
            {years.map(({ year, id }) => (
              <button key={year} type="button" onClick={() => jumpToYear(id)} className="min-h-11 min-w-11 shrink-0 cursor-pointer rounded-full px-3 text-base font-medium text-[var(--text-primary)] transition hover:bg-sky-400/15 focus-visible:-outline-offset-2">{year}</button>
            ))}
          </nav>
        </div>
      )}
    </div>
  );
}
