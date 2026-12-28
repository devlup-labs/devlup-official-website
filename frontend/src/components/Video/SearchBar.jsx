import { useEffect, useRef } from "react";
import { CiSearch } from "react-icons/ci";

export default function SearchBar({
  searchOpen,
  setSearchOpen,
  searchTerm = "",
  setSearchTerm = () => { },
  placeholder = "Search...",
  onSubmit,
}) {
  const inputRef = useRef(null);

  useEffect(() => {
    if (searchOpen) inputRef.current?.focus();
  }, [searchOpen]);

  const handleKeyDown = (e) => {
    if (e.key === "Enter") onSubmit?.();
    if (e.key === "Escape") setSearchOpen(false);
  };

  return (
    <div
      className={`relative z-[2000] flex h-11 items-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-muted)] pointer-events-auto transition-all duration-500 ease-out has-[input:focus-visible]:outline-3 has-[input:focus-visible]:outline-sky-400 ${searchOpen ? "w-[calc(100vw-184px)] pr-4 md:w-[300px]" : "w-11"}`}
      onClick={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        aria-label={searchOpen ? "Close search" : "Open search"}
        aria-expanded={searchOpen}
        onClick={() => setSearchOpen(!searchOpen)}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white cursor-pointer"
      >
        <CiSearch size={20} aria-hidden="true" />
        {!searchOpen && searchTerm && (
          <span aria-hidden="true" className="absolute right-0 top-0 h-3 w-3 rounded-full border-2 border-[var(--bg-muted)] bg-white" />
        )}
      </button>

      <input
        ref={inputRef}
        type="text"
        aria-label={placeholder.replace(/\.+$/, "")}
        placeholder={placeholder}
        value={searchTerm}
        tabIndex={searchOpen ? 0 : -1}
        onChange={(e) => setSearchTerm(e.target.value)}
        onKeyDown={handleKeyDown}
        autoComplete="off"
        className={`min-w-0 border-none bg-transparent text-base text-white outline-none focus-visible:shadow-none transition-all duration-300 placeholder:text-white/75 md:text-sm ${searchOpen ? "w-full opacity-100" : "w-0 opacity-0"}`}
      />
    </div>
  );
}
