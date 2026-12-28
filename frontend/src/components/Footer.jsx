import React, { useRef, useState } from "react";
import { gsap } from "gsap";
import { useGSAP } from "@gsap/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Link } from "react-router-dom";
import { postContact } from "../api/services";
import { useReducedMotion } from "framer-motion";
import { SHOW_PODCASTS } from "../config/features";
import { CONTACT_EMAIL, GITHUB_URL, INSTAGRAM_URL, LINKEDIN_URL, PROJECTS_URL } from "../config/links";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faGithub, faLinkedin, faInstagram } from "@fortawesome/free-brands-svg-icons";

gsap.registerPlugin(ScrollTrigger);

const PAGE_LINKS = [
  { name: "Blog", path: "/blog" },
  ...(SHOW_PODCASTS ? [{ name: "Podcast", path: "/podcast" }] : []),
  { name: "Team", path: "/team" },
  { name: "Videos", path: "/video" },
  { name: "Timeline", path: "/timeline" },
];

const SOCIAL_LINKS = [
  { name: "GitHub", href: GITHUB_URL, icon: faGithub },
  { name: "LinkedIn", href: LINKEDIN_URL, icon: faLinkedin },
  { name: "Instagram", href: INSTAGRAM_URL, icon: faInstagram },
];

const LINK_CLASS = "inline-flex min-h-11 items-center underline-offset-4 hover:underline";
const FIELD_CLASS = "mt-1 w-full border-0 border-b border-current bg-transparent py-2 text-base text-[var(--text-primary)] focus:border-sky-500 transition";

const Footer = () => {
  const [formData, setFormData] = useState({ name: "", email: "", query: "" });
  const [formState, setFormState] = useState({ status: "idle", message: "" });
  const reduceMotion = useReducedMotion();

  const refFooter = useRef(null);
  const refContent = useRef(null);
  const refWave = useRef(null);
  const refDot = useRef(null);

  useGSAP(() => {
    if (reduceMotion) return;
    const footer = refFooter.current;
    const dot = refDot.current;

    const footerHeight = footer.offsetHeight;
    const dotSize = dot.offsetHeight;

    const centerY = footerHeight / 2 - dotSize / 2;

    const tl = gsap.timeline({ scrollTrigger: { trigger: footer, start: "top 80%", end: "bottom 60%", once: true } });

    const columns = refContent.current.children;

    gsap.set(dot, { y: -500, opacity: 1, scale: 1 });
    gsap.set(refWave.current, { scale: 0, opacity: 0 });
    gsap.set(columns, { opacity: 0, y: 40, filter: "blur(10px)" });

    tl.to(dot, { y: centerY, duration: 0.7, ease: "power3.in" })
      .to(dot, { scale: 2.5, opacity: 0, duration: 0.3 })
      .to(refWave.current, { opacity: 1, scale: 12, duration: 1.6, ease: "expo.out" }, "-=0.2")
      .to(columns, { opacity: 1, y: 0, filter: "blur(0px)", duration: 0.6, stagger: 0.15, ease: "power3.out" }, "-=1.3")
      .to(refWave.current, { opacity: 0, duration: 0.6 }, "-=0.3");
  }, { scope: refFooter, dependencies: [reduceMotion] });

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormState({ status: "sending", message: "" });
    try {
      await postContact(formData);
      setFormState({ status: "sent", message: "Thanks, your message is on its way to the team." });
      setFormData({ name: "", email: "", query: "" });
    } catch (err) {
      console.error(err);
      setFormState({ status: "error", message: `Your message wasn't sent. Try again, or email ${CONTACT_EMAIL}.` });
    }
  };

  return (
    <footer ref={refFooter} className="relative w-full pt-8 pb-2 overflow-hidden text-[var(--text-primary)]" style={{ background: "var(--bg-main1)" }}>
      <div ref={refDot} aria-hidden="true" className="absolute z-40 w-3 h-3 rounded-full bg-blue-400 left-1/2 -translate-x-1/2 opacity-0 shadow-[0_0_30px_rgba(96,165,250,1)]" />

      <div ref={refWave} aria-hidden="true" className="absolute z-10 w-40 h-40 rounded-full border border-blue-400 left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 opacity-0" />

      <div ref={refContent} className="relative z-20 max-w-7xl mx-auto px-4 md:px-6 grid lg:grid-cols-3 gap-10 lg:gap-12 items-start text-center lg:text-left">
        <div className="flex flex-col items-center lg:items-start">
          <h2 className="text-3xl md:text-4xl font-black">DevlUp Labs</h2>
          <p className="mt-4 max-w-md text-base leading-relaxed">Building developers, shipping ideas, and creating an ecosystem where learning meets real-world impact. We empower individuals to turn concepts into scalable solutions and cultivate a community driven by curiosity, growth, and meaningful technological advancement.</p>
          <div className="mt-3 flex flex-col sm:flex-row items-center sm:gap-4 text-base">
            <p>devlup.labs.official</p>
            <p aria-hidden="true" className="hidden sm:block opacity-50">|</p>
            <a href={`mailto:${CONTACT_EMAIL}`} className={LINK_CLASS}>{CONTACT_EMAIL}</a>
          </div>
        </div>

        <nav aria-label="Footer" className="flex flex-col items-center">
          <h2 className="text-2xl md:text-3xl font-semibold">Useful Links</h2>
          <ul className="mt-3 grid grid-cols-2 gap-x-10 text-lg">
            {PAGE_LINKS.map((link) => (
              <li key={link.name}><Link to={link.path} className={LINK_CLASS}>{link.name}</Link></li>
            ))}
            <li><a href={PROJECTS_URL} target="_blank" rel="noopener noreferrer" className={LINK_CLASS}>Projects<span className="sr-only"> (opens in a new tab)</span></a></li>
          </ul>
          <ul className="mt-3 flex gap-3 text-2xl">
            {SOCIAL_LINKS.map((link) => (
              <li key={link.name}>
                <a href={link.href} target="_blank" rel="noopener noreferrer" aria-label={`${link.name} (opens in a new tab)`} className="flex h-11 w-11 items-center justify-center rounded-full transition hover:scale-110"><FontAwesomeIcon icon={link.icon} /></a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="w-full max-w-md mx-auto text-left lg:max-w-none">
          <h2 className="text-2xl md:text-3xl font-semibold text-center lg:text-left">Get in Touch</h2>

          <form className="mt-4 space-y-4 w-full" onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="text-sm font-medium">Name
                <input type="text" name="name" autoComplete="name" required value={formData.name} onChange={handleChange} className={FIELD_CLASS} />
              </label>
              <label className="text-sm font-medium">Email
                <input type="email" name="email" autoComplete="email" required value={formData.email} onChange={handleChange} className={FIELD_CLASS} />
              </label>
            </div>

            <label className="block text-sm font-medium">Your message
              <textarea rows="2" name="query" required value={formData.query} onChange={handleChange} className={`${FIELD_CLASS} resize-none`} />
            </label>

            <button type="submit" disabled={formState.status === "sending"} className="min-h-11 px-12 py-2 rounded-full border-2 border-red-500 font-semibold cursor-pointer transition-all hover:bg-red-500/10 hover:shadow-[0_0_20px_rgba(255,0,0,0.4)] active:scale-95 disabled:cursor-wait disabled:opacity-60 mx-auto lg:mx-0 block">{formState.status === "sending" ? "Sending..." : "Send message"}</button>
            <p role="status" className="min-h-6 text-center text-base lg:text-left">{formState.message}</p>
          </form>
        </div>
      </div>

      <div className="mt-4 border-t border-[var(--border-subtle)] pt-3 text-center text-sm">© {new Date().getFullYear()} DevlUp Labs • Built by the DevlUp Labs team</div>
    </footer>
  );
};

export default Footer;
