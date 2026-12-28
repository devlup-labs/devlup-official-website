import { useEffect, useRef, useMemo, useState, useContext, useLayoutEffect } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faGithub, faLinkedin, faInstagram } from "@fortawesome/free-brands-svg-icons";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useReducedMotion } from "framer-motion";
import DOMPurify from "dompurify";
import { getBlogs, getBlog, getComments, postComment, deleteComment } from "../api/services.js";
import { MessageCircle, Send, Loader, Trash2 } from "lucide-react";
import { ThemeContext } from "../App";
import Cta from "./Cta";
import LoadState from "./LoadState";
import TopControls from "./Video/TopControls";

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

const AUTHOR_LINKS = [
  { key: "instagram", name: "Instagram", icon: faInstagram },
  { key: "github", name: "GitHub", icon: faGithub },
  { key: "linkedin", name: "LinkedIn", icon: faLinkedin },
];

function AuthorLinks({ layer }) {
  return AUTHOR_LINKS.filter(({ key }) => layer[key]).map(({ key, name, icon }) => (
    <a key={key} href={layer[key]} target="_blank" rel="noreferrer" aria-label={`${layer.author} on ${name} (opens in a new tab)`} onClick={(e) => e.stopPropagation()} className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-black/10">
      <FontAwesomeIcon icon={icon} />
    </a>
  ));
}

export default function BlogComponent() {
  const [activeCard, setActiveCard] = useState(null);
  const sectionRef = useRef(null);
  const cardRefs = useRef([]);
  const smoothProgress = useRef(0);
  const tickingRef = useRef(false);
  const [blogs, setBlogs] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const isMobile = typeof window !== 'undefined' ? window.innerWidth < 768 : false;
  const [selectedTags, setSelectedTags] = useState([]);
  const [status, setStatus] = useState("loading"); // loading | ready | error
  const [attempt, setAttempt] = useState(0);
  const [tunnelPassed, setTunnelEnded] = useState(false);
  const gridRef = useRef(null);
  const reduceMotion = useReducedMotion();
  // Without the fly-through there is nothing to wait for, so the grid shows straight away
  const tunnelEnded = tunnelPassed || reduceMotion;

  const layers = useMemo(() => {
    let filteredBlogs = blogs.filter((card) => {
      const titleMatch = card.blog_title?.toLowerCase().includes(searchTerm.toLowerCase());
      const authorMatch = card.blog_author?.toLowerCase().includes(searchTerm.toLowerCase());
      const searchMatch = titleMatch || authorMatch;

      let tags = card.blog_tags || [];
      if (typeof tags === 'string') tags = tags.split(',').map(t => t.trim()).filter(t => t);

      const tagMatch = selectedTags.length === 0 || tags.some(tag => selectedTags.includes(tag));

      return searchMatch && tagMatch;
    });

    return filteredBlogs.map((card, i) => {
      const angle = i * GOLDEN_ANGLE;
      const radius = 20 + Math.random() * 30;

      let tags = card.blog_tags || [];
      if (typeof tags === 'string') tags = tags.split(',').map(t => t.trim()).filter(t => t);

      return {
        id: i,
        blog_id: card.blog_id,
        title: card.blog_title,
        image: card.blog_thumbnail,
        author: card.blog_author,
        date: card.blog_date,
        tags: tags,
        instagram: card.blog_author_instagram || "",
        github: card.blog_author_github || "",
        linkedin: card.blog_author_linkedin || "",
        rx: Math.cos(angle) * radius,
        ry: Math.sin(angle) * radius,
        baseScale: 1.2,
      };
    });
  }, [blogs, searchTerm, selectedTags]);

  const allTags = useMemo(() => {
    const tagSet = new Set();
    blogs.forEach((blog) => {
      let tags = blog.blog_tags || [];
      if (typeof tags === 'string') tags = tags.split(',').map(t => t.trim()).filter(t => t);
      tags.forEach(tag => tagSet.add(tag));
    });
    return Array.from(tagSet);
  }, [blogs]);

  const navigate = useNavigate();

  useEffect(() => {
    const viewportHeight = window.innerHeight;

    const updateCards = () => {
      const section = sectionRef.current;
      if (!section) {
        tickingRef.current = false;
        return;
      }

      const rect = section.getBoundingClientRect();
      let progress = 0;

      if (rect.bottom < 0) progress = 1;
      else if (rect.top > viewportHeight) progress = 0;
      else progress = Math.min(Math.max(-rect.top / rect.height, 0), 1);

      const isEnded = rect.bottom <= viewportHeight * 0.92;
      setTunnelEnded((prev) => (prev !== isEnded ? isEnded : prev));

      const diff = progress - smoothProgress.current;
      const easing = Math.abs(diff) > 0.2 ? 0.22 : 0.12;
      smoothProgress.current += diff * easing;

      const hasActive = activeCard !== null;
      const _isMobile = window.innerWidth < 768;
      const maxScale = _isMobile ? 1.2 : 1.8;
      const mobileFactorX = _isMobile ? 0.35 : 1;
      const mobileFactorY = _isMobile ? 0.55 : 1;

      for (let i = 0; i < layers.length; i++) {
        const layer = layers[i];
        const card = cardRefs.current[i];
        if (!card) continue;

        if (hasActive) {
          if (i === activeCard) {
            card.style.opacity = "1";
            card.style.pointerEvents = "auto";
          } else {
            card.style.opacity = "0";
            card.style.pointerEvents = "none";
          }
          continue;
        }

        card.style.opacity = "1";

        const depth = i / layers.length;
        const windowSize = 0.18;
        const localProgress = (smoothProgress.current - depth) / windowSize;
        // The lower limit keeps distant cards small; without it the scale goes negative and they flip upside down
        const clamped = Math.max(-0.5, Math.min(localProgress, 1));

        const scale = layer.baseScale + clamped * maxScale;

        let x = layer.rx * mobileFactorX * clamped;
        let y = layer.ry * mobileFactorY * clamped;

        if (localProgress > 1) {
          const exit = localProgress - 1;
          x += layer.rx * mobileFactorX * exit * 3;
          y += layer.ry * mobileFactorY * exit * 3;
        }

        let blur = 0;
        if (i > 0 && localProgress < 0.25) blur = Math.min(Math.round((0.25 - localProgress) * 6), 4);

        const clickable = blur < 1.5;

        const zIndex = (layers.length - i) * 1000 - Math.floor(localProgress * 10);

        const transformValue = `translate(-50%, -50%) translate3d(${x}vw, ${y}vh, 0) scale(${scale})`;

        if (card._t !== transformValue) {
          card.style.transform = transformValue;
          card._t = transformValue;
        }

        if (card._b !== blur) {
          card.style.filter = `blur(${blur}px)`;
          card._b = blur;
        }

        card.style.zIndex = zIndex;
        card.style.pointerEvents = clickable ? "auto" : "none";
      }

      if (Math.abs(diff) > 0.001) requestAnimationFrame(updateCards);
      else {
        smoothProgress.current = progress;
        tickingRef.current = false;
      }
    };

    const onScroll = () => {
      if (!tickingRef.current) {
        tickingRef.current = true;
        requestAnimationFrame(updateCards);
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });

    tickingRef.current = true;
    requestAnimationFrame(updateCards);

    return () => window.removeEventListener("scroll", onScroll);
  }, [layers, activeCard]);

  useEffect(() => {
    const handleEsc = (e) => { if (e.key === "Escape") setActiveCard(null); };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, []);

  useEffect(() => {
    getBlogs()
      .then((res) => {
        let blogData = res.data?.data;
        if (!blogData) blogData = res.data;
        if (!Array.isArray(blogData)) blogData = [];
        setBlogs(blogData);
        setStatus("ready");
      })
      .catch((err) => {
        console.error("ERROR FETCHING BLOGS:", err);
        setStatus("error");
      });
  }, [attempt]);

  const retry = () => {
    setStatus("loading");
    setAttempt((n) => n + 1);
  };

  const clearFilters = () => {
    setSearchTerm("");
    setSelectedTags([]);
  };

  const skipToGrid = () => {
    gridRef.current?.scrollIntoView({ behavior: "instant", block: "start" });
    gridRef.current?.focus({ preventScroll: true });
  };

  const sectionHeight = `${Math.max(400, layers.length * 200)}vh`;

  return (
    <>
      <h1 className="sr-only">Blog</h1>
      <TopControls searchTerm={searchTerm} setSearchTerm={setSearchTerm} selectedTags={selectedTags} setSelectedTags={setSelectedTags} tags={allTags} placeholder="Search blogs..." />

      {status === "loading" && <LoadState loading title="Loading posts" />}
      {status === "error" && (
        <LoadState title="The posts didn't load" message="The site couldn't reach the server. Check your connection and try again." actionLabel="Try again" onAction={retry} />
      )}
      {status === "ready" && blogs.length === 0 && (
        <LoadState title="No posts yet" message="New articles from the community will show up here." />
      )}
      {status === "ready" && blogs.length > 0 && layers.length === 0 && (
        <LoadState title="No posts match" message="Try a different word, or clear the search and filters to see everything." actionLabel="Show all posts" onAction={clearFilters} />
      )}

      {layers.length > 0 && !reduceMotion && (
      <section ref={sectionRef} style={{ height: sectionHeight }} className="relative bg-[var(--bg-main-gradient)] font-body">
        <div className={`fixed top-0 left-0 right-0 bottom-0 h-screen w-screen overflow-hidden pointer-events-none z-0 transition-opacity duration-500 ${tunnelEnded ? "opacity-0" : "opacity-100"}`}>
          {activeCard !== null && (<div onClick={() => setActiveCard(null)} className="absolute inset-0 bg-black/50 backdrop-blur-md z-[9000] pointer-events-auto" />)}

          {layers.map((layer, i) => (
            <div key={i} ref={(el) => (cardRefs.current[i] = el)} onClick={(e) => { e.stopPropagation(); setActiveCard(i); }} style={activeCard === i ? { transform: `translate(-50%, -50%) scale(${isMobile ? 1.3 : 2})`, zIndex: 9999, filter: "blur(0px)", transition: "transform 0.35s cubic-bezier(0.22,1,0.36,1)" } : {}} className="absolute left-1/2 top-1/2 w-56 h-72 rounded-2xl overflow-hidden bg-[var(--bg-blog_card)] text-[var(--text-primary)] border border-white/10 shadow-xl cursor-pointer will-change-transform pointer-events-auto">
              {activeCard !== i ? (
                <div className="w-full h-full flex flex-col">
                  <div className="h-[25%] overflow-hidden"><img src={layer.image} className="w-full h-full object-cover" alt="" /></div>
                  <div className="h-[50%] flex flex-col items-center justify-center bg-[var(--bg-blog_card)] border-y border-white/10 px-3">
                    <p className="font-heading text-base font-bold text-center line-clamp-2 mb-2">{layer.title}</p>
                    <p className="text-xs opacity-85 text-center">{layer.author}</p>
                  </div>
                  <div className="h-[25%] overflow-hidden"><img src={layer.image} className="w-full h-full object-cover [transform:scaleY(-1)]" alt="" /></div>
                </div>
              ) : (
                <div className="w-full h-full flex flex-col">
                  <div className="relative h-20 shrink-0"><img src={layer.image} alt="" className="w-full h-full object-cover" /><div className="absolute inset-0 bg-black/40" /></div>
                  <div className="p-3 flex flex-col flex-1 min-h-0">
                    <div className="flex flex-col gap-1.5 flex-1 min-h-0 overflow-y-auto pr-1 card-scrollbar">
                      <h2 className="text-sm font-extrabold font-heading leading-tight line-clamp-2 shrink-0">{layer.title}</h2>
                      <div className="flex flex-wrap gap-1 text-[9px] opacity-90 shrink-0">
                        {layer.tags.map((t, idx) => (
                          <span key={idx} className="whitespace-nowrap bg-white/15 px-1.5 py-0.5 rounded-full">{t}</span>
                        ))}
                      </div>
                      <p className="text-[10px] opacity-60 shrink-0">{layer.date}</p>
                      <div className="shrink-0"><p className="text-[10px] opacity-50 uppercase">Published by:</p><p className="text-xs font-semibold truncate">{layer.author}</p></div>
                      <div className="flex gap-1 -ml-2 text-sm shrink-0"><AuthorLinks layer={layer} /></div>
                    </div>

                    <button type="button" onClick={(e) => { e.stopPropagation(); navigate(`/blogs/${layer.blog_id}`); }} className="mt-2 shrink-0 w-full py-1.5 text-[11px] font-semibold rounded-full border border-current cursor-pointer hover:bg-black/10 transition-all duration-300">Read post</button>
                  </div>
                </div>
              )}
            </div>
          ))}

          {activeCard === null && (
            <button
              type="button"
              onClick={skipToGrid}
              className={`absolute bottom-6 left-1/2 z-[8500] min-h-11 -translate-x-1/2 cursor-pointer rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 text-base font-semibold whitespace-nowrap text-[var(--text-primary)] shadow-xl transition hover:scale-105 ${tunnelEnded ? "invisible" : "pointer-events-auto"}`}
            >
              Scroll to fly through, or see all posts ↓
            </button>
          )}
        </div>
      </section>
      )}

      {/* Cinematic tunnel-to-grid landing after scroll animation finishes */}
      {layers.length > 0 && (
        <section ref={gridRef} tabIndex={-1} aria-label="All posts" className="relative z-10 min-h-screen outline-none px-6 md:px-16 pt-28 pb-20 bg-[var(--bg-main-gradient)] font-body overflow-hidden">
          <div className="max-w-7xl mx-auto">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {layers.map((layer, idx) => (
                <article
                  key={layer.blog_id || layer.id}
                  onClick={() => navigate(`/blogs/${layer.blog_id}`)}
                  style={{
                    transitionDelay: tunnelEnded ? `${Math.min(idx * 70, 560)}ms` : "0ms",
                    opacity: tunnelEnded ? 1 : 0,
                    transform: tunnelEnded
                      ? "translateY(0) scale(1)"
                      : "translateY(56px) scale(0.84)",
                    filter: tunnelEnded ? "blur(0px)" : "blur(6px)",
                  }}
                  className="flex flex-col rounded-2xl overflow-hidden bg-[var(--bg-blog_card)] text-[var(--text-primary)] border border-white/10 shadow-xl cursor-pointer transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:shadow-2xl"
                >
                  <div className="h-48 overflow-hidden shrink-0">
                    <img src={layer.image} alt="" className="w-full h-full object-cover" />
                  </div>
                  <div className="p-5 flex flex-col flex-1 gap-3">
                    <h2 className="text-lg font-extrabold font-heading leading-snug line-clamp-2">
                      <Link to={`/blogs/${layer.blog_id}`} onClick={(e) => e.stopPropagation()}>{layer.title}</Link>
                    </h2>
                    {layer.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 text-xs">
                        {layer.tags.map((t, idx) => (
                          <span key={idx} className="whitespace-nowrap bg-white/15 border border-current/25 px-2 py-0.5 rounded-full">
                            {t}
                          </span>
                        ))}
                      </div>
                    )}
                    <div className="mt-auto pt-3 border-t border-white/10 flex items-center justify-between gap-2 text-sm">
                      <div className="min-w-0">
                        <p className="font-semibold truncate">{layer.author}</p>
                        <p className="opacity-85">{layer.date}</p>
                      </div>
                      <div className="flex items-center shrink-0"><AuthorLinks layer={layer} /></div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}

export function BlogView() {
  const { id } = useParams();
  const { isDarkMode } = useContext(ThemeContext);
  const [blog, setBlog] = useState(null);
  const [comments, setComments] = useState([]);
  const [status, setStatus] = useState("loading"); // loading | ready | missing | error
  const [attempt, setAttempt] = useState(0);
  const navigate = useNavigate();

  const [commentText, setCommentText] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useLayoutEffect(() => {
    document.documentElement.style.scrollBehavior = "auto";
    window.scrollTo(0, 0);
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, [id]);

  useEffect(() => {
    getBlog(id)
      .then((res) => {
        setBlog(res.data?.data || res.data);
        setStatus("ready");
      })
      .catch((err) => {
        console.error("ERROR FETCHING BLOG:", err);
        setStatus(err.response?.status === 404 ? "missing" : "error");
      });
  }, [id, attempt]);

  useEffect(() => {
    if (blog?.blog_id) {
      getComments(blog.blog_id).then((res) => setComments(res.data?.data || []));
    }
  }, [blog]);

  const handleSubmitComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;

    setSubmitting(true);
    await postComment({ blog_id: blog.blog_id, comment_text: commentText });
    setCommentText("");
    const updated = await getComments(blog.blog_id);
    setComments(updated.data?.data || []);
    setSubmitting(false);
  };

  const handleDeleteComment = async (id) => { await deleteComment(id); setComments((prev) => prev.filter((c) => c.comment_id !== id)); };

  const tags = Array.isArray(blog?.blog_tags) ? blog.blog_tags : blog?.blog_tags ? [blog.blog_tags] : [];

  if (status === "loading") return <LoadState loading title="Loading post" />;
  if (status === "missing") return (
    <LoadState title="This post isn't here" message="It may have been moved or removed." actionLabel="See all posts" onAction={() => navigate("/blog")} />
  );
  if (status === "error" || !blog) return (
    <LoadState title="This post didn't load" message="The site couldn't reach the server. Check your connection and try again." actionLabel="Try again" onAction={() => { setStatus("loading"); setAttempt((n) => n + 1); }} />
  );

  const externalUrl = /^https?:\/\//i.test(blog.blog_external_url || "") ? blog.blog_external_url : null;
  const externalLabel = externalUrl && /(^|\.)medium\.com$/i.test(new URL(externalUrl).hostname) ? "Read on Medium" : "Read the full article";

  return (
    <div className={`min-h-screen flex flex-col transition-all duration-500 ${isDarkMode ? 'text-white' : 'text-black'} bg-cover bg-fixed bg-center`} style={{ backgroundImage: isDarkMode ? "url('/bg_dark.jpeg')" : "url('/bg_light.jpeg')" }}>

      <div className="relative w-full px-4 pt-[104px] pb-8">
        <img src={blog.blog_thumbnail} alt="" className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0 bg-black/60 pointer-events-none" />
        <div className="relative flex flex-col items-center justify-center text-center">
          <div className={`max-w-[92vw] rounded-2xl border px-6 py-4 md:px-8 md:py-5 shadow-2xl backdrop-blur-xl ${isDarkMode ? 'bg-black/70 border-white/10 text-white' : 'bg-white/90 border-white/60 text-slate-900'}`}>
            <h1 className="text-3xl md:text-4xl font-bold leading-tight">{blog.blog_title}</h1>
            {blog.blog_subtitle && (
              <p className="text-sm md:text-base opacity-90 mt-2">{blog.blog_subtitle}</p>
            )}
          </div>
        </div>
      </div>

      <div className={`flex-1 flex flex-col w-full px-6 md:px-16 pt-8 pb-10 backdrop-blur-md ${isDarkMode ? 'bg-black/30' : 'bg-white/50'}`}>
        <div className="w-full max-w-4xl mx-auto">
          <div className="flex flex-wrap gap-2 text-sm mb-4">{tags.map((tag, i) => (<span key={i} className="opacity-100">#{tag}</span>))}</div>

          <p className="text-sm opacity-100 mb-6">{blog.blog_author} • {blog.blog_date}</p>

          {!blog.blog_content && (
            <div className="flex flex-col items-start gap-4 text-base">
              <p>{externalUrl ? "This article is published on another site." : "The full text of this post hasn't been added here yet."}</p>
              {externalUrl
                ? <Cta href={externalUrl}>{externalLabel}</Cta>
                : <Cta variant="secondary" onClick={() => navigate("/blog")}>See all posts</Cta>}
            </div>
          )}

          {/<[a-z][\s\S]*>/i.test(blog.blog_content || "") ? (
            <div
              className="blog-rich-content text-base w-full"
              dangerouslySetInnerHTML={{
                __html: DOMPurify.sanitize(blog.blog_content || ""),
              }}
            />
          ) : (
            <p className="text-base leading-relaxed whitespace-pre-wrap w-full">
              {blog.blog_content}
            </p>
          )}

          {blog.blog_content && externalUrl && <Cta href={externalUrl} className="mt-6">{externalLabel}</Cta>}
        </div>

        <div className={`w-full max-w-4xl mx-auto mt-12 pt-8 border-t ${isDarkMode ? 'border-white/10' : 'border-black/10'}`}>
          <h2 className="text-lg mb-4 flex gap-2 items-center"><MessageCircle size={18} />Comments ({comments.length})</h2>

          {comments.map((c) => (
            <div key={c.comment_id} className={`mb-4 border-b pb-3 ${isDarkMode ? 'border-white/20' : 'border-black/20'}`}>
              <div className="flex justify-between text-sm opacity-80 mb-1"><span>{new Date(c.created_at).toLocaleDateString()}</span><button type="button" aria-label="Delete comment" className="flex h-9 w-9 items-center justify-center cursor-pointer" onClick={() => handleDeleteComment(c.comment_id)}><Trash2 size={14} /></button></div>
              <p className="text-sm">{c.comment_text}</p>
            </div>
          ))}

          <form onSubmit={handleSubmitComment} className="mt-6 flex flex-col items-center">
            <textarea aria-label="Write a comment" value={commentText} onChange={(e) => setCommentText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && e.shiftKey) { e.preventDefault(); handleSubmitComment(e); } }} rows={4} placeholder="Write a comment..." className={`w-full p-3 text-base bg-transparent border rounded-lg ${isDarkMode ? 'border-white/50 text-white placeholder:text-white/70' : 'border-black/50 text-black placeholder:text-black/70'}`} />

            <button type="submit" disabled={submitting} className={`mt-3 px-15 py-3 text-[var(--text-primary)] font-semibold rounded-lg flex items-center justify-center gap-2 w-fit cursor-pointer transition-all hover:shadow-[0_4px_20px_rgba(0,0,0,0.3)] hover:opacity-90 ${isDarkMode ? 'bg-[var(--bg-surface)] border border-white/10 shadow-lg' : 'bg-[var(--bg-blog_card)] shadow-md'}`}>
              {submitting ? (<Loader size={18} className="animate-spin" />) : (<Send size={18} />)}
              Post Comment
            </button>
          </form>

        </div>
      </div>
    </div>
  );
}
