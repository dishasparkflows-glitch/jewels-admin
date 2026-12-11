import { useState, useEffect, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate, useParams } from 'react-router-dom';
import {
  HiOutlineArrowLeft,
  HiOutlinePhotograph,
  HiOutlinePencil,
  HiOutlineX,
  HiOutlineClock,
  HiOutlineSparkles,
  HiOutlineEye,
  HiOutlineCheckCircle,
  HiOutlineGlobeAlt,
  HiOutlineUser,
  HiOutlineTag,
} from 'react-icons/hi';
import toast from 'react-hot-toast';
import { blogsAPI, blogCategoriesAPI } from '../../api/services';
import { uploadWithPresignedUrl } from '../../utils/uploadWithPresignedUrl';
import RichTextEditor from '../../components/common/RichTextEditor';
import Dropdown from '../../components/common/Dropdown';
import ToggleSwitch from '../../components/common/ToggleSwitch';
import DatePicker from '../../components/common/DatePicker';
import { getUploadTriggerProps } from '../../utils/filePickerAutoOpen';
import { formatBytes, slugify, toInputDate } from '../../utils/formatters';
import { useTheme } from '../../contexts/ThemeContext';
import { getMediaUrl } from '../../utils/imageUrl';
import MediaAssetPreview from '../../components/common/MediaAssetPreview';

const BASE_READ_TIME_OPTIONS = [
  '1 min read',
  '2 min read',
  '3 min read',
  '4 min read',
  '5 min read',
  '7 min read',
  '10 min read',
  '15 min read',
];

export default function WriteBlogView() {
  const { companyName } = useTheme();
  const navigate = useNavigate();
  const { id } = useParams();
  const isEditing = Boolean(id);
  const fileInputRef = useRef(null);
  const titleInputRef = useRef(null);

  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [categories, setCategories] = useState([]);
  const [isEditingSlug, setIsEditingSlug] = useState(false);
  const [tagInput, setTagInput] = useState('');
  const [showPreview, setShowPreview] = useState(false);
  const [editorStats, setEditorStats] = useState({
    wordCount: 0,
    charCount: 0,
    estimatedMins: 1,
    readTimeString: '1 min read',
  });

  // Primary Form State
  const [formData, setFormData] = useState({
    title: '',
    slug: '',
    blogCategory: '',
    description: '',
    shortDescription: '',
    image: {
      url: '',
      key: '',
      alt: '',
      name: '',
      size: '',
    },
    readTime: '1 min read',
    status: 'active',
    publishDate: toInputDate(new Date()),
    author: '',
    tags: [],
    metaTitle: '',
    metaDescription: '',
    showInHomepage: true,
  });

  // Auto-resize headline textarea whenever title changes
  useEffect(() => {
    const el = titleInputRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [formData.title]);

  // Fetch categories
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const res = await blogCategoriesAPI.getLookup();
        const items = res.data?.data || [];
        setCategories(items);
        if (!isEditing && items.length > 0) {
          setFormData((prev) => ({
            ...prev,
            blogCategory: prev.blogCategory || items[0]._id,
          }));
        }
      } catch (err) {
        console.error('Failed to load blog categories:', err);
      }
    };
    fetchCategories();
  }, [isEditing]);

  // Fetch existing blog if in edit mode
  useEffect(() => {
    if (!id) return;
    const fetchBlog = async () => {
      try {
        setLoading(true);
        const res = await blogsAPI.getById(id);
        const blog = res.data?.data;
        if (blog) {
          const imgObj = blog.image || { url: '', key: '', alt: '', name: '', size: '' };

          setFormData({
            title: blog.basicInfo?.title || '',
            slug: blog.basicInfo?.slug || '',
            blogCategory: blog.blogCategory?._id || blog.blogCategory || '',
            description: blog.basicInfo?.description || '',
            shortDescription: blog.basicInfo?.shortDescription || '',
            image: {
              url: imgObj.url || '',
              key: imgObj.key || '',
              alt: imgObj.alt || '',
              name: imgObj.name || '',
              size: imgObj.size || '',
            },
            readTime: blog.basicInfo?.readTime || '1 min read',
            status: blog.status || 'active',
            publishDate: toInputDate(blog.basicInfo?.publishDate || blog.meta?.createdAt || new Date()),
            author: blog.basicInfo?.author || 'Admin',
            tags: Array.isArray(blog.tags)
              ? blog.tags
              : blog.tags
              ? blog.tags.split(',').map((t) => t.trim()).filter(Boolean)
              : [],
            metaTitle: blog.seo?.metaTitle || blog.basicInfo?.title || '',
            metaDescription: blog.seo?.metaDescription || blog.basicInfo?.shortDescription || '',
            showInHomepage: blog.showInHomepage !== undefined ? blog.showInHomepage : true,
          });
        }
      } catch (err) {
        console.error('Failed to fetch blog for editing:', err);
        toast.error('Could not load blog article');
        navigate('/blogs');
      } finally {
        setLoading(false);
      }
    };
    fetchBlog();
  }, [id, navigate]);

  // Handle title change & auto-generate slug using hyphens
  const handleTitleChange = (e) => {
    const title = e.target.value.replace(/[\r\n]+/g, ' ');
    const autoSlug = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+/, '');

    setFormData((prev) => ({
      ...prev,
      title,
      slug: isEditingSlug ? prev.slug : autoSlug,
      metaTitle:
        prev.metaTitle && prev.metaTitle !== `${prev.title} | ${companyName}`
          ? prev.metaTitle
          : title
          ? `${title} | ${companyName}`
          : '',
    }));
  };

  const handleRegenerateSlug = () => {
    const newSlug = slugify(formData.title || '');
    setIsEditingSlug(false);
    setFormData((prev) => ({ ...prev, slug: newSlug }));
    toast.success('URL slug regenerated from title');
  };

  // Add tag
  const handleAddTag = (tagToAdd) => {
    const clean = (tagToAdd || tagInput).trim().replace(/^,+|,+$/g, '');
    if (!clean) return;
    if (!formData.tags.includes(clean)) {
      setFormData((prev) => ({
        ...prev,
        tags: [...prev.tags, clean],
      }));
    }
    setTagInput('');
  };

  // Remove tag
  const handleRemoveTag = (tagToRemove) => {
    setFormData((prev) => ({
      ...prev,
      tags: prev.tags.filter((t) => t !== tagToRemove),
    }));
  };

  // Image Upload handler
  const handleImageFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image size must be less than 5 MB');
      return;
    }

    try {
      const loadingToast = toast.loading('Uploading featured image...');
      const uploaded = await uploadWithPresignedUrl(file, 'blog');
      toast.dismiss(loadingToast);

      if (uploaded?.url) {
        setFormData((prev) => ({
          ...prev,
          image: {
            url: uploaded.url,
            key: uploaded.key || '',
            alt: file.name.replace(/\.[^/.]+$/, ''),
            name: file.name,
            size: formatBytes(file.size),
          },
        }));
        toast.success('Featured image updated!');
      }
    } catch (err) {
      console.error('Image upload failed:', err);
      toast.error('Failed to upload image. Please try again.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  // Handle Submit (Draft or Published)
  const handleSubmit = async (targetStatus) => {
    if (!formData.title.trim()) {
      toast.error('Please enter an article title');
      return;
    }

    if (!formData.blogCategory) {
      toast.error('Please select a blog category');
      return;
    }

    const bodyPlainText = (formData.description || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/gi, ' ').trim();
    if (!bodyPlainText && !formData.description.includes('<img') && !formData.description.includes('<iframe')) {
      toast.error('Please enter article content');
      return;
    }

    const generatedSlug = formData.slug || slugify(formData.title);

    const payload = {
      blogCategory: formData.blogCategory,
      basicInfo: {
        title: formData.title.trim(),
        slug: generatedSlug,
        description: formData.description,
        shortDescription: formData.shortDescription,
        readTime: formData.readTime || '3 min read',
        publishDate: formData.publishDate ? new Date(formData.publishDate) : new Date(),
        author: formData.author || 'Admin',
      },
      seo: {
        metaTitle: formData.metaTitle || formData.title,
        metaDescription: formData.metaDescription || formData.shortDescription,
        metaKeywords: formData.tags || [],
      },
      image: {
        url: formData.image?.url || '',
        key: formData.image?.key || '',
        alt: formData.image?.alt || '',
      },
      status: targetStatus,
      tags: formData.tags,
      showInHomepage: formData.showInHomepage !== undefined ? formData.showInHomepage : true,
    };

    try {
      setSubmitting(true);
      if (isEditing) {
        await blogsAPI.update(id, payload);
        toast.success(
          targetStatus === 'active'
            ? 'Article published successfully!'
            : 'Article draft updated!'
        );
      } else {
        await blogsAPI.create(payload);
        toast.success(
          targetStatus === 'active'
            ? 'Article published to store!'
            : 'Article saved as draft!'
        );
      }
      navigate('/blogs');
    } catch (err) {
      console.error('Failed to save article:', err);
      toast.error(err.response?.data?.message || 'Failed to save article');
    } finally {
      setSubmitting(false);
    }
  };

  const readTimeOptions = useMemo(() => {
    const list = BASE_READ_TIME_OPTIONS.includes(formData.readTime)
      ? BASE_READ_TIME_OPTIONS
      : [formData.readTime, ...BASE_READ_TIME_OPTIONS].filter(Boolean);
    return list.map((opt) => ({ value: opt, label: opt }));
  }, [formData.readTime]);

  const selectedCategoryName = useMemo(() => {
    const found = categories.find((c) => c._id === formData.blogCategory);
    return found?.name || 'Editorial';
  }, [categories, formData.blogCategory]);

  const readinessChecks = useMemo(() => {
    const hasTitle = Boolean(formData.title?.trim());
    const hasCategory = Boolean(formData.blogCategory);
    const hasBody = editorStats.wordCount > 0 || (formData.description || '').includes('<img');
    const hasExcerpt = Boolean(formData.shortDescription?.trim());
    const hasCover = Boolean(formData.image?.url);
    return [
      { label: 'Headline', done: hasTitle, required: true },
      { label: 'Category', done: hasCategory, required: true },
      { label: 'Content', done: hasBody, required: true },
      { label: 'Excerpt', done: hasExcerpt, required: false },
      { label: 'Cover Image', done: hasCover, required: false },
    ];
  }, [formData.title, formData.blogCategory, formData.description, formData.shortDescription, formData.image?.url, editorStats.wordCount]);

  const completedReadinessCount = readinessChecks.filter((c) => c.done).length;
  const metaTitleLen = formData.metaTitle?.length || 0;
  const metaDescLen = formData.metaDescription?.length || 0;

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[500px]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-3 border-[#8b6f4e] border-t-transparent rounded-full animate-spin" />
          <p className="text-xs font-semibold text-stone-500">Loading editorial studio...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 pb-16 font-sans">
      {/* ─── Editorial Studio Top Bar ─── */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-3.5 border-b border-stone-200/80">
        <div className="flex items-center gap-3.5 min-w-0">
          <button
            type="button"
            onClick={() => navigate('/blogs')}
            className="w-10 h-10 rounded-xl bg-white border border-stone-200 hover:border-stone-300 hover:bg-stone-50 flex items-center justify-center text-stone-600 transition-colors shadow-2xs cursor-pointer shrink-0"
            title="Back to Blog Articles"
          >
            <HiOutlineArrowLeft className="w-5 h-5 stroke-[2.2]" />
          </button>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg sm:text-xl font-bold text-stone-900 tracking-tight">
                {isEditing ? 'Edit Blog Article' : 'Write Blog Article'}
              </h1>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                  formData.status === 'active'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-amber-50 text-amber-700 border-amber-200'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    formData.status === 'active' ? 'bg-emerald-500' : 'bg-amber-500'
                  }`}
                />
                {formData.status === 'active' ? 'Published' : 'Draft'}
              </span>
              <span className="hidden sm:inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-stone-100 text-stone-600">
                {editorStats.wordCount} words · {editorStats.readTimeString}
              </span>
            </div>
            <p className="text-xs text-stone-500 font-medium mt-0.5 truncate">
              Compose magazine-grade stories, jewellery care guides, and collection notes
            </p>
          </div>
        </div>

        {/* Top Right Studio Actions */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 w-full lg:w-auto">
          <button
            type="button"
            onClick={() => setShowPreview(true)}
            className="justify-center h-10 px-3.5 sm:px-4 rounded-xl bg-white border border-stone-200/90 hover:border-[#8b6f4e] hover:text-[#8b6f4e] text-stone-700 text-xs sm:text-[13px] font-medium transition-all shadow-2xs flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <HiOutlineEye className="w-4 h-4 shrink-0" />
            <span>Preview</span>
          </button>

          <button
            type="button"
            disabled={submitting}
            onClick={() => handleSubmit('inactive')}
            className="flex-1 sm:flex-initial justify-center h-10 px-4 sm:px-5 rounded-xl bg-white border border-stone-200/90 hover:border-stone-300 hover:bg-stone-50 active:bg-stone-100 text-stone-700 hover:text-stone-900 text-xs sm:text-[13px] font-medium transition-all shadow-2xs flex items-center gap-2 whitespace-nowrap cursor-pointer disabled:opacity-50 active:scale-[0.98]"
          >
            <svg
              className="w-4 h-4 text-stone-500 shrink-0"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
            </svg>
            <span>Save as Draft</span>
          </button>

          <button
            type="button"
            disabled={submitting}
            onClick={() => handleSubmit('active')}
            className="flex-1 sm:flex-initial justify-center h-10 px-4 sm:px-5 rounded-xl bg-[#96744f] hover:bg-[#856543] active:bg-[#785b3a] active:scale-[0.98] text-white text-xs sm:text-[13px] font-medium transition-all shadow-xs hover:shadow-md flex items-center gap-2 whitespace-nowrap cursor-pointer disabled:opacity-50"
          >
            <svg
              className="w-4 h-4 text-white shrink-0"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polygon points="22 2 15 22 11 13 2 9 22 2" />
              <line x1="22" y1="2" x2="11" y2="13" />
            </svg>
            <span>
              {submitting
                ? 'Publishing...'
                : isEditing
                ? 'Update & Publish'
                : 'Publish Article'}
            </span>
          </button>
        </div>
      </div>

      {/* ─── 2-Column Editorial Studio Layout ─── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* ═════════ LEFT 8 COLS: Editorial Document Canvas & SEO ═════════ */}
        <div className="lg:col-span-8 space-y-6">
          {/* Paper-Style Editorial Sheet */}
          <div className="bg-white rounded-2xl border border-stone-200/90 shadow-2xs overflow-hidden">
            {/* Top Metadata Bar: Category & Permalink */}
            <div className="px-5 sm:px-7 py-3.5 bg-[#fcfaf7] border-b border-stone-200/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              {/* Blog Category */}
              <div className="flex items-center gap-2.5 min-w-[200px]">
                <span className="text-[11px] font-bold uppercase tracking-wider text-stone-400 shrink-0">
                  Category <span className="text-rose-500">*</span>
                </span>
                <div className="flex-1 min-w-[160px]">
                  <Dropdown
                    value={formData.blogCategory}
                    onChange={(val) => setFormData((prev) => ({ ...prev, blogCategory: val }))}
                    options={categories.map((c) => ({
                      value: c._id,
                      label: c.name,
                    }))}
                    placeholder="Select Category"
                    buttonClassName="w-full h-9 px-3 rounded-lg border border-stone-200 text-xs font-semibold text-stone-800 bg-white shadow-2xs hover:border-[#8b6f4e]"
                    menuClassName="z-[70]"
                  />
                </div>
              </div>

              {/* Compact Permalink Bar */}
              <div className="flex items-center gap-1.5 flex-1 sm:max-w-md min-w-0">
                <div className="flex items-center flex-1 min-w-0 h-9 rounded-lg border border-stone-200 bg-white overflow-hidden">
                  <span className="px-2.5 h-full bg-stone-50 border-r border-stone-200 text-[11px] text-stone-500 font-mono flex items-center select-none shrink-0">
                    /blog/
                  </span>
                  <input
                    type="text"
                    value={formData.slug}
                    readOnly={!isEditingSlug}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]+/g, '-'),
                      }))
                    }
                    onBlur={() =>
                      setFormData((prev) => ({
                        ...prev,
                        slug: (prev.slug || '').replace(/^-+|-+$/g, ''),
                      }))
                    }
                    placeholder="article-slug"
                    className={`flex-1 min-w-0 h-full px-2.5 font-mono text-[11px] text-stone-700 outline-none ${
                      isEditingSlug ? 'bg-white' : 'bg-stone-50/40 cursor-default'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setIsEditingSlug(!isEditingSlug)}
                    title={isEditingSlug ? 'Lock slug' : 'Edit slug manually'}
                    className="h-full px-2.5 border-l border-stone-200 text-stone-400 hover:text-stone-700 hover:bg-stone-50 transition-colors cursor-pointer flex items-center justify-center shrink-0"
                  >
                    <HiOutlinePencil className={`w-3.5 h-3.5 ${isEditingSlug ? 'text-[#8b6f4e]' : ''}`} />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={handleRegenerateSlug}
                  title="Regenerate URL slug from title"
                  className="h-9 px-2.5 rounded-lg border border-stone-200 bg-white hover:border-[#8b6f4e] text-[11px] font-semibold text-[#8b6f4e] hover:bg-[#faf6f0] flex items-center gap-1 cursor-pointer transition-colors shrink-0"
                >
                  <HiOutlineSparkles className="w-3.5 h-3.5" />
                  <span className="hidden xl:inline">Sync</span>
                </button>
              </div>
            </div>

            {/* Editorial Headline & Excerpt Lead */}
            <div className="px-5 sm:px-7 pt-6 pb-5 space-y-4">
              {/* Article Title */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-stone-400">
                    Article Headline <span className="text-rose-500">*</span>
                  </label>
                  <span className="text-[11px] font-mono text-stone-400">
                    {formData.title?.length || 0} chars
                  </span>
                </div>
                <textarea
                  ref={titleInputRef}
                  rows={1}
                  required
                  placeholder="How to Care for Your 18K Gold and Diamond Jewellery at Home"
                  value={formData.title}
                  onChange={handleTitleChange}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') e.preventDefault();
                  }}
                  className="w-full py-1.5 text-xl sm:text-2xl lg:text-[26px] font-bold tracking-tight text-stone-900 placeholder:text-stone-300 placeholder:font-semibold bg-transparent border-0 border-b border-stone-200/80 focus:border-[#8b6f4e] outline-none resize-none overflow-hidden leading-snug transition-colors"
                />
              </div>

              {/* Short Excerpt / Editorial Lead */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-stone-400">
                    Short Excerpt / Editorial Summary <span className="text-rose-500">*</span>
                  </label>
                  <span
                    className={`text-[11px] font-mono ${
                      (formData.shortDescription?.length || 0) >= 150 ? 'text-amber-600' : 'text-stone-400'
                    }`}
                  >
                    {formData.shortDescription?.length || 0}/160
                  </span>
                </div>
                <textarea
                  rows={2}
                  maxLength={160}
                  placeholder="Write a concise opening summary that invites readers into the story and doubles as the article preview..."
                  value={formData.shortDescription}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      shortDescription: e.target.value,
                      metaDescription: prev.metaDescription || e.target.value,
                    }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200/90 bg-stone-50/50 hover:border-stone-300 focus:bg-white focus:border-[#8b6f4e] focus:ring-2 focus:ring-[#8b6f4e]/15 text-xs sm:text-[13.5px] text-stone-700 placeholder:text-stone-400 outline-none transition-all resize-y leading-relaxed"
                />
              </div>
            </div>

            {/* Article Body Editor */}
            <div>
              <div className="px-5 sm:px-7 pb-2 flex items-center justify-between">
                <label className="text-[11px] font-bold uppercase tracking-wider text-stone-400">
                  Article Body <span className="text-rose-500">*</span>
                </label>
                <span className="text-[11px] text-stone-400 hidden sm:inline">
                  Tip: Use <strong className="font-semibold text-stone-500">Outlines</strong> for ready templates or{' '}
                  <strong className="font-semibold text-stone-500">Focus</strong> for distraction-free writing
                </span>
              </div>

              <RichTextEditor
                variant="editorial"
                articleTitle={formData.title}
                value={formData.description}
                onChange={(html) => {
                  setFormData((prev) => ({ ...prev, description: html }));
                }}
                onStatsChange={setEditorStats}
                readTimeValue={formData.readTime}
                minHeight="460px"
                placeholder="Begin crafting your article here... Use headings (H2, H3), callout notes, images, or insert an editorial outline from the toolbar."
                onApplyReadTime={(calculatedTime) =>
                  setFormData((prev) => ({ ...prev, readTime: calculatedTime }))
                }
              />
            </div>
          </div>

          {/* ─── SEO Settings & Search Snippet Preview Card ─── */}
          <div className="bg-white rounded-2xl border border-stone-200/90 shadow-2xs p-5 sm:p-6 space-y-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-[#faf5ee] border border-[#e8ddce] flex items-center justify-center text-[#8b6f4e]">
                  <HiOutlineGlobeAlt className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-stone-900 tracking-tight">
                    SEO &amp; Search Appearance
                  </h3>
                  <p className="text-[11px] text-stone-500">
                    How this article appears in Google &amp; social shares
                  </p>
                </div>
              </div>
            </div>

            {/* Live Search Engine Preview */}
            <div className="rounded-xl border border-stone-200/80 bg-[#fcfbf9] p-4 space-y-1">
              <div className="text-[11px] text-stone-500 truncate font-mono">
                {companyName || 'Rare Jewels'} › blog › {formData.slug || 'article-slug'}
              </div>
              <div className="text-[15px] font-semibold text-[#1a0dab] leading-snug line-clamp-1">
                {formData.metaTitle || formData.title || 'Article Headline Preview'}
              </div>
              <p className="text-xs text-stone-600 leading-relaxed line-clamp-2">
                {formData.metaDescription ||
                  formData.shortDescription ||
                  'Your article summary will appear here in search engine results to entice readers to click.'}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4">
              {/* Meta Title */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-stone-700">Meta Title</label>
                  <span
                    className={`text-[11px] font-mono ${
                      metaTitleLen > 55 ? 'text-amber-600' : 'text-stone-400'
                    }`}
                  >
                    {metaTitleLen}/60
                  </span>
                </div>
                <textarea
                  rows={2}
                  maxLength={60}
                  placeholder={`How to Care for 18K Gold and Diamond Jewellery | ${companyName}`}
                  value={formData.metaTitle}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      metaTitle: e.target.value.replace(/[\r\n]+/g, ' '),
                    }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 hover:border-stone-300 focus:border-[#8b6f4e] focus:ring-2 focus:ring-[#8b6f4e]/15 text-xs sm:text-sm text-stone-800 outline-none transition-all resize-y shadow-2xs leading-relaxed"
                />
              </div>

              {/* Meta Description */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-stone-700">Meta Description</label>
                  <span
                    className={`text-[11px] font-mono ${
                      metaDescLen > 150 ? 'text-amber-600' : 'text-stone-400'
                    }`}
                  >
                    {metaDescLen}/160
                  </span>
                </div>
                <textarea
                  rows={3}
                  maxLength={160}
                  placeholder={`Learn expert tips on cleaning, storing and maintaining your 18K gold and diamond jewellery at home from ${companyName}.`}
                  value={formData.metaDescription}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, metaDescription: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 hover:border-stone-300 focus:border-[#8b6f4e] focus:ring-2 focus:ring-[#8b6f4e]/15 text-xs sm:text-sm text-stone-800 outline-none transition-all resize-y shadow-2xs leading-relaxed"
                />
              </div>
            </div>
          </div>
        </div>

        {/* ═════════ RIGHT 4 COLS: Sticky Publishing Studio Sidebar ═════════ */}
        <div className="lg:col-span-4 space-y-5 lg:sticky lg:top-4">
          {/* ─── 1. Article Readiness & Publishing Details ─── */}
          <div className="bg-white rounded-2xl border border-stone-200/90 shadow-2xs p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-stone-900 tracking-wide uppercase">
                Publishing Studio
              </h3>
              <span className="text-[11px] font-semibold text-[#8b6f4e] bg-[#faf5ee] border border-[#e8ddce] px-2 py-0.5 rounded-full">
                {completedReadinessCount}/{readinessChecks.length} ready
              </span>
            </div>

            {/* Readiness Pills */}
            <div className="flex flex-wrap gap-1.5 pb-3 border-b border-stone-100">
              {readinessChecks.map((item) => (
                <span
                  key={item.label}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium border ${
                    item.done
                      ? 'bg-emerald-50/70 text-emerald-700 border-emerald-200/80'
                      : 'bg-stone-50 text-stone-400 border-stone-200/80'
                  }`}
                >
                  <HiOutlineCheckCircle className="w-3 h-3 shrink-0" />
                  <span>{item.label}</span>
                </span>
              ))}
            </div>

            {/* Publication Status */}
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                Publication Status
              </label>
              <div className="h-10 px-3.5 rounded-xl border border-stone-200 bg-white shadow-2xs flex items-center justify-between">
                <span className="text-xs font-semibold text-stone-800">
                  {formData.status === 'active' ? 'Published (Live)' : 'Draft (Hidden)'}
                </span>
                <ToggleSwitch
                  checked={formData.status === 'active'}
                  onChange={(checked) =>
                    setFormData((prev) => ({ ...prev, status: checked ? 'active' : 'inactive' }))
                  }
                  size="sm"
                  ariaLabel="Publication Status"
                />
              </div>
            </div>

            {/* Feature on Homepage */}
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                Homepage Journal
              </label>
              <div className="h-10 px-3.5 rounded-xl border border-stone-200 bg-white shadow-2xs flex items-center justify-between">
                <span className="text-xs font-semibold text-stone-800">
                  {formData.showInHomepage ? 'Shown on Homepage' : 'Blog Archive Only'}
                </span>
                <ToggleSwitch
                  checked={Boolean(formData.showInHomepage)}
                  onChange={(checked) =>
                    setFormData((prev) => ({ ...prev, showInHomepage: checked }))
                  }
                  size="sm"
                  ariaLabel="Show on Homepage"
                />
              </div>
            </div>

            {/* Read Time */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-stone-700">Read Time</label>
                <button
                  type="button"
                  onClick={() => {
                    const clean = (formData.description || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
                    const words = clean ? clean.split(/\s+/).length : 0;
                    const mins = Math.max(1, Math.ceil(words / 200));
                    setFormData((prev) => ({ ...prev, readTime: `${mins} min read` }));
                    toast.success(`Calculated: ${mins} min read`);
                  }}
                  className="text-[11px] font-semibold text-[#8b6f4e] hover:underline cursor-pointer"
                >
                  Auto-calculate
                </button>
              </div>
              <Dropdown
                value={formData.readTime}
                onChange={(val) => setFormData((prev) => ({ ...prev, readTime: val }))}
                prefixIcon={<HiOutlineClock className="w-4 h-4 text-stone-400" />}
                options={readTimeOptions}
                buttonClassName="w-full h-10 px-3.5 rounded-xl border border-stone-200 text-xs font-medium text-stone-800 bg-white shadow-2xs hover:border-[#8b6f4e]"
                menuClassName="z-[60]"
              />
            </div>

            {/* Publish Date */}
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                Publish Date
              </label>
              <DatePicker
                value={formData.publishDate}
                onChange={(val) => setFormData((prev) => ({ ...prev, publishDate: val }))}
                placeholder="Select publish date"
                direction="down"
              />
            </div>

            {/* Author */}
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1.5">
                Author
              </label>
              <div className="relative">
                <HiOutlineUser className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Admin"
                  value={formData.author}
                  onChange={(e) => setFormData((prev) => ({ ...prev, author: e.target.value }))}
                  className="w-full h-10 pl-9 pr-3.5 rounded-xl border border-stone-200 hover:border-stone-300 focus:border-[#8b6f4e] text-xs font-medium text-stone-800 outline-none bg-white shadow-2xs"
                />
              </div>
            </div>

            {/* Tags (comma-separated interactive pills) */}
            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-stone-700 mb-1.5">
                <HiOutlineTag className="w-3.5 h-3.5 text-stone-400" />
                <span>Tags</span>
                <span className="text-stone-400 font-normal">(Enter or comma)</span>
              </label>
              <div className="min-h-11 p-2 rounded-xl border border-stone-200 hover:border-stone-300 focus-within:border-[#8b6f4e] bg-white shadow-2xs flex flex-wrap items-center gap-1.5 transition-colors">
                {formData.tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#faf5ee] border border-[#e8ddce] text-[11px] font-semibold text-[#8b6f4e]"
                  >
                    <span>{tag}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveTag(tag)}
                      className="hover:text-rose-600 transition-colors cursor-pointer"
                    >
                      <HiOutlineX className="w-3 h-3 stroke-[2.5]" />
                    </button>
                  </span>
                ))}
                <input
                  type="text"
                  placeholder={formData.tags.length === 0 ? 'Add a tag...' : 'Add tag...'}
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ',') {
                      e.preventDefault();
                      handleAddTag();
                    } else if (e.key === 'Backspace' && !tagInput && formData.tags.length > 0) {
                      handleRemoveTag(formData.tags[formData.tags.length - 1]);
                    }
                  }}
                  onBlur={() => handleAddTag()}
                  className="flex-1 min-w-[90px] h-7 px-1 text-xs text-stone-800 placeholder:text-stone-400 outline-none bg-transparent"
                />
              </div>
            </div>
          </div>

          {/* ─── 2. Featured Image Card ─── */}
          <div className="bg-white rounded-2xl border border-stone-200/90 shadow-2xs p-5 space-y-3.5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xs font-bold text-stone-900 tracking-wide uppercase">
                  Featured Cover
                </h3>
                <p className="text-[11px] text-stone-400 mt-0.5">Recommended 16:10 · Max 5 MB</p>
              </div>
              {formData.image?.url && (
                <button
                  type="button"
                  onClick={() =>
                    setFormData((prev) => ({
                      ...prev,
                      image: { url: '', key: '', alt: '', name: '', size: '' },
                    }))
                  }
                  className="text-stone-400 hover:text-rose-600 transition-colors cursor-pointer"
                  title="Remove image"
                >
                  <HiOutlineX className="w-4 h-4" />
                </button>
              )}
            </div>

            <input
              type="file"
              ref={fileInputRef}
              accept="image/*"
              className="hidden"
              onChange={handleImageFileChange}
            />

            {formData.image?.url ? (
              <div className="space-y-3">
                <div className="relative rounded-xl overflow-hidden border border-stone-200 aspect-[16/10] bg-stone-100 group shadow-2xs">
                  <MediaAssetPreview
                    url={getMediaUrl(formData.image.url)}
                    alt={formData.image.alt || 'Featured Preview'}
                    mode="thumb"
                    className="w-full h-full object-cover"
                  />

                  <div className="absolute top-2.5 left-2.5">
                    <button
                      type="button"
                      onClick={() =>
                        setFormData((prev) => ({
                          ...prev,
                          image: { url: '', key: '', alt: '', name: '', size: '' },
                        }))
                      }
                      className="w-6 h-6 rounded-full bg-stone-900/60 hover:bg-rose-600 text-white flex items-center justify-center transition-colors shadow-sm cursor-pointer"
                      title="Delete Image"
                    >
                      <HiOutlineX className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="absolute top-2.5 right-2.5">
                    <button
                      type="button"
                      data-upload-trigger="true"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-2.5 py-1 rounded-lg bg-white/90 hover:bg-white text-stone-800 text-xs font-semibold backdrop-blur-xs flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
                    >
                      <HiOutlinePencil className="w-3.5 h-3.5" />
                      <span>Replace</span>
                    </button>
                  </div>
                </div>

                {/* Image Alt Text */}
                <div>
                  <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                    Cover Alt Text (SEO)
                  </label>
                  <input
                    type="text"
                    placeholder="Describe this image for accessibility & search..."
                    value={formData.image.alt || ''}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        image: { ...prev.image, alt: e.target.value },
                      }))
                    }
                    className="w-full h-9 px-3 rounded-lg border border-stone-200 focus:border-[#8b6f4e] text-xs text-stone-800 outline-none bg-white"
                  />
                </div>
              </div>
            ) : (
              <div
                {...getUploadTriggerProps(() => fileInputRef.current?.click())}
                onClick={() => fileInputRef.current?.click()}
                className="rounded-xl border-2 border-dashed border-stone-200 hover:border-[#8b6f4e] focus:outline-none focus:border-[#8b6f4e] focus:ring-2 focus:ring-[#8b6f4e]/25 p-6 text-center cursor-pointer transition-colors bg-stone-50/50 hover:bg-[#fcfaf7] group flex flex-col items-center justify-center gap-2"
              >
                <div className="w-10 h-10 rounded-xl bg-white border border-stone-200 flex items-center justify-center text-stone-400 group-hover:text-[#8b6f4e] group-hover:scale-105 transition-all shadow-2xs">
                  <HiOutlinePhotograph className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-bold text-stone-800">Upload Cover Image</p>
                  <p className="text-[11px] text-stone-400 mt-0.5">JPG, PNG, or WEBP</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ─── Editorial Reader Preview Modal ─── */}
      {showPreview &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-[120] bg-stone-900/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6"
            onClick={() => setShowPreview(false)}
          >
            <div
              className="w-full max-w-4xl max-h-[90vh] bg-white rounded-2xl shadow-2xl border border-stone-200 flex flex-col overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Preview Top Bar */}
              <div className="px-5 sm:px-7 py-3.5 bg-[#fcfaf7] border-b border-stone-200 flex items-center justify-between gap-4 shrink-0">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#faf5ee] border border-[#e8ddce] text-[11px] font-bold text-[#8b6f4e]">
                    <HiOutlineEye className="w-3.5 h-3.5" />
                    Article Reader Preview
                  </span>
                  <span className="hidden sm:inline text-xs text-stone-400 font-mono">
                    /blog/{formData.slug || 'article-slug'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowPreview(false)}
                  className="w-8 h-8 rounded-lg hover:bg-stone-200/70 text-stone-500 hover:text-stone-900 flex items-center justify-center cursor-pointer transition-colors"
                >
                  <HiOutlineX className="w-4 h-4" />
                </button>
              </div>

              {/* Magazine Layout Scroll Area */}
              <div className="flex-1 overflow-y-auto px-6 sm:px-14 py-8 sm:py-10 bg-white">
                <article className="max-w-2xl mx-auto space-y-6">
                  <div className="text-center space-y-3">
                    <span className="inline-block px-3 py-1 rounded-full bg-[#faf5ee] border border-[#e8ddce] text-[11px] font-bold uppercase tracking-wider text-[#8b6f4e]">
                      {selectedCategoryName}
                    </span>
                    <h1 className="text-2xl sm:text-4xl font-bold text-stone-900 tracking-tight leading-tight">
                      {formData.title?.trim() || 'Untitled Editorial Article'}
                    </h1>
                    {formData.shortDescription?.trim() && (
                      <p className="text-sm sm:text-base text-stone-500 leading-relaxed max-w-xl mx-auto">
                        {formData.shortDescription}
                      </p>
                    )}
                    <div className="flex flex-wrap items-center justify-center gap-2.5 text-xs text-stone-500 pt-1">
                      <span className="font-semibold text-stone-800">
                        {formData.author?.trim() || 'Admin'}
                      </span>
                      <span>•</span>
                      <span>{formData.publishDate || toInputDate(new Date())}</span>
                      <span>•</span>
                      <span className="text-[#8b6f4e] font-semibold">
                        {formData.readTime || editorStats.readTimeString}
                      </span>
                    </div>
                  </div>

                  {formData.image?.url && (
                    <div className="rounded-2xl overflow-hidden border border-stone-200 aspect-[16/9] bg-stone-100 shadow-xs">
                      <MediaAssetPreview
                        url={getMediaUrl(formData.image.url)}
                        alt={formData.image.alt || formData.title || 'Article Cover'}
                        mode="thumb"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}

                  {formData.description ? (
                    <div
                      className="rich-editor-content text-[15.5px] text-stone-800 leading-[1.8] pt-2"
                      dangerouslySetInnerHTML={{ __html: formData.description }}
                    />
                  ) : (
                    <p className="text-sm italic text-stone-400 text-center py-8">
                      No article body written yet.
                    </p>
                  )}

                  {formData.tags.length > 0 && (
                    <div className="pt-6 border-t border-stone-200 flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-stone-500 mr-1">Tags:</span>
                      {formData.tags.map((tag) => (
                        <span
                          key={tag}
                          className="px-2.5 py-1 rounded-full bg-stone-100 text-stone-700 text-xs font-medium"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  )}
                </article>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
