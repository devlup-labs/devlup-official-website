import { useContext, useEffect } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { FiArrowUpRight } from "react-icons/fi";
import { ThemeContext } from "../App";
import { SHOW_PODCASTS } from "../config/features";
import { PROJECTS_URL } from "../config/links";

// Desktop links are always on show, and step aside while search or filters need the space
const NAV_OPEN = "max-w-[640px] opacity-100";
const NAV_CLOSED = "max-w-0 opacity-0 invisible";
const DESKTOP_NAV = {
  menu: { nav: NAV_OPEN, toggle: "lg:hidden" },
  idle: { nav: `${NAV_CLOSED} lg:max-w-[640px] lg:opacity-100 lg:visible`, toggle: "lg:hidden" },
  searching: { nav: `${NAV_CLOSED} xl:max-w-[640px] xl:opacity-100 xl:visible`, toggle: "xl:hidden" },
  filtering: { nav: NAV_CLOSED, toggle: "" },
};

export default function HeaderComponent({ onClose }) {
  const { isDarkMode, toggleTheme, hamburgerOpen, setHamburgerOpen, searchOpen, setSearchOpen, filterOpen, setFilterOpen } = useContext(ThemeContext);
  const { pathname } = useLocation();

  const navItems = [
    { name: "Blog", path: "/blog" },
    { name: "Team", path: "/team" },
    ...(SHOW_PODCASTS ? [{ name: "Podcasts", path: "/podcast" }] : []),
    { name: "Videos", path: "/video" },
    { name: "Timeline", path: "/timeline" },
    { name: "Projects", path: PROJECTS_URL },
  ];

  useEffect(() => {
    document.body.style.overflow = "auto";
    return () => { document.body.style.overflow = "auto"; };
  }, []);

  const pageName = navItems.find((item) => item.path === pathname)?.name;
  useEffect(() => {
    document.title = pageName ? `${pageName} | DevlUp Labs` : "DevlUp Labs";
    return () => { document.title = "DevlUp Labs"; };
  }, [pageName]);

  useEffect(() => {
    if (!hamburgerOpen) return undefined;
    const onKeyDown = (e) => { if (e.key === "Escape") setHamburgerOpen(false); };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [hamburgerOpen, setHamburgerOpen]);

  const desktopNav = DESKTOP_NAV[hamburgerOpen ? "menu" : filterOpen ? "filtering" : searchOpen ? "searching" : "idle"];
  const themeLabel = isDarkMode ? "Switch to light theme" : "Switch to dark theme";

  const handleHamburgerClick = () => {
    const newState = !hamburgerOpen;
    setHamburgerOpen(newState);
    if (newState) { if (searchOpen) setSearchOpen(false); if (filterOpen) setFilterOpen(false); }
  };

  const handleLogoClick = () => { if (onClose) onClose(); };

  return (
    <>
      <header className={`fixed top-0 left-0 w-full z-[1000] transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] bg-transparent`}>
        <div className="flex items-center px-6 py-4">
          {onClose ? (
            <button type="button" aria-label="DevlUp Labs, back to intro" onClick={handleLogoClick} className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl flex items-center justify-center md:justify-start gap-0 md:gap-3 p-0 md:px-6 md:py-2 w-14 h-14 md:w-auto md:h-auto transition hover:scale-110 cursor-pointer">
              <img src="/favicon.png" alt="" className="w-10 h-10 object-contain" />
              <span className="text-[var(--text-primary)] text-lg font-semibold hidden md:inline">DevlUp Labs</span>
            </button>
          ) : (
            <Link to="/" aria-label="DevlUp Labs home" className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl flex items-center justify-center md:justify-start gap-0 md:gap-3 p-0 md:px-6 md:py-2 w-14 h-14 md:w-auto md:h-auto transition hover:scale-110 cursor-pointer"><img src="/favicon.png" alt="" className="w-10 h-10 object-contain" /><span className="text-[var(--text-primary)] text-lg font-semibold hidden md:inline">DevlUp Labs</span></Link>
          )}

          <div className="flex items-center ml-auto">
            <div className="hidden md:block">
              <nav aria-label="Main" className={`flex h-14 items-center gap-0 overflow-hidden rounded-xl bg-[var(--bg-surface)] px-2 transition-all duration-300 ease-out ${desktopNav.nav}`}>
                {navItems.map((item) => (
                  item.path && item.path.startsWith("http") ? (
                    <a key={item.name} href={item.path} target="_blank" rel="noopener noreferrer" onClick={() => setHamburgerOpen(false)} className="flex h-11 items-center gap-1 rounded-lg px-4 text-[var(--text-primary)] whitespace-nowrap transition hover:bg-sky-400/15 focus-visible:-outline-offset-2">{item.name}<FiArrowUpRight aria-hidden="true" className="h-4 w-4 opacity-70" /><span className="sr-only">(opens in a new tab)</span></a>
                  ) : (
                    <NavLink key={item.name} to={item.path} onClick={() => setHamburgerOpen(false)} className={({ isActive }) => `flex h-11 items-center rounded-lg px-4 text-[var(--text-primary)] whitespace-nowrap underline-offset-8 transition hover:bg-sky-400/15 focus-visible:-outline-offset-2 ${isActive ? "font-semibold underline decoration-2 decoration-sky-400" : ""}`}>{item.name}</NavLink>
                  )
                ))}

                <button type="button" aria-label={themeLabel} title={themeLabel} onClick={toggleTheme} className="h-11 w-11 shrink-0 rounded-lg flex items-center justify-center cursor-pointer transition hover:bg-sky-400/15 focus-visible:-outline-offset-2">
                  {isDarkMode ? (
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 text-[var(--text-primary)]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><circle cx="12" cy="12" r="5" /><line x1="12" y1="1" x2="12" y2="3" /><line x1="12" y1="21" x2="12" y2="23" /><line x1="4.22" y1="4.22" x2="5.64" y2="5.64" /><line x1="18.36" y1="18.36" x2="19.78" y2="19.78" /><line x1="1" y1="12" x2="3" y2="12" /><line x1="21" y1="12" x2="23" y2="12" /><line x1="4.22" y1="19.78" x2="5.64" y2="18.36" /><line x1="18.36" y1="5.64" x2="19.78" y2="4.22" /></svg>
                  ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 text-[var(--text-primary)]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" /></svg>
                  )}
                </button>
              </nav>
            </div>

            <button type="button" onClick={handleHamburgerClick} aria-label={hamburgerOpen ? "Close menu" : "Open menu"} aria-expanded={hamburgerOpen} className={`hidden md:flex ${desktopNav.toggle} relative ml-2 h-14 w-14 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] transition hover:scale-110 cursor-pointer`}>
              <span className="pointer-events-none flex flex-col gap-1.5">
                <span className={`block h-0.5 w-6 bg-[var(--text-primary)] transition-transform duration-200 ${hamburgerOpen ? "rotate-45 translate-y-2" : "rotate-0 translate-y-0"}`} />
                <span className={`block h-0.5 w-6 bg-[var(--text-primary)] transition-opacity duration-200 ${hamburgerOpen ? "opacity-0" : "opacity-100"}`} />
                <span className={`block h-0.5 w-6 bg-[var(--text-primary)] transition-transform duration-200 ${hamburgerOpen ? "-rotate-45 -translate-y-2" : "rotate-0 translate-y-0"}`} />
              </span>
            </button>

            <button type="button" onClick={handleHamburgerClick} aria-label={hamburgerOpen ? "Close menu" : "Open menu"} aria-expanded={hamburgerOpen} className="md:hidden flex h-14 w-14 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] z-50 transition hover:scale-110 cursor-pointer">
              <span className="pointer-events-none flex flex-col gap-1.5">
                <span className={`block h-0.5 w-6 bg-[var(--text-primary)] transition-transform duration-200 ${hamburgerOpen ? "rotate-45 translate-y-2" : "rotate-0 translate-y-0"}`} />
                <span className={`block h-0.5 w-6 bg-[var(--text-primary)] transition-opacity duration-200 ${hamburgerOpen ? "opacity-0" : "opacity-100"}`} />
                <span className={`block h-0.5 w-6 bg-[var(--text-primary)] transition-transform duration-200 ${hamburgerOpen ? "-rotate-45 -translate-y-2" : "rotate-0 translate-y-0"}`} />
              </span>
            </button>

          </div>
        </div>
      </header>

      <div className={`fixed top-0 left-0 right-0 bottom-0 z-40 md:hidden bg-black/40 backdrop-blur-2xl flex flex-col items-center justify-center space-y-4 text-2xl font-semibold text-white transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] transform-gpu ${hamburgerOpen ? "opacity-100 translate-y-0 pointer-events-auto" : "invisible opacity-0 -translate-y-4 pointer-events-none"}`}>
        {navItems.map((item) => (
          item.path && item.path.startsWith("http") ? (
            <a key={item.name} href={item.path} target="_blank" rel="noopener noreferrer" onClick={() => setHamburgerOpen(false)} className={`min-w-[220px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-6 py-3 text-center text-[var(--text-primary)] transition-all duration-500 transform-gpu ${hamburgerOpen ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"}`}>{item.name}<FiArrowUpRight aria-hidden="true" className="ml-1 inline h-5 w-5 opacity-70" /><span className="sr-only">(opens in a new tab)</span></a>
          ) : (
            <Link key={item.name} to={item.path} onClick={() => setHamburgerOpen(false)} className={`min-w-[220px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-6 py-3 text-center text-[var(--text-primary)] transition-all duration-500 transform-gpu ${hamburgerOpen ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"}`}>{item.name}</Link>
          )
        ))}

        <button type="button" aria-label={themeLabel} onClick={toggleTheme} className={`mt-6 h-12 w-12 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center justify-center transition-all duration-500 transform-gpu ${hamburgerOpen ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"}`}>
          {isDarkMode ? (
            <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 text-[var(--text-primary)]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><circle cx="12" cy="12" r="5" /><line x1="12" y1="1" x2="12" y2="3" /><line x1="12" y1="21" x2="12" y2="23" /><line x1="4.22" y1="4.22" x2="5.64" y2="5.64" /><line x1="18.36" y1="18.36" x2="19.78" y2="19.78" /><line x1="1" y1="12" x2="3" y2="12" /><line x1="21" y1="12" x2="23" y2="12" /><line x1="4.22" y1="19.78" x2="5.64" y2="18.36" /><line x1="18.36" y1="5.64" x2="19.78" y2="4.22" /></svg>
          ) : (
            <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 text-[var(--text-primary)]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" /></svg>
          )}
        </button>
      </div>
    </>
  );
}
