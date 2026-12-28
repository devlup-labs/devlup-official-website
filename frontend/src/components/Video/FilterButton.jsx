import { FaTags } from "react-icons/fa";

export default function FilterButton({
  filterOpen,
  setFilterOpen,
  selectedTags = [],
  setSelectedTags = () => { },
  tags = [],
  compact = false,
}) {
  const toggleTag = (tag) =>
    setSelectedTags(
      selectedTags.includes(tag)
        ? selectedTags.filter((t) => t !== tag)
        : [...selectedTags, tag]
    );

  return (
    <div className="z-[2000]" onClick={(e) => e.stopPropagation()}>
      <div className={`flex items-center rounded-full border border-white/10 bg-[var(--bg-muted)] pointer-events-auto ${filterOpen ? "lg:pr-3" : ""}`}>
        <button
          type="button"
          aria-label={selectedTags.length > 0 ? `Filters, ${selectedTags.length} active` : "Filters"}
          aria-expanded={filterOpen}
          onClick={() => setFilterOpen(!filterOpen)}
          className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white cursor-pointer md:w-auto md:px-4"
        >
          <FaTags size={16} aria-hidden="true" />
          <span className="ml-2 hidden text-sm font-medium md:block">Filters</span>
          {selectedTags.length > 0 && (
            <span aria-hidden="true" className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1 text-xs font-bold text-slate-900 md:static md:ml-2">
              {selectedTags.length}
            </span>
          )}
        </button>

        {/* A wrapping panel under the header on small screens, an inline strip on desktop */}
        <div
          className={`flex items-center gap-2 transition-[max-width,opacity] duration-500 ease-in-out max-lg:fixed max-lg:inset-x-4 max-lg:top-[88px] max-lg:max-h-[50vh] max-lg:flex-wrap max-lg:justify-center max-lg:overflow-y-auto max-lg:rounded-2xl max-lg:border max-lg:border-white/10 max-lg:bg-[var(--bg-muted)] max-lg:p-4 max-lg:shadow-2xl lg:overflow-x-auto card-scrollbar ${filterOpen ? `opacity-100 lg:ml-2 ${compact ? "lg:max-w-[min(520px,calc(100vw-920px))]" : "lg:max-w-[min(700px,calc(100vw-660px))]"}` : "invisible opacity-0 lg:max-w-0"}`}
        >
          {tags.map((tag) => (
            <button
              key={tag}
              type="button"
              aria-pressed={selectedTags.includes(tag)}
              onClick={() => toggleTag(tag)}
              className={`shrink-0 rounded-full px-3 text-sm whitespace-nowrap text-white transition-colors cursor-pointer max-lg:min-h-11 max-lg:border max-lg:border-white/20 lg:min-h-8 ${selectedTags.includes(tag) ? "bg-white/30 font-semibold" : "hover:bg-white/10"}`}
            >
              {tag}
            </button>
          ))}

          {selectedTags.length > 0 && (
            <button
              type="button"
              onClick={() => setSelectedTags([])}
              className="shrink-0 rounded-full px-3 text-sm font-semibold whitespace-nowrap text-white underline underline-offset-4 cursor-pointer max-lg:min-h-11 lg:min-h-8"
            >
              Clear all
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
