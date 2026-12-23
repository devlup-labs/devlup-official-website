import React, { useState, useEffect } from 'react';
import api from "../../api/axios";
import RichTextEditor from "./RichTextEditor";

const BlogForm = ({ token, initialData, onSuccess, onCancel }) => {
const [formData, setFormData] = useState({
  blog_id: "",
  blog_title: "",
  blog_subtitle: "",
  blog_tags: "",
  blog_thumbnail: "",
  blog_author: "",
  blog_author_instagram: "",
  blog_author_github: "",
  blog_author_linkedin: "",
  blog_date: new Date().toISOString().split("T")[0],
  blog_content: "",
  thumbnail: null,
});

  const isEdit = !!initialData;
   // Existing Cloudinary media
  const [existingThumbnail, setExistingThumbnail] = useState(null);

useEffect(() => {
  if (!initialData) return;

  let tagsString = "";

  if (Array.isArray(initialData.blog_tags)) {
    tagsString = initialData.blog_tags
      .filter((tag) => typeof tag === "string")
      .join(", ");
  } else if (typeof initialData.blog_tags === "string") {
    tagsString = initialData.blog_tags;
  }

  setFormData({
    blog_id: initialData.blog_id || "",
    blog_title: initialData.blog_title || "",
    blog_subtitle: initialData.blog_subtitle || "",
    blog_tags: tagsString,
    blog_thumbnail: initialData.blog_thumbnail || "",
    blog_author: initialData.blog_author || "",
    blog_author_instagram: initialData.blog_author_instagram || "",
    blog_author_github: initialData.blog_author_github || "",
    blog_author_linkedin: initialData.blog_author_linkedin || "",
    blog_date:
      initialData.blog_date ||
      new Date().toISOString().split("T")[0],
    blog_content: initialData.blog_content || "",
    thumbnail: null,
  });
   // Existing Cloudinary media
    setExistingThumbnail(initialData.blog_thumbnail || null);

}, [initialData]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {

      const payload = new FormData();

      payload.append("blog_title", formData.blog_title);
      payload.append("blog_subtitle", formData.blog_subtitle.trim());
      payload.append("blog_author", formData.blog_author);
      payload.append("blog_author_instagram", formData.blog_author_instagram.trim());
      payload.append("blog_author_github", formData.blog_author_github.trim());
      payload.append("blog_author_linkedin", formData.blog_author_linkedin.trim());
      payload.append("blog_date", formData.blog_date);
      payload.append("blog_tags", formData.blog_tags);

      if (formData.blog_content) {
        payload.append("blog_content", formData.blog_content);
      }

      if (formData.thumbnail) {
        payload.append("thumbnail", formData.thumbnail);
      }

      const config = {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "multipart/form-data"
        }
      };

      if (isEdit) {
        await api.put(`/blogs/${formData.blog_id}`, payload, config);
         alert("Blog successfully updated!");
      } else {
        await api.post('/blogs/', payload, config);
         alert("Blog successfully created!");
      }

      onSuccess();

    } catch (err) {
      console.error("Full error:", err);
      console.error("Response data:", err.response?.data);
      console.error("Status:", err.response?.status);
      console.error("Message:", err.message);

      const detail = err.response?.data?.detail;
      const formattedDetail = Array.isArray(detail)
        ? detail.map((d) => d.msg || JSON.stringify(d)).join(", ")
        : detail;

      alert(
        formattedDetail ||
        err.response?.data?.message ||
        err.message ||
        "Error saving blog."
      );
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 max-h-[75vh] overflow-y-auto pr-2 custom-scrollbar">
      
      {/* ID + Author */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      {isEdit && (
  <input
    disabled
    className="w-full p-3 bg-slate-100 border border-slate-200 rounded-xl outline-none disabled:opacity-50"
    value={formData.blog_id}
    placeholder="Blog ID"
  />
)}

        <div>
          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Author</label>
          <input
            className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none"
            value={formData.blog_author}
            onChange={(e) => setFormData({ ...formData, blog_author: e.target.value })}
            required
            placeholder="John Doe"
          />
        </div>
      </div>

      {/* Title */}
      <div>
        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Title</label>
        <input
          className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none"
          value={formData.blog_title}
          onChange={(e) => setFormData({ ...formData, blog_title: e.target.value })}
          required
          placeholder="Understanding AI"
        />
      </div>

      {/* Subtitle */}
      <div>
        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Subtitle (Optional)</label>
        <input
          className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none"
          value={formData.blog_subtitle}
          onChange={(e) => setFormData({ ...formData, blog_subtitle: e.target.value })}
          placeholder="Beginner friendly guide"
        />
      </div>

      {/* Date + Tags */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Date</label>
          <input
            type="date"
            className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none"
            value={formData.blog_date}
            onChange={(e) => setFormData({ ...formData, blog_date: e.target.value })}
            required
          />
        </div>

        <div>
          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Tags</label>
          <input
            className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none"
            value={formData.blog_tags}
            onChange={(e) => setFormData({ ...formData, blog_tags: e.target.value })}
            placeholder="AI, Tech, etc."
          />
        </div>
      </div>

      {/* Tags + Author Social Links */}
      <div className="space-y-3">
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Author Social Links (Optional)</p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="url"
            className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none text-sm"
            value={formData.blog_author_instagram}
            onChange={(e) => setFormData({ ...formData, blog_author_instagram: e.target.value })}
            placeholder="Instagram URL"
          />
          <input
            type="url"
            className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none text-sm"
            value={formData.blog_author_github}
            onChange={(e) => setFormData({ ...formData, blog_author_github: e.target.value })}
            placeholder="GitHub URL"
          />
          <input
            type="url"
            className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none text-sm"
            value={formData.blog_author_linkedin}
            onChange={(e) => setFormData({ ...formData, blog_author_linkedin: e.target.value })}
            placeholder="LinkedIn URL"
          />
        </div>
      </div>

      {/* Thumbnail */}
      <div>
        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Thumbnail</label>

        <input
          type="file"
          accept="image/*"
          className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none"
          onChange={(e) =>
            setFormData({
              ...formData,
              thumbnail: e.target.files[0]
            })
          }
          required={!isEdit}
        />
                {/* Existing Thumbnail */}
        {isEdit && existingThumbnail && (
          <div className="mt-2">

            <p className="text-xs text-slate-500 mb-2">
              Current Thumbnail
            </p>

            <img
              src={existingThumbnail}
              alt="Current thumbnail"
              className="w-32 h-20 object-cover rounded-lg border"
            />

          </div>
        )}

      </div>

      {/* Content */}
    
      <div>
        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Content</label>
        <RichTextEditor
          value={formData.blog_content}
          onChange={(html) => setFormData((prev) => ({ ...prev, blog_content: html }))}
          token={token}
        />
      </div>
    

      {/* Buttons */}
      <div className="flex gap-3 mt-6">
        <button
          type="submit"
          className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-3.5 rounded-2xl font-bold"
        >
          {isEdit ? "Update Blog" : "Publish Blog"}
        </button>

        <button
          type="button"
          onClick={onCancel}
          className="px-8 bg-slate-100 hover:bg-slate-200 py-3.5 rounded-2xl font-bold text-slate-600"
        >
          Cancel
        </button>
      </div>
    </form>
  );
};

export default BlogForm;