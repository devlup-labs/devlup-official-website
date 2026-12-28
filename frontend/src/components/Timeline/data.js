import { getTimeline } from "../../api/services";

// Dates arrive as "2018", "2018-05" or "2018-05-22"; show only the precision we were given
const formatDate = (value) => {
  if (!value) return "";
  const parts = String(value).slice(0, 10).split("-");
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString("en-GB", {
    timeZone: "UTC",
    year: "numeric",
    ...(parts.length > 1 && { month: "long" }),
    ...(parts.length > 2 && { day: "numeric" }),
  });
};

export const getBranches = async () => {
  const res = await getTimeline();

  if (res.data && Array.isArray(res.data.data)) {
    return res.data.data.map((item, i) => ({
      id: item.event_id != null ? `${item.event_id}-${i}` : `idx-${i}`,

      //  position (same as your original logic)
      y: 200 + i * 240,
      side: i % 2 === 0 ? 1 : -1,

      //  content from backend
      title: item.event_title || `Phase ${i + 1}`,
      subtitle: item.event_subtitle || "",

      date: formatDate(item.event_date),
      year: String(item.event_date || "").slice(0, 4),

      description:
        item.event_description ||
        "No description available for this phase.",
    }));
  }

  return [];
};
