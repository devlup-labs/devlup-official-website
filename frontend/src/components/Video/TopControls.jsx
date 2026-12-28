import { useContext, useEffect, useState } from "react";
import SearchBar from "./SearchBar";
import FilterButton from "./FilterButton";
import { ThemeContext } from "../../App";

/** Search and filter controls that sit in the header of the Blog, Team and Videos pages. */
export default function TopControls({
  searchTerm = "",
  setSearchTerm = () => { },
  selectedTags = [],
  setSelectedTags = () => { },
  tags = [],
  placeholder,
  onSearchSubmit,
  status = "",
  children,
}) {
  const {
    hamburgerOpen, setHamburgerOpen,
    searchOpen, setSearchOpen,
    filterOpen, setFilterOpen,
  } = useContext(ThemeContext);

  // The header reads these flags, so leave them closed for the next page
  useEffect(() => () => {
    setSearchOpen(false);
    setFilterOpen(false);
  }, [setSearchOpen, setFilterOpen]);

  // Step aside once the footer reaches the header, where these controls have nothing to act on
  const [isOverFooter, setIsOverFooter] = useState(false);
  useEffect(() => {
    const footer = document.querySelector("footer");
    if (!footer) return undefined;
    const observer = new IntersectionObserver(([entry]) => setIsOverFooter(entry.isIntersecting), { rootMargin: "0px 0px -90% 0px" });
    observer.observe(footer);
    return () => observer.disconnect();
  }, []);

  // Below this width the header only has room for one open control
  const oneAtATime = () => window.innerWidth < 1280;

  const handleSetSearchOpen = (val) => {
    setSearchOpen(val);
    if (val) setHamburgerOpen(false);
    if (val && oneAtATime()) setFilterOpen(false);
  };

  const handleSetFilterOpen = (val) => {
    setFilterOpen(val);
    if (val) setHamburgerOpen(false);
    if (val && oneAtATime()) setSearchOpen(false);
  };

  return (
    <div className={`fixed inset-x-0 top-0 z-[1001] flex h-[88px] items-center justify-center pointer-events-none md:max-xl:justify-start md:max-xl:pl-[244px] ${hamburgerOpen ? "max-md:hidden" : ""} ${isOverFooter ? "invisible" : ""}`}>
      <div className="relative flex items-center gap-3">
        <SearchBar
          searchOpen={searchOpen}
          setSearchOpen={handleSetSearchOpen}
          searchTerm={searchTerm}
          setSearchTerm={setSearchTerm}
          placeholder={placeholder}
          onSubmit={onSearchSubmit}
        />
        {/* On phones an open search needs the full row */}
        <div className={searchOpen ? "max-md:hidden" : ""}>
          <FilterButton
            filterOpen={filterOpen}
            setFilterOpen={handleSetFilterOpen}
            selectedTags={selectedTags}
            setSelectedTags={setSelectedTags}
            tags={tags}
            compact={searchOpen}
          />
        </div>

        {children}

        <p role="status" className={status ? "absolute left-1/2 top-full mt-2 -translate-x-1/2 rounded-full bg-[var(--bg-surface)] px-4 py-1.5 text-sm whitespace-nowrap text-[var(--text-primary)] shadow-lg" : "sr-only"}>
          {status}
        </p>
      </div>
    </div>
  );
}
