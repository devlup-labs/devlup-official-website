import { useState, useEffect, useMemo, useContext, useRef, useCallback } from "react";
import { IoLogoYoutube } from "react-icons/io5";
import { getVideoIds } from "../../api/services";
import { ThemeContext } from "../../App";

const CARD_WIDTH = 300;
const CARD_HEIGHT = 144;

const R1 = 75;
const R2 = 150;
const R3 = 220;
const R4 = 300;

const HOVER_MAIN = 2.4;
const HOVER_R1 = 1.65;
const HOVER_R2 = 1.4;
const HOVER_R3 = 1.25;
const HOVER_R4 = 1.08;

const START_OFFSET_Y = 88;
const BOTTOM_OFFSET = 44;
const SIDE_OFFSET = 32;

// Repeatable "random" value from 0 to 1, so the scatter doesn't reshuffle on every render
const scatter = (index, salt) => {
  const value = Math.sin(index * 12.9898 + salt * 78.233) * 43758.5453;
  return value - Math.floor(value);
};

function PlayBadge({ className }) {
  return (
    <>
      <span className="absolute h-6 w-6 rounded-sm bg-white" />
      <IoLogoYoutube aria-hidden="true" className={`relative text-[#FF0000] drop-shadow-xl ${className}`} />
    </>
  );
}

function PlayerDialog({ video, onClose }) {
  const closeRef = useRef(null);

  useEffect(() => {
    const opener = document.activeElement;
    closeRef.current?.focus();
    const onKeyDown = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      opener?.focus?.({ preventScroll: true });
    };
  }, [onClose]);

  return (
    <div role="dialog" aria-modal="true" aria-label={video.title || "Video player"} className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/80 p-3 backdrop-blur-md md:p-6" onClick={onClose}>
      <div className="flex w-full max-w-[min(56rem,120vh)] flex-col gap-3" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-4">
          <h2 className="min-w-0 flex-1 text-base font-semibold text-white line-clamp-2 md:text-lg">{video.title}</h2>
          <button ref={closeRef} type="button" onClick={onClose} className="min-h-11 shrink-0 cursor-pointer rounded-full border border-white/40 px-5 text-base font-semibold text-white transition hover:bg-white/15">Close</button>
        </div>
        <div className="aspect-video w-full overflow-hidden rounded-2xl border border-white/10 shadow-2xl">
          <iframe
            src={`https://www.youtube.com/embed/${video.id || video.videoId}?autoplay=1&modestbranding=1&rel=0`}
            title={video.title || "YouTube video player"}
            allow="autoplay; encrypted-media; picture-in-picture"
            allowFullScreen
            className="h-full w-full border-0"
          />
        </div>
      </div>
    </div>
  );
}

export default function Cards({ videos: propVideos }) {

  const { isDarkMode } = useContext(ThemeContext);

  const [internalVideoData, setInternalVideoData] = useState([]);
  const [loading, setLoading] = useState(true);

  const [activeId, setActiveId] = useState(null);
  const [selectedId, setSelectedId] = useState(null);

  const [viewport, setViewport] = useState(() => ({ width: window.innerWidth, height: window.innerHeight }));
  const isMobile = viewport.width < 768;
  const closePlayer = useCallback(() => setSelectedId(null), []);

  useEffect(() => {

    const handleResize = () => {
      setViewport({ width: window.innerWidth, height: window.innerHeight });
    };

    handleResize();

    window.addEventListener("resize", handleResize);

    return () => window.removeEventListener("resize", handleResize);

  }, []);

  useEffect(() => {

    if (propVideos && propVideos.length > 0) {
      setLoading(false);
      return;
    }

    let isMounted = true;

    const fetchVideos = async () => {
      try {

        const res = await getVideoIds();

        if (!isMounted) return;

        const raw = res.data || [];

        const normalized = raw.map((v) => ({
          id: typeof v === "string" ? v : v.videoId,
          title: v.title ?? "",
          description: v.description ?? "",
        }));

        setInternalVideoData(normalized);

        setLoading(false);

      } catch (err) {
        setLoading(false);
      }
    };

    fetchVideos();

    return () => {
      isMounted = false;
    };

  }, [propVideos]);

  const displayVideos = useMemo(() => {

    if (propVideos && propVideos.length > 0) {
      return propVideos;
    }

    return internalVideoData;

  }, [propVideos, internalVideoData]);

  const cards = useMemo(() => {

    if (!displayVideos || displayVideos.length === 0) return [];

    const w = Math.max(CARD_WIDTH, viewport.width - SIDE_OFFSET * 2);
    const h = Math.max(CARD_HEIGHT, viewport.height - START_OFFSET_Y - BOTTOM_OFFSET);

    // Give every card its own cell, then drift it inside that cell: still scattered, never covered
    const cols = Math.max(1, Math.ceil(Math.sqrt(displayVideos.length * (w / CARD_WIDTH) / (h / CARD_HEIGHT))));
    const rows = Math.ceil(displayVideos.length / cols);
    const cellW = w / cols;
    const cellH = h / rows;
    const fit = Math.min(1.15, (cellW - 12) / CARD_WIDTH, (cellH - 12) / CARD_HEIGHT);

    return displayVideos.map((video, index) => {
      const vId = video.id || video.videoId;
      const row = Math.floor(index / cols);
      const itemsInRow = Math.min(cols, displayVideos.length - row * cols);
      const rowInset = ((cols - itemsInRow) * cellW) / 2;
      const baseScale = fit * (0.82 + scatter(index, 1) * 0.18);
      const driftX = (cellW - CARD_WIDTH * baseScale) * (scatter(index, 2) - 0.5);
      const driftY = (cellH - CARD_HEIGHT * baseScale) * (scatter(index, 3) - 0.5);

      return {
        id: index,
        title: video.title,
        thumbnail: `https://img.youtube.com/vi/${vId}/hqdefault.jpg`,
        x: SIDE_OFFSET + rowInset + ((index % cols) + 0.5) * cellW + driftX,
        y: START_OFFSET_Y + (row + 0.5) * cellH + driftY,
        baseScale,
      };
    });

  }, [displayVideos, viewport]);

      if (loading) {
    return (
      <div
        className="h-screen flex items-center justify-center bg-cover bg-center"
        style={{
          backgroundImage: isDarkMode ? "url('/bg_dark.jpeg')" : "url('/bg_light.jpeg')",
        }}
      >
        <div className="w-16 h-16 border-4 border-blue-400 border-t-blue-600 rounded-full animate-spin" />
      </div>
    );
  }

  const active = cards.find((c) => c.id === activeId);

  return (
    <div
        className="w-full min-h-screen transition-all duration-500 bg-cover bg-fixed bg-center"
      style={{
        backgroundImage: isDarkMode ? "url('/bg_dark.jpeg')" : "url('/bg_light.jpeg')",
      }}
    >

      {/* MOBILE LAYOUT */}
      {isMobile ? (

        <div className="pt-[90px] px-3 pb-24 flex flex-col gap-5">

          {displayVideos.map((video, index) => {

            const vId = video.id || video.videoId;

            return (
              <button
                key={vId || index}
                type="button"
                onClick={() => setSelectedId(index)}
                className="w-full cursor-pointer overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-left text-[var(--text-primary)] shadow-xl transition-transform active:scale-[0.98]"
              >
                <span className="relative block aspect-video w-full">
                  <img src={`https://img.youtube.com/vi/${vId}/hqdefault.jpg`} alt="" loading="lazy" className="h-full w-full object-cover" />
                  <span className="absolute bottom-3 right-3 flex items-center justify-center">
                    <PlayBadge className="h-12 w-12" />
                  </span>
                </span>
                <span className="block p-4">
                  <span className="text-base font-semibold leading-snug line-clamp-2">{video.title || "Untitled Video"}</span>
                  {video.description && <span className="mt-1 text-sm opacity-80 line-clamp-2">{video.description}</span>}
                </span>
              </button>
            );
          })}
        </div>

      ) : (

        /* DESKTOP LAYOUT */
        <div className="relative w-full h-screen overflow-hidden">
          {cards.map((card) => {

            let scale = card.baseScale;
            let zIndex = 1;
            let opacity = 1;
            let blur = 0;

            if (selectedId === null && active) {

              const d = Math.hypot(
                card.x - active.x,
                card.y - active.y
              );

              if (card.id === activeId) {
                scale = HOVER_MAIN;
                zIndex = 6000;
                opacity = 1;
              }
              else if (d < R1) {
                scale = HOVER_R1;
                zIndex = 4000;
              }
              else if (d < R2) {
                scale = HOVER_R2;
                zIndex = 2500;
              }
              else if (d < R3) {
                scale = HOVER_R3;
              }
              else if (d < R4) {
                scale = HOVER_R4;
              }
              else {
                opacity = 0.4;
                blur = 1;
              }
            }

            // Enlarged cards near an edge slide inwards, so their title is never cut off
            scale = Math.min(scale, (viewport.width - SIDE_OFFSET * 2) / CARD_WIDTH);
            const halfW = (CARD_WIDTH * scale) / 2;
            const halfH = (CARD_HEIGHT * scale) / 2;
            const left = Math.max(SIDE_OFFSET / 2 + halfW, Math.min(card.x, viewport.width - SIDE_OFFSET - halfW));
            const top = Math.max(START_OFFSET_Y + halfH, Math.min(card.y, viewport.height - BOTTOM_OFFSET / 2 - halfH));

            return (
              <button
                key={card.id}
                type="button"
                aria-label={`Play ${card.title}`}
                onMouseEnter={() => setActiveId(card.id)}
                onMouseLeave={() => setActiveId(null)}
                onFocus={() => setActiveId(card.id)}
                onBlur={() => setActiveId(null)}
                onClick={() => setSelectedId(card.id)}
                style={{
                  left: `${left}px`,
                  top: `${top}px`,
                  transform: `translate(-50%, -50%) scale(${scale})`,
                  width: `${CARD_WIDTH}px`,
                  height: `${CARD_HEIGHT}px`,
                  zIndex,
                  opacity,
                  filter: `blur(${blur}px)`,
                }}
                className="group absolute cursor-pointer rounded-[24px] text-left transition-all duration-500"
              >
                <span className="relative block h-full w-full overflow-hidden rounded-[24px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xl">
                  <img src={card.thumbnail} alt="" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110" />
                  <span className="absolute inset-0 flex items-center justify-center bg-black/20 opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100">
                    <PlayBadge className="h-12 w-12" />
                  </span>
                  <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 to-transparent px-4 pt-6 pb-2 text-[10px] font-semibold leading-tight text-white opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100 [@media(hover:none)]:text-sm [@media(hover:none)]:opacity-100">
                    <span className="line-clamp-2">{card.title}</span>
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      )}

      {selectedId !== null && displayVideos[selectedId] && (
        <PlayerDialog video={displayVideos[selectedId]} onClose={closePlayer} />
      )}
    </div>
  );
}