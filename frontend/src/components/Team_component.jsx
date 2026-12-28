import React, { useEffect, useMemo, useRef, useState, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faGithub, faLinkedin } from '@fortawesome/free-brands-svg-icons';
import { faEnvelope } from '@fortawesome/free-regular-svg-icons';
import { getTeam } from "../api/services";
import { User } from "lucide-react";
import { ThemeContext } from "../App";
import LoadState from "./LoadState";
import TopControls from "./Video/TopControls";

const Tile = React.memo(({ tile, TILE_SIZE, openTile, tileRefs, isActive, isDimmed, focusProgress }) => {
  const navigate = useNavigate();
  const { isDarkMode } = useContext(ThemeContext);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [profileImageLoaded, setProfileImageLoaded] = useState(false);
  const [profileImageError, setProfileImageError] = useState(false);
  const showProfileUI = isActive && focusProgress > 0.8;
  const handleViewProfile = (e) => { e.stopPropagation(); navigate(`/portfolio/${tile.memberId}`); };

  const getInitials = (name = "") =>
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join("") || "?";

  const hasValidImage = Boolean(tile.profileImage) && !imageError;
  const hasValidProfileImage = Boolean(tile.profileImage) && !profileImageError;

  const getBorderColor = (designation = "") => {
    const role = designation.toLowerCase();
    if (role.includes("core")) return "#3ba8f6";
    if (role.includes("coordinator")) return "#bcb613";
    if (role.includes("mentor")) return "#3db910";
    if (role.includes("alumni")) return "#f5690b";
    return "#E5E7EB";
  };

  return (
    <div ref={(el) => (tileRefs.current[tile.id] = el)} className={`absolute top-0 left-0 [will-change:transform] transition-opacity duration-300 ${isActive ? 'z-[5000]' : 'z-1'} ${isDimmed ? 'opacity-20' : ''}`}>
      <div
        {...(tile.isEmpty ? { "aria-hidden": true } : {
          role: "button",
          tabIndex: 0,
          "aria-expanded": isActive,
          "aria-label": [tile.name, tile.designation].filter(Boolean).join(", "),
          onKeyDown: (e) => {
            if (e.target !== e.currentTarget || (e.key !== "Enter" && e.key !== " ")) return;
            e.preventDefault();
            openTile(tile.id);
          },
        })}
        onClick={(e) => { e.stopPropagation(); if (!tile.isEmpty) openTile(tile.id); }}
        className={`relative flex flex-col items-center justify-center transition-colors duration-500 ${tile.isEmpty ? '' : 'cursor-pointer'} ${isActive ? "rounded-full" : "rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] backdrop-blur-md"}`} style={{ width: TILE_SIZE, height: TILE_SIZE, backfaceVisibility: "hidden", border: `3px solid ${tile.isEmpty ? "#E5E7EB" : getBorderColor(tile.designation)}`, boxShadow: tile.isEmpty ? "none" : `0 0 10px ${getBorderColor(tile.designation)}80` }}>

        <div className={`absolute inset-0 rounded-full overflow-hidden transition-opacity duration-500 ${isActive ? 'opacity-0' : 'opacity-100'}`}>
          {tile.isEmpty ? (
            <div className={`w-full h-full flex items-center justify-center transition-colors duration-500 ${isDarkMode ? "bg-slate-800/70 text-slate-400" : "bg-slate-200/80 text-slate-500"}`}>
              <User size={TILE_SIZE * 0.42} strokeWidth={1.5} />
            </div>
          ) : hasValidImage ? (
            <>
              {!imageLoaded && (<div className={`w-full h-full flex items-center justify-center ${isDarkMode ? "bg-slate-800" : "bg-slate-200"}`}><div className={`animate-spin rounded-full h-6 w-6 border-b-2 ${isDarkMode ? "border-white" : "border-slate-700"}`}></div></div>)}
              <img src={tile.profileImage} alt="" className="w-full h-full object-cover" onLoad={() => setImageLoaded(true)} onError={() => { setImageError(true); setImageLoaded(true); }} />
              <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/60 to-transparent px-6 pt-7 pb-3 text-center text-xs font-semibold leading-tight text-white md:pb-4 md:text-sm"><span className="line-clamp-2">{tile.name}</span></span>
            </>
          ) : (
            <div className={`w-full h-full flex flex-col items-center justify-center font-bold select-none px-1 text-center transition-colors duration-500 ${isDarkMode ? "bg-slate-900 text-sky-300" : "bg-slate-100 text-slate-900"}`}>
              <span className="text-xl md:text-2xl tracking-wide">{getInitials(tile.name)}</span>
              <span className={`text-xs md:text-sm font-medium leading-tight line-clamp-2 w-full px-2 mt-0.5 ${isDarkMode ? "text-white/90" : "text-slate-700"}`}>{tile.name}</span>
            </div>
          )}
        </div>

        {isActive && !tile.isEmpty && (
          <div className="absolute flex flex-col items-center justify-center rounded-full shadow-2xl border bg-[var(--bg-surface)] cursor-default" onClick={(e) => e.stopPropagation()} style={{ width: window.innerWidth < 768 ? '320px' : '420px', height: window.innerWidth < 768 ? '320px' : '420px', transform: `scale(${focusProgress})`, opacity: focusProgress, border: `3px solid ${tile.isEmpty ? "#E5E7EB" : getBorderColor(tile.designation)}` }}>
            {showProfileUI && (
              <div className="flex flex-col items-center w-full px-8 animate-in fade-in zoom-in duration-300">
                <div className="flex flex-row items-center gap-4 mb-4 w-full">
                  <div className="w-24 h-24 md:w-32 md:h-32 rounded-full border-2 border-white/40 overflow-hidden shadow-lg shrink-0 self-start">
                    {hasValidProfileImage ? (
                      <>
                        {!profileImageLoaded && (<div className="w-full h-full flex items-center justify-center bg-gray-700"><div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div></div>)}
                        <img src={tile.profileImage} alt="" className="w-full h-full object-cover" onLoad={() => setProfileImageLoaded(true)} onError={() => { setProfileImageError(true); setProfileImageLoaded(true); }} />
                      </>
                    ) : (
                      <div className={`w-full h-full flex items-center justify-center font-bold text-3xl select-none transition-colors duration-500 ${isDarkMode ? "bg-slate-900 text-sky-300" : "bg-slate-100 text-slate-900"}`}>
                        {getInitials(tile.name)}
                      </div>
                    )}
                  </div>
                  <div className="flex flex-col pt-1">
                    <h2 className="text-xl md:text-2xl font-black uppercase leading-tight">{tile.name}</h2>
                    <p className="text-sm font-semibold opacity-85">{tile.designation}</p>
                    <div className="flex -ml-2 mt-1 text-xl">
                      {[
                        { name: "GitHub", href: tile.github, icon: faGithub },
                        { name: "Email", href: tile.email && `mailto:${tile.email}`, icon: faEnvelope },
                        { name: "LinkedIn", href: tile.linkedin, icon: faLinkedin },
                      ].filter((link) => link.href).map((link) => (
                        <a key={link.name} href={link.href} target="_blank" rel="noreferrer" aria-label={`${tile.name}, ${link.name}`} onClick={(e) => e.stopPropagation()} className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-sky-400/15"><FontAwesomeIcon icon={link.icon} /></a>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="border-t border-current/20 pt-2 w-full text-center"><span className="text-xs font-semibold opacity-80">{tile.tag}</span><p className="text-xs md:text-sm leading-snug mt-1 line-clamp-2 md:line-clamp-3 px-4">{tile.bio}</p></div>
                <button type="button" onClick={handleViewProfile} className="mt-3 min-h-11 px-6 cursor-pointer bg-[var(--bg-action)] text-[var(--text-on-action)] text-sm font-bold rounded-full transition hover:scale-105">View profile</button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
});

function TeamComponent() {
  const [members, setMembers] = useState([]);
  const [status, setStatus] = useState("loading"); // loading | ready | error
  const [attempt, setAttempt] = useState(0);
  const [rotation, setRotation] = useState(0);
  const [activeTile, setActiveTile] = useState(null);
  const [focusProgress, setFocusProgress] = useState(0);

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedTags, setSelectedTags] = useState([]);
  const { setSearchOpen, setFilterOpen } = useContext(ThemeContext);

  const [isMobile, setIsMobile] = useState(typeof window !== "undefined" && window.innerWidth < 768);

  useEffect(() => { const handleResize = () => setIsMobile(window.innerWidth < 768); window.addEventListener("resize", handleResize); return () => window.removeEventListener("resize", handleResize); }, []);
  const tileRefs = useRef({});
  const sectionRef = useRef(null);
  const rotationRef = useRef(0);
  const initialRotationRef = useRef(0);
  const scrollBaseRotationRef = useRef(0);
  const horizontalOffsetRef = useRef(0);
  const touchStartRef = useRef(0);
  const isTouchingRef = useRef(false);
  const MAX_SCROLL_ROTATION = 360;

  useEffect(() => { getTeam().then(res => { const formatted = res.data.data.map(item => ({ memberId: item.member_id, name: item.member_name, profileImage: item.member_image, rollNumber: item.member_roll_number, designation: item.member_designation, tag: item.member_tag, bio: item.member_about, github: item.member_github_id, linkedin: item.member_linkedin, email: item.member_email })); setMembers(formatted); setStatus("ready"); }).catch(err => { console.error("API error:", err); setStatus("error"); }); }, [attempt]);

  const HORIZONTAL_WHEEL_FACTOR = isMobile ? 0.25 : 0.35;
  const HORIZONTAL_TOUCH_FACTOR = isMobile ? 0.8 : 1;
  const ROWS = 4;
  const COLS = Math.max(14, Math.ceil(members.length / ROWS));
  const TILE_SIZE = isMobile ? 120 : 160;
  const TILE_GAP = isMobile ? 20 : 30;
  const RADIUS = isMobile ? 320 : 700;
  const SPLIT_SHIFT = isMobile ? 200 : 400;

  const openTile = (id) => {
    setSearchOpen(false);
    setFilterOpen(false);
    if (activeTile === id) { closeCurrent(); return; }
    if (activeTile) { closeCurrent(() => triggerOpen(id)); }
    else { triggerOpen(id); }
  };

  const closeCurrent = (callback) => {
    const startTime = performance.now();
    const startVal = focusProgress;
    const run = (time) => {
      const t = Math.min((time - startTime) / 400, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      setFocusProgress(startVal * (1 - eased));
      if (t < 1) requestAnimationFrame(run);
      else { setActiveTile(null); if (callback) callback(); }
    };
    requestAnimationFrame(run);
  };

  const triggerOpen = (id) => { setActiveTile(id); animateToCenter(id); };

  const animateToCenter = (id) => {
    const [row, index] = id.split("-").map(Number);
    const angleStep = 360 / COLS;
    const offset = row % 2 ? angleStep / 2 : 0;
    const targetPosAngle = (index * angleStep + offset);
    const combinedAngle = (targetPosAngle + rotationRef.current) % 360;
    let delta = ((combinedAngle + 540) % 360) - 180;

    const startRot = rotationRef.current;
    const startTime = performance.now();
    const run = (time) => {
      const t = Math.min((time - startTime) / 600, 1);
      const eased = 1 - Math.pow(1 - t, 4);
      rotationRef.current = startRot - delta * eased;
      setRotation(rotationRef.current);
      setFocusProgress(eased);
      if (t < 1) requestAnimationFrame(run);
    };
    requestAnimationFrame(run);
  };

  const snapToMember = (id) => {
    const [row, index] = id.split("-").map(Number);
    const angleStep = 360 / COLS;
    const offset = row % 2 ? angleStep / 2 : 0;
    const targetPosAngle = (index * angleStep + offset);
    const currentRot = scrollBaseRotationRef.current + horizontalOffsetRef.current;

    let delta = (-targetPosAngle - currentRot) % 360;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;

    const startOffset = horizontalOffsetRef.current;
    const startTime = performance.now();
    const run = (time) => {
      const t = Math.min((time - startTime) / 800, 1);
      const eased = 1 - Math.pow(1 - t, 4);
      horizontalOffsetRef.current = startOffset + (delta * eased);
      rotationRef.current = scrollBaseRotationRef.current + horizontalOffsetRef.current;
      setRotation(rotationRef.current);
      if (t < 1) requestAnimationFrame(run);
    };
    requestAnimationFrame(run);
  };

  useEffect(() => {
    if (!activeTile) return undefined;
    const onKeyDown = (e) => { if (e.key === "Escape") closeCurrent(); };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  useEffect(() => {
    const applyRotation = () => { rotationRef.current = scrollBaseRotationRef.current + horizontalOffsetRef.current; setRotation(rotationRef.current); };

    const onScroll = () => {
      if (activeTile) return;
      const sectionEl = sectionRef.current; if (!sectionEl) return;
      const totalScrollable = sectionEl.offsetHeight - window.innerHeight; if (totalScrollable <= 0) return;
      const rect = sectionEl.getBoundingClientRect();
      const passed = Math.max(0, Math.min(totalScrollable, -rect.top));
      const progress = passed / totalScrollable;
      const extraRotation = progress * MAX_SCROLL_ROTATION;
      scrollBaseRotationRef.current = initialRotationRef.current - extraRotation;
      applyRotation();
    };

    const onWheel = (e) => {
      if (activeTile) return;
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      const rect = sectionRef.current?.getBoundingClientRect();
      const inView = !!rect && rect.bottom > 0 && rect.top < window.innerHeight;
      if (!inView) return;
      horizontalOffsetRef.current -= e.deltaX * HORIZONTAL_WHEEL_FACTOR;
      applyRotation();
    };

    const onTouchStart = (e) => { if (!sectionRef.current) return; const rect = sectionRef.current.getBoundingClientRect(); const inView = rect.bottom > 0 && rect.top < window.innerHeight; if (!inView) return; isTouchingRef.current = true; touchStartRef.current = e.touches[0].clientX; };
    const onTouchMove = (e) => { if (activeTile || !isTouchingRef.current) return; const currentX = e.touches[0].clientX; const delta = (touchStartRef.current - currentX) * HORIZONTAL_TOUCH_FACTOR; touchStartRef.current = currentX; horizontalOffsetRef.current -= delta; applyRotation(); };
    const onTouchEnd = () => { isTouchingRef.current = false; };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    window.addEventListener("touchcancel", onTouchEnd, { passive: true });
    onScroll();

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("touchcancel", onTouchEnd);
    };
  }, [activeTile, HORIZONTAL_TOUCH_FACTOR, HORIZONTAL_WHEEL_FACTOR]);

  const filteredMembers = useMemo(() => members.filter((m) => {
    let tags = m.designation || m.tag || "";
    if (typeof tags === "string") tags = [tags.trim().toLowerCase()];
    return selectedTags.length === 0 || tags.some((tag) => selectedTags.includes(tag));
  }), [members, selectedTags]);

  const allTags = useMemo(() => {
    const tagSet = new Set();
    members.forEach((m) => { if (m.designation) tagSet.add(m.designation.trim().toLowerCase()); else if (m.tag) tagSet.add(m.tag.trim().toLowerCase()); });
    return Array.from(tagSet);
  }, [members]);

  const tilesData = useMemo(() => {
    const out = [];
    const angleStep = 360 / COLS;
    const ACTIVE_COLS = Math.min(COLS, Math.max(4, Math.ceil(filteredMembers.length / ROWS)));
    const ACTIVE_TOTAL = ROWS * ACTIVE_COLS;
    const startIndex = Math.max(0, Math.floor((ACTIVE_TOTAL - filteredMembers.length) / 2));
    let activeCounter = 0;

    for (let row = 0; row < ROWS; row++) {
      for (let i = 0; i < COLS; i++) {
        let member = null;
        if (i < ACTIVE_COLS) {
          if (activeCounter >= startIndex && activeCounter < startIndex + filteredMembers.length) {
            member = filteredMembers[activeCounter - startIndex];
          }
          activeCounter++;
        }
        out.push({ id: `${row}-${i}`, ...(member || {}), isEmpty: !member, baseAngle: i * angleStep + (row % 2 ? angleStep / 2 : 0), row });
      }
    }
    return out;
  }, [filteredMembers, COLS]);

  const query = searchTerm.trim().toLowerCase();
  const matches = useMemo(
    () => (query ? tilesData.filter((t) => !t.isEmpty && t.name?.toLowerCase().includes(query)) : []),
    [tilesData, query]
  );
  const matchIds = useMemo(() => new Set(matches.map((t) => t.id)), [matches]);
  const firstMatchId = matches[0]?.id;

  // Bring the first match round to the front shortly after typing stops
  useEffect(() => {
    if (!firstMatchId) return undefined;
    const timer = setTimeout(() => snapToMember(firstMatchId), 300);
    return () => clearTimeout(timer);
    // snapToMember only reads refs, so it doesn't need to re-run this
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [firstMatchId]);

  let searchStatus = "";
  if (query && status === "ready") {
    searchStatus = matches.length === 0
      ? `No one matches "${searchTerm.trim()}"`
      : `${matches.length} ${matches.length === 1 ? "person" : "people"} found`;
  }

  useEffect(() => {
    if (members.length === 0) return;
    const FRONT_COLS = Math.floor(COLS / 2);
    const angleStep = 360 / COLS;
    const TOTAL_VISIBLE = ROWS * FRONT_COLS;
    const startIndex = Math.floor((TOTAL_VISIBLE - members.length) / 2);
    const firstVisibleIndex = startIndex;
    const row = Math.floor(firstVisibleIndex / FRONT_COLS);
    const colInFront = firstVisibleIndex % FRONT_COLS;
    const actualCol = colInFront;
    const offset = row % 2 ? angleStep / 2 : 0;
    const targetAngle = actualCol * angleStep + offset;
    const newRotation = -targetAngle;
    initialRotationRef.current = newRotation;
    scrollBaseRotationRef.current = newRotation;
    rotationRef.current = scrollBaseRotationRef.current + horizontalOffsetRef.current;
    setRotation(rotationRef.current);
  }, [members, COLS]);

  useEffect(() => {
    if (tilesData.length === 0) return;
    const angleStep = 360 / COLS;
    let activeAngle = null;
    if (activeTile) { const [r, idx] = activeTile.split("-").map(Number); activeAngle = idx * angleStep + (r % 2 ? angleStep / 2 : 0) + rotation; }

    tilesData.forEach((tile) => {
      const wrapper = tileRefs.current[tile.id];
      if (!wrapper) return;
      const inner = wrapper.firstChild;
      const angle = tile.baseAngle + rotation;
      const rad = (angle * Math.PI) / 180;
      const x = Math.sin(rad) * RADIUS;
      const z = Math.cos(rad) * RADIUS;
      const yBase = (tile.row - (ROWS - 1) / 2) * (TILE_SIZE + TILE_GAP);
      const verticalCurve = Math.cos(rad);
      const curvedY = yBase * (verticalCurve > 0 ? Math.sqrt(verticalCurve) : 0);
      let splitX = 0;
      if (activeAngle !== null && tile.id !== activeTile) { const d = ((angle - activeAngle + 540) % 360) - 180; splitX = (d < 0 ? -SPLIT_SHIFT : SPLIT_SHIFT) * focusProgress; }
      const isActive = tile.id === activeTile;
      const cx = isMobile ? window.innerWidth / 2 : window.innerWidth / 2 - 70;
      const cy = isMobile ? window.innerHeight / 2 : window.innerHeight / 2 + 10;
      let exX = 0, exY = 0, exZ = 0;
      if (isActive) { exX = -x * focusProgress; exY = -curvedY * focusProgress; exZ = (isMobile ? 280 : 600 - z) * focusProgress; }
      const baseScale = 0.5 + ((z + RADIUS) / (2 * RADIUS)) * 0.5;
      const opacity = isActive ? 1 : Math.max(0, 0.05 + ((z + RADIUS) / (RADIUS * 2)) * 0.95);
      wrapper.style.zIndex = isActive ? 5000 : Math.round(1000 + z);
      wrapper.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
      wrapper.style.display = (z > -200 || isActive) ? 'block' : 'none';
      inner.style.transform = `translate3d(${x + splitX + exX}px, ${curvedY + exY}px, ${z + exZ}px) rotateY(${angle}deg) translateX(-50%) translateY(-50%) scale(${baseScale})`;
      inner.style.opacity = opacity;
    });
  }, [rotation, activeTile, focusProgress, isMobile, tilesData]);

  if (status === "error") return (
    <LoadState title="The team didn't load" message="The site couldn't reach the server. Check your connection and try again." actionLabel="Try again" onAction={() => { setStatus("loading"); setAttempt((n) => n + 1); }} />
  );
  if (status === "loading") return <LoadState loading title="Loading the team" />;
  if (members.length === 0) return <LoadState title="No team members yet" message="The people behind DevlUp Labs will show up here." />;

  return (
    <section ref={sectionRef} className="relative h-[300vh]">
      <h1 className="sr-only">Team</h1>
      <TopControls
        searchTerm={searchTerm}
        setSearchTerm={setSearchTerm}
        selectedTags={selectedTags}
        setSelectedTags={setSelectedTags}
        tags={allTags}
        placeholder="Search team..."
        onSearchSubmit={() => firstMatchId && snapToMember(firstMatchId)}
        status={searchStatus}
      />

      <div className="sticky top-0 h-screen w-full text-[var(--text-primary)] overflow-clip [perspective:1200px]" onClick={() => activeTile && closeCurrent()}>
        {tilesData.map((tile) => (<Tile key={tile.id} tile={tile} TILE_SIZE={TILE_SIZE} openTile={openTile} tileRefs={tileRefs} isActive={activeTile === tile.id} isDimmed={query !== "" && !activeTile && !matchIds.has(tile.id)} focusProgress={focusProgress} />))}
      </div>
    </section>
  );
}

export default TeamComponent;
