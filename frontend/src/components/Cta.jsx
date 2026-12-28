import { FiArrowUpRight } from "react-icons/fi";

const BASE =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border px-4 py-2.5 sm:px-6 text-base font-semibold whitespace-nowrap cursor-pointer transition hover:scale-[1.03] active:scale-95";

const VARIANTS = {
  primary: "border-transparent bg-[var(--bg-action)] text-[var(--text-on-action)] shadow-lg",
  secondary: "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)]",
};

// Renders a new-tab link when given an href, otherwise a button.
// Uses no router or theme context, so it also works inside the canvas <Scroll html> root.
export default function Cta({ href, variant = "primary", className = "", children, ...rest }) {
  const classes = `${BASE} ${VARIANTS[variant]} ${className}`;

  if (!href) {
    return <button type="button" className={classes} {...rest}>{children}</button>;
  }

  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={classes} {...rest}>
      {children}
      <FiArrowUpRight aria-hidden="true" className="h-4 w-4 shrink-0" />
      <span className="sr-only">(opens in a new tab)</span>
    </a>
  );
}
