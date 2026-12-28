import { useState, useMemo, useEffect, useContext } from "react";
import { ThemeContext } from "../App";
import TopControls from "./Video/TopControls.jsx";
import Cards from "./Video/Cards";
import LoadState from "./LoadState";
import { getVideos } from "../api/services.js";

export default function VideosComponent() {
  const { searchOpen } = useContext(ThemeContext);
  const [apiVideos, setApiVideos] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedTags, setSelectedTags] = useState([]);
  const [status, setStatus] = useState("loading"); // loading | ready | error
  const [attempt, setAttempt] = useState(0);

 useEffect(() => {
  getVideos()
    .then(res => {
      let data = res.data?.data || res.data;

      if (Array.isArray(data)) {
        const formatted = data.map(v => ({
          id: v.videoId || "",
          title: v.title || "Untitled Video",
          tag: (v.category || "general").toLowerCase(),
          description: v.description || ""
        }));

        setApiVideos(formatted);
      }
      setStatus("ready");
    })
    .catch(err => {
      console.error("Error fetching videos:", err);
      setStatus("error");
    });
}, [attempt]);

  const videoData = apiVideos;

  const tags = useMemo(() => {
    if (!Array.isArray(videoData)) return [];
    const uniqueTags = new Set();
    videoData.forEach((v) => { const tag = (v.tag || "general").toLowerCase().trim(); if (tag) uniqueTags.add(tag); });
    const tagArray = Array.from(uniqueTags);
    const filtered = tagArray.filter((t) => t !== "general");
    return ["general", ...filtered];
  }, [videoData]);

  const filteredVideoData = useMemo(() => {
    const searchLower = (searchTerm || "").toLowerCase();
    return videoData.filter((video) => {
      const title = (video.title || "").toLowerCase();
      const tag = (video.tag || "").toLowerCase();
      const matchSearch = title.includes(searchLower);
      const matchTag = selectedTags.length === 0 || selectedTags.includes(tag);
      return matchSearch && matchTag;
    });
  }, [videoData, searchTerm, selectedTags]);

  const suggestions = useMemo(() => {
    if (!searchTerm) return [];
    const searchLower = searchTerm.toLowerCase();
    return videoData
      .filter((v) => (v.title || "").toLowerCase().includes(searchLower) && v.title !== searchTerm)
      .slice(0, 5);
  }, [searchTerm, videoData]);

  return (
    <div className="min-h-screen w-full flex flex-col">
      <h1 className="sr-only">Videos</h1>
      <TopControls searchTerm={searchTerm} setSearchTerm={setSearchTerm} selectedTags={selectedTags} setSelectedTags={setSelectedTags} tags={tags} placeholder="Search videos...">
        {searchOpen && suggestions.length > 0 && (
          <ul className="pointer-events-auto absolute left-0 top-full mt-2 w-full overflow-hidden rounded-xl border border-white/10 bg-[var(--bg-muted)] shadow-xl z-[9999]">
            {suggestions.map((s, i) => (
              <li key={s.id + i}>
                <button type="button" onClick={() => setSearchTerm(s.title)} className="min-h-11 w-full cursor-pointer px-4 py-2 text-left text-sm text-white transition hover:bg-white/15 focus-visible:-outline-offset-2">{s.title}</button>
              </li>
            ))}
          </ul>
        )}
      </TopControls>

      <div className="flex-1">
        {status === "loading" && <LoadState loading title="Loading videos" />}
        {status === "error" && (
          <LoadState title="The videos didn't load" message="The site couldn't reach the server. Check your connection and try again." actionLabel="Try again" onAction={() => { setStatus("loading"); setAttempt((n) => n + 1); }} />
        )}
        {status === "ready" && apiVideos.length === 0 && (
          <LoadState title="No videos yet" message="Session recordings will show up here." />
        )}
        {status === "ready" && apiVideos.length > 0 && filteredVideoData.length === 0 && (
          <LoadState title="No videos match" message="Try a different word, or clear the search and filters to see everything." actionLabel="Show all videos" onAction={() => { setSearchTerm(""); setSelectedTags([]); }} />
        )}
        {filteredVideoData.length > 0 && <Cards videos={filteredVideoData} />}
      </div>
    </div>
  );
}
