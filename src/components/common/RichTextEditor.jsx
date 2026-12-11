import { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  HiOutlineLink,
  HiOutlinePhotograph,
  HiOutlineEye,
  HiOutlineSparkles,
  HiOutlineVideoCamera,
  HiOutlineTable,
  HiOutlineTemplate,
  HiOutlineCheck,
  HiOutlineX,
} from 'react-icons/hi';
import {
  MdFormatBold,
  MdFormatItalic,
  MdFormatUnderlined,
  MdStrikethroughS,
  MdFormatListBulleted,
  MdFormatListNumbered,
  MdFormatQuote,
  MdFormatAlignLeft,
  MdFormatAlignCenter,
  MdFormatAlignRight,
  MdFormatClear,
  MdHorizontalRule,
  MdUndo,
  MdRedo,
  MdFullscreen,
  MdFullscreenExit,
} from 'react-icons/md';
import toast from 'react-hot-toast';
import { uploadWithPresignedUrl } from '../../utils/uploadWithPresignedUrl';

const EDITORIAL_TEMPLATES = [
  {
    id: 'care-guide',
    title: 'Jewellery Care Guide',
    description: 'Intro, cleaning ritual steps, expert tip & care table',
    html: `<h2>The Art of Everyday Care</h2><p>Fine jewellery is crafted to accompany life's most meaningful moments. With a few mindful rituals at home, your 18K gold and diamond creations will retain their mirror polish and fiery brilliance for generations.</p><h3>Gentle At-Home Cleaning Ritual</h3><ol><li><strong>Prepare a mild bath:</strong> Combine lukewarm water with two drops of gentle, phosphate-free soap in a soft porcelain bowl.</li><li><strong>Soak briefly:</strong> Let your piece rest for 10 to 15 minutes to loosen everyday lotions and oils from beneath the setting.</li><li><strong>Brush with precision:</strong> Use an ultra-soft bristle brush around prongs and gallery details, rinse with clean lukewarm water, and pat dry with a lint-free microfibre cloth.</li></ol><blockquote style="display: flex; gap: 12px; align-items: flex-start; padding: 16px 20px; background: #faf5ee; border-left: 4px solid #8b6f4e; border-radius: 12px; margin: 20px 0; color: #785327;"><span style="font-size: 18px; line-height: 1;">💡</span><span style="font-size: 0.95rem; line-height: 1.5;">Store each piece individually inside a fabric-lined pouch or compartmentalised jewellery box so diamonds never graze softer gold surfaces.</span></blockquote><table style="width: 100%; border-collapse: collapse; margin: 1.5rem 0; font-size: 0.875rem;"><thead><tr style="background: #faf6f0; border-bottom: 2px solid #e8ddce; text-align: left;"><th style="padding: 10px 14px; font-weight: 600; color: #785327;">Material</th><th style="padding: 10px 14px; font-weight: 600; color: #785327;">Recommended Care</th></tr></thead><tbody><tr style="border-bottom: 1px solid #f0eae1;"><td style="padding: 10px 14px; color: #44403c;">18K Solid Gold</td><td style="padding: 10px 14px; color: #44403c;">Warm soapy water soak &amp; chamois buff</td></tr><tr style="border-bottom: 1px solid #f0eae1;"><td style="padding: 10px 14px; color: #44403c;">Lab-Grown &amp; Natural Diamonds</td><td style="padding: 10px 14px; color: #44403c;">Soft brush beneath the pavilion &amp; annual prong check</td></tr></tbody></table><p><br></p>`,
  },
  {
    id: 'buying-guide',
    title: 'Diamond & Styling Guide',
    description: 'Structured buyer considerations, checklist & verdict',
    html: `<h2>Choosing a Piece That Speaks to You</h2><p>Whether selecting an engagement solitaire or curating an everyday heirloom stack, understanding proportions, metal tone, and stone cut makes every decision effortless.</p><h3>Three Pillars of Timeless Selection</h3><ul><li><strong>Cut &amp; Light Performance:</strong> Prioritise well-proportioned facets that maximise scintillation in both daylight and evening warmth.</li><li><strong>Metal Harmony:</strong> Yellow gold lends classic heirloom warmth, rose gold flatters subtle undertones, and platinum or white gold amplifies icy brightness.</li><li><strong>Everyday Comfort:</strong> Look for low-profile settings and smooth interior comfort-fit bands for pieces worn daily.</li></ul><blockquote style="display: flex; gap: 12px; align-items: flex-start; padding: 16px 20px; background: #faf5ee; border-left: 4px solid #8b6f4e; border-radius: 12px; margin: 20px 0; color: #785327;"><span style="font-size: 18px; line-height: 1;">✨</span><span style="font-size: 0.95rem; line-height: 1.5;">When layering necklaces or rings, vary texture and scale slightly so each creation catches the light individually.</span></blockquote><p><br></p>`,
  },
  {
    id: 'brand-story',
    title: 'Editorial Feature Story',
    description: 'Narrative opening, craftsmanship spotlight & closing note',
    html: `<h2>Inspired by Architecture, Crafted by Hand</h2><p>Every signature collection begins long before the first sketch touches paper—shaped by natural light, architectural symmetry, and decades of master goldsmithing heritage.</p><h3>From Bench Sketch to Mirror Finish</h3><p>Each mounting is carefully sculpted for balance on the skin, allowing precious metal to frame the gemstone lightly without overwhelming its silhouette. Hand-set micro-pavé accents complete the piece with unmistakable radiance.</p><hr /><p><em>Explore our newest creations in the atelier or book a private styling consultation with our specialists.</em></p><p><br></p>`,
  },
];

const EMPTY_FORMATS = {
  block: 'p',
  bold: false,
  italic: false,
  underline: false,
  strikeThrough: false,
  insertUnorderedList: false,
  insertOrderedList: false,
  justifyLeft: false,
  justifyCenter: false,
  justifyRight: false,
};

function ToolbarButton({
  title,
  active = false,
  disabled = false,
  onClick,
  children,
  className = '',
}) {
  return (
    <button
      type="button"
      title={title}
      disabled={disabled}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={`w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer transition-all disabled:opacity-40 disabled:cursor-not-allowed ${
        active
          ? 'bg-[#8b6f4e]/15 text-[#8b6f4e] ring-1 ring-[#8b6f4e]/30'
          : 'text-stone-600 hover:bg-stone-200/70 hover:text-stone-900'
      } ${className}`}
    >
      {children}
    </button>
  );
}

export default function RichTextEditor({
  value = '',
  onChange,
  placeholder = 'Write your rich luxury blog content here...',
  minHeight = '320px',
  onApplyReadTime,
  variant = 'default',
  articleTitle = '',
  showTemplates = true,
  onStatsChange,
  readTimeValue,
}) {
  const editorRef = useRef(null);
  const fileInputRef = useRef(null);
  const templateMenuRef = useRef(null);

  const [isHtmlMode, setIsHtmlMode] = useState(false);
  const [isFocusMode, setIsFocusMode] = useState(false);
  const [htmlContent, setHtmlContent] = useState(value || '');
  const [activeFormats, setActiveFormats] = useState(EMPTY_FORMATS);

  const [showLinkModal, setShowLinkModal] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const [linkText, setLinkText] = useState('');

  const [uploadingImage, setUploadingImage] = useState(false);
  const [showImageModal, setShowImageModal] = useState(false);
  const [imageUrl, setImageUrl] = useState('');
  const [imageAlt, setImageAlt] = useState('');

  const [showVideoModal, setShowVideoModal] = useState(false);
  const [videoUrl, setVideoUrl] = useState('');

  const [showTemplateMenu, setShowTemplateMenu] = useState(false);
  const [savedSelection, setSavedSelection] = useState(null);

  // Sync internal state when external value changes while not typing
  useEffect(() => {
    if (editorRef.current && !isHtmlMode) {
      if (editorRef.current.innerHTML !== (value || '')) {
        editorRef.current.innerHTML = value || '';
      }
    }
    setHtmlContent(value || '');
  }, [value, isHtmlMode]);

  // Calculate words, characters & estimated read time
  const plainText = (htmlContent || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/gi, ' ').replace(/\s+/g, ' ').trim();
  const wordCount = plainText ? plainText.split(/\s+/).length : 0;
  const charCount = plainText.length;
  const estimatedMins = Math.max(1, Math.ceil(wordCount / 200));
  const readTimeString = `${estimatedMins} min read`;

  const onStatsChangeRef = useRef(onStatsChange);
  onStatsChangeRef.current = onStatsChange;

  useEffect(() => {
    onStatsChangeRef.current?.({ wordCount, charCount, estimatedMins, readTimeString });
  }, [wordCount, charCount, estimatedMins, readTimeString]);

  // Escape exits Focus/Zen mode
  useEffect(() => {
    if (!isFocusMode) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape' && !showLinkModal && !showImageModal && !showVideoModal) {
        setIsFocusMode(false);
      }
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [isFocusMode, showLinkModal, showImageModal, showVideoModal]);

  // Close template menu on outside click
  useEffect(() => {
    if (!showTemplateMenu) return undefined;
    const handleOutside = (e) => {
      if (templateMenuRef.current && !templateMenuRef.current.contains(e.target)) {
        setShowTemplateMenu(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [showTemplateMenu]);

  const updateActiveFormats = useCallback(() => {
    if (isHtmlMode || !editorRef.current) return;
    const sel = window.getSelection();
    if (!sel || !sel.rangeCount) return;
    const anchor = sel.anchorNode;
    if (!anchor || !editorRef.current.contains(anchor)) return;

    try {
      const rawBlock = (document.queryCommandValue('formatBlock') || '').toLowerCase().replace(/[<>]/g, '');
      const normalizedBlock = ['h1', 'h2', 'h3', 'blockquote'].includes(rawBlock) ? rawBlock : 'p';

      setActiveFormats({
        block: normalizedBlock,
        bold: document.queryCommandState('bold'),
        italic: document.queryCommandState('italic'),
        underline: document.queryCommandState('underline'),
        strikeThrough: document.queryCommandState('strikeThrough'),
        insertUnorderedList: document.queryCommandState('insertUnorderedList'),
        insertOrderedList: document.queryCommandState('insertOrderedList'),
        justifyLeft: document.queryCommandState('justifyLeft'),
        justifyCenter: document.queryCommandState('justifyCenter'),
        justifyRight: document.queryCommandState('justifyRight'),
      });
    } catch {
      // Ignore queryCommand errors in edge browser selections
    }
  }, [isHtmlMode]);

  useEffect(() => {
    document.addEventListener('selectionchange', updateActiveFormats);
    return () => document.removeEventListener('selectionchange', updateActiveFormats);
  }, [updateActiveFormats]);

  const saveSelection = () => {
    if (window.getSelection) {
      const sel = window.getSelection();
      if (sel.getRangeAt && sel.rangeCount) {
        setSavedSelection(sel.getRangeAt(0));
      }
    }
  };

  const restoreSelection = () => {
    if (savedSelection && window.getSelection) {
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(savedSelection);
    }
  };

  const handleEditorInput = useCallback(() => {
    if (!editorRef.current) return;
    const html = editorRef.current.innerHTML;
    setHtmlContent(html);
    onChange?.(html);
    updateActiveFormats();
  }, [onChange, updateActiveFormats]);

  const exec = (command, val = null) => {
    if (isHtmlMode) return;
    editorRef.current?.focus();
    document.execCommand(command, false, val);
    handleEditorInput();
  };

  const handleHtmlAreaChange = (e) => {
    const newHtml = e.target.value;
    setHtmlContent(newHtml);
    onChange?.(newHtml);
  };

  const toggleHtmlMode = () => {
    if (!isHtmlMode) {
      if (editorRef.current) {
        setHtmlContent(editorRef.current.innerHTML);
      }
      setIsHtmlMode(true);
    } else {
      setIsHtmlMode(false);
      setTimeout(() => {
        if (editorRef.current) {
          editorRef.current.innerHTML = htmlContent;
        }
      }, 0);
    }
  };

  const handleFormatBlock = (tag) => {
    if (isHtmlMode) return;
    if (tag === 'p') {
      exec('formatBlock', '<p>');
    } else if (tag === 'blockquote') {
      exec('formatBlock', '<blockquote>');
    } else {
      exec('formatBlock', `<${tag}>`);
    }
  };

  const openLinkDialog = () => {
    saveSelection();
    const sel = window.getSelection()?.toString() || '';
    setLinkText(sel);
    setLinkUrl('');
    setShowLinkModal(true);
  };

  const handleInsertLink = (e) => {
    e.preventDefault();
    if (!linkUrl) {
      toast.error('Please enter a URL');
      return;
    }
    restoreSelection();
    const safeUrl = linkUrl.startsWith('http://') || linkUrl.startsWith('https://') || linkUrl.startsWith('/')
      ? linkUrl
      : `https://${linkUrl}`;

    if (linkText && (!savedSelection || savedSelection.collapsed)) {
      exec(
        'insertHTML',
        `<a href="${safeUrl}" target="_blank" rel="noopener noreferrer" style="color:#8b6f4e; text-decoration:underline; text-underline-offset:3px;">${linkText}</a>`
      );
    } else {
      exec('createLink', safeUrl);
    }
    setShowLinkModal(false);
    setLinkUrl('');
    setLinkText('');
  };

  const handleInsertImageUrl = (e) => {
    e.preventDefault();
    if (!imageUrl) {
      toast.error('Please enter an image URL');
      return;
    }
    restoreSelection();
    const imgHtml = `<figure style="margin: 1.5rem 0; text-align: center;"><img src="${imageUrl}" alt="${imageAlt || 'Blog image'}" style="max-width: 100%; height: auto; border-radius: 12px; box-shadow: 0 4px 20px rgba(0,0,0,0.06); margin: 0 auto; display: block;" />${imageAlt ? `<figcaption style="margin-top: 0.5rem; font-size: 0.85rem; color: #78716c; font-style: italic;">${imageAlt}</figcaption>` : ''}</figure><p><br></p>`;
    exec('insertHTML', imgHtml);
    setShowImageModal(false);
    setImageUrl('');
    setImageAlt('');
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setUploadingImage(true);
      const loadingToast = toast.loading('Uploading image to cloud storage...');
      const uploaded = await uploadWithPresignedUrl(file, 'blog');
      toast.dismiss(loadingToast);

      if (uploaded?.url) {
        editorRef.current?.focus();
        restoreSelection();
        const imgHtml = `<figure style="margin: 1.5rem 0; text-align: center;"><img src="${uploaded.url}" alt="${file.name.replace(/\.[^/.]+$/, '')}" style="max-width: 100%; height: auto; border-radius: 12px; box-shadow: 0 4px 20px rgba(0,0,0,0.06); margin: 0 auto; display: block;" /></figure><p><br></p>`;
        exec('insertHTML', imgHtml);
        setShowImageModal(false);
        toast.success('Image uploaded and inserted into article!');
      }
    } catch (err) {
      console.error('Image upload failed:', err);
      toast.error('Failed to upload image. Please try again.');
    } finally {
      setUploadingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleInsertTable = () => {
    if (isHtmlMode) return;
    restoreSelection();
    const tableHtml = `<table style="width: 100%; border-collapse: collapse; margin: 1.5rem 0; font-size: 0.875rem;"><thead><tr style="background: #faf6f0; border-bottom: 2px solid #e8ddce; text-align: left;"><th style="padding: 10px 14px; font-weight: 600; color: #785327;">Specification</th><th style="padding: 10px 14px; font-weight: 600; color: #785327;">Recommended Care</th></tr></thead><tbody><tr style="border-bottom: 1px solid #f0eae1;"><td style="padding: 10px 14px; color: #44403c;">18K Solid Gold</td><td style="padding: 10px 14px; color: #44403c;">Warm soapy water soak</td></tr><tr style="border-bottom: 1px solid #f0eae1;"><td style="padding: 10px 14px; color: #44403c;">Natural Diamonds</td><td style="padding: 10px 14px; color: #44403c;">Gentle ultrasonic or soft brush</td></tr></tbody></table><p><br></p>`;
    exec('insertHTML', tableHtml);
    toast.success('Inserted care guide table');
  };

  const openVideoDialog = () => {
    if (isHtmlMode) return;
    saveSelection();
    setVideoUrl('');
    setShowVideoModal(true);
  };

  const handleInsertVideoSubmit = (e) => {
    e.preventDefault();
    const raw = videoUrl.trim();
    if (!raw) {
      toast.error('Please enter a video URL');
      return;
    }
    restoreSelection();
    let videoHtml = '';
    if (raw.includes('youtube.com') || raw.includes('youtu.be')) {
      const vidId = raw.includes('v=')
        ? raw.split('v=')[1]?.split('&')[0]
        : raw.split('/').pop()?.split('?')[0];
      videoHtml = `<div style="position: relative; padding-bottom: 56.25%; height: 0; overflow: hidden; max-width: 100%; margin: 1.5rem 0; border-radius: 12px; box-shadow: 0 4px 20px rgba(0,0,0,0.08);"><iframe src="https://www.youtube.com/embed/${vidId}" style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; border:0;" allowfullscreen></iframe></div><p><br></p>`;
    } else if (raw.includes('vimeo.com')) {
      const vimeoId = raw.split('/').pop()?.split('?')[0];
      videoHtml = `<div style="position: relative; padding-bottom: 56.25%; height: 0; overflow: hidden; max-width: 100%; margin: 1.5rem 0; border-radius: 12px; box-shadow: 0 4px 20px rgba(0,0,0,0.08);"><iframe src="https://player.vimeo.com/video/${vimeoId}" style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; border:0;" allowfullscreen></iframe></div><p><br></p>`;
    } else {
      videoHtml = `<video controls style="width: 100%; max-height: 400px; border-radius: 12px; margin: 1.5rem 0;"><source src="${raw}" type="video/mp4" /></video><p><br></p>`;
    }
    exec('insertHTML', videoHtml);
    setShowVideoModal(false);
    setVideoUrl('');
    toast.success('Video embedded into article!');
  };

  const handleInsertCallout = () => {
    if (isHtmlMode) return;
    restoreSelection();
    const quoteHtml = `<blockquote style="display: flex; gap: 12px; align-items: flex-start; padding: 16px 20px; background: #faf5ee; border-left: 4px solid #8b6f4e; border-radius: 12px; margin: 20px 0; color: #785327;"><span style="font-size: 18px; line-height: 1;">💡</span><span style="font-size: 0.95rem; line-height: 1.5;">Store each piece in its individual velvet jewellery box to prevent delicate metals from coming into contact with one another.</span></blockquote><p><br></p>`;
    exec('insertHTML', quoteHtml);
    toast.success('Inserted callout note');
  };

  const handleInsertTemplate = (tpl) => {
    setShowTemplateMenu(false);
    if (isHtmlMode) return;

    if (!plainText && editorRef.current) {
      editorRef.current.focus();
      editorRef.current.innerHTML = tpl.html;
      handleEditorInput();
      toast.success(`Loaded "${tpl.title}" structure`);
      return;
    }

    editorRef.current?.focus();
    restoreSelection();
    exec('insertHTML', tpl.html);
    toast.success(`Inserted "${tpl.title}" structure`);
  };

  const isEditorial = variant === 'editorial';
  const isReadTimeSynced = readTimeValue && readTimeValue === readTimeString;

  const rootContainerClass = isFocusMode
    ? 'fixed inset-0 z-[100] bg-[#f7f5f0] flex flex-col overflow-hidden'
    : isEditorial
    ? 'w-full bg-white flex flex-col'
    : 'w-full border border-stone-200/90 rounded-2xl bg-white overflow-hidden shadow-xs focus-within:border-[#8b6f4e] transition-colors';

  return (
    <div className={rootContainerClass}>
      {/* Focus Mode Studio Top Header */}
      {isFocusMode && (
        <div className="bg-white/95 backdrop-blur-sm border-b border-stone-200 px-5 sm:px-8 py-3 flex items-center justify-between gap-4 shrink-0">
          <div className="min-w-0 flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#faf5ee] border border-[#e8ddce] text-[11px] font-bold text-[#8b6f4e] uppercase tracking-wider shrink-0">
              Focus Studio
            </span>
            <p className="text-sm font-bold text-stone-900 truncate">
              {articleTitle?.trim() || 'Untitled Article'}
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden sm:inline text-xs font-medium text-stone-500">
              {wordCount} words · {readTimeString}
            </span>
            <button
              type="button"
              onClick={() => setIsFocusMode(false)}
              className="h-8 px-3 rounded-lg bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <MdFullscreenExit className="w-4 h-4" />
              <span>Exit Focus</span>
            </button>
          </div>
        </div>
      )}

      {/* ─── Editorial Formatting Toolbar ─── */}
      <div
        className={`bg-[#fcfaf7] border-b border-stone-200/80 px-3 sm:px-4 py-2 flex flex-wrap items-center gap-1 text-stone-700 select-none ${
          isFocusMode ? 'justify-center shrink-0 shadow-2xs' : isEditorial ? 'border-t border-stone-200/70' : ''
        }`}
      >
        {/* Undo / Redo */}
        <ToolbarButton title="Undo (Ctrl+Z)" disabled={isHtmlMode} onClick={() => exec('undo')}>
          <MdUndo className="w-4 h-4" />
        </ToolbarButton>
        <ToolbarButton title="Redo (Ctrl+Y)" disabled={isHtmlMode} onClick={() => exec('redo')}>
          <MdRedo className="w-4 h-4" />
        </ToolbarButton>

        <div className="w-[1px] h-4 bg-stone-200 mx-1" />

        {/* Style Dropdown */}
        <select
          title="Text Style"
          disabled={isHtmlMode}
          value={activeFormats.block}
          onChange={(e) => handleFormatBlock(e.target.value)}
          className="h-7 px-2.5 text-xs font-semibold text-stone-700 bg-white border border-stone-200 rounded-lg focus:outline-none focus:border-[#8b6f4e] cursor-pointer disabled:opacity-40"
        >
          <option value="p">Paragraph</option>
          <option value="h1">Heading 1</option>
          <option value="h2">Heading 2</option>
          <option value="h3">Heading 3</option>
          <option value="blockquote">Quote Block</option>
        </select>

        <div className="w-[1px] h-4 bg-stone-200 mx-1" />

        {/* Inline Formatting */}
        <ToolbarButton
          title="Bold (Ctrl+B)"
          active={activeFormats.bold}
          disabled={isHtmlMode}
          onClick={() => exec('bold')}
        >
          <MdFormatBold className="w-4 h-4" />
        </ToolbarButton>

        <ToolbarButton
          title="Italic (Ctrl+I)"
          active={activeFormats.italic}
          disabled={isHtmlMode}
          onClick={() => exec('italic')}
        >
          <MdFormatItalic className="w-4 h-4" />
        </ToolbarButton>

        <ToolbarButton
          title="Underline (Ctrl+U)"
          active={activeFormats.underline}
          disabled={isHtmlMode}
          onClick={() => exec('underline')}
        >
          <MdFormatUnderlined className="w-4 h-4" />
        </ToolbarButton>

        <ToolbarButton
          title="Strikethrough"
          active={activeFormats.strikeThrough}
          disabled={isHtmlMode}
          onClick={() => exec('strikeThrough')}
        >
          <MdStrikethroughS className="w-4 h-4" />
        </ToolbarButton>

        <ToolbarButton
          title="Clear Formatting"
          disabled={isHtmlMode}
          onClick={() => exec('removeFormat')}
        >
          <MdFormatClear className="w-4 h-4" />
        </ToolbarButton>

        <div className="w-[1px] h-4 bg-stone-200 mx-1" />

        {/* Alignment */}
        <ToolbarButton
          title="Align Left"
          active={activeFormats.justifyLeft}
          disabled={isHtmlMode}
          onClick={() => exec('justifyLeft')}
        >
          <MdFormatAlignLeft className="w-4 h-4" />
        </ToolbarButton>
        <ToolbarButton
          title="Align Center"
          active={activeFormats.justifyCenter}
          disabled={isHtmlMode}
          onClick={() => exec('justifyCenter')}
        >
          <MdFormatAlignCenter className="w-4 h-4" />
        </ToolbarButton>
        <ToolbarButton
          title="Align Right"
          active={activeFormats.justifyRight}
          disabled={isHtmlMode}
          onClick={() => exec('justifyRight')}
        >
          <MdFormatAlignRight className="w-4 h-4" />
        </ToolbarButton>

        <div className="w-[1px] h-4 bg-stone-200 mx-1" />

        {/* Lists */}
        <ToolbarButton
          title="Numbered List"
          active={activeFormats.insertOrderedList}
          disabled={isHtmlMode}
          onClick={() => exec('insertOrderedList')}
        >
          <MdFormatListNumbered className="w-4 h-4" />
        </ToolbarButton>

        <ToolbarButton
          title="Bulleted List"
          active={activeFormats.insertUnorderedList}
          disabled={isHtmlMode}
          onClick={() => exec('insertUnorderedList')}
        >
          <MdFormatListBulleted className="w-4 h-4" />
        </ToolbarButton>

        <div className="w-[1px] h-4 bg-stone-200 mx-1" />

        {/* Media, Links, Divider, Callout, Table */}
        <ToolbarButton title="Insert Link" disabled={isHtmlMode} onClick={openLinkDialog}>
          <HiOutlineLink className="w-4 h-4" />
        </ToolbarButton>

        <input
          type="file"
          ref={fileInputRef}
          accept="image/*"
          className="hidden"
          onChange={handleFileUpload}
        />
        <ToolbarButton
          title="Upload or Insert Image"
          disabled={isHtmlMode || uploadingImage}
          onClick={() => {
            saveSelection();
            setShowImageModal(true);
          }}
        >
          <HiOutlinePhotograph className={`w-4 h-4 ${uploadingImage ? 'animate-spin text-[#8b6f4e]' : ''}`} />
        </ToolbarButton>

        <ToolbarButton title="Embed Video / Media" disabled={isHtmlMode} onClick={openVideoDialog}>
          <HiOutlineVideoCamera className="w-4 h-4" />
        </ToolbarButton>

        <ToolbarButton title="Insert Care / Spec Table" disabled={isHtmlMode} onClick={handleInsertTable}>
          <HiOutlineTable className="w-4 h-4" />
        </ToolbarButton>

        <ToolbarButton title="Insert Editorial Callout" disabled={isHtmlMode} onClick={handleInsertCallout}>
          <MdFormatQuote className="w-4 h-4" />
        </ToolbarButton>

        <ToolbarButton
          title="Insert Section Divider"
          disabled={isHtmlMode}
          onClick={() => exec('insertHorizontalRule')}
        >
          <MdHorizontalRule className="w-4 h-4" />
        </ToolbarButton>

        {/* Right Side Studio Tools */}
        <div className="ml-auto flex items-center gap-1.5">
          {showTemplates && (
            <div className="relative" ref={templateMenuRef}>
              <button
                type="button"
                disabled={isHtmlMode}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  saveSelection();
                  setShowTemplateMenu((prev) => !prev);
                }}
                title="Insert editorial article structure"
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-white hover:bg-stone-100 text-stone-700 border border-stone-200 shadow-2xs cursor-pointer transition-all disabled:opacity-40"
              >
                <HiOutlineTemplate className="w-3.5 h-3.5 text-[#8b6f4e]" />
                <span className="hidden sm:inline">Outlines</span>
              </button>

              {showTemplateMenu && (
                <div className="absolute right-0 mt-1.5 w-68 rounded-xl bg-white border border-stone-200 shadow-xl p-1.5 z-50">
                  <div className="px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-stone-400">
                    Insert Editorial Structure
                  </div>
                  {EDITORIAL_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => handleInsertTemplate(tpl)}
                      className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-[#faf6f0] transition-colors cursor-pointer"
                    >
                      <div className="text-xs font-semibold text-stone-800">{tpl.title}</div>
                      <div className="text-[11px] text-stone-500 mt-0.5 leading-snug">
                        {tpl.description}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Focus Mode Toggle */}
          <button
            type="button"
            title={isFocusMode ? 'Exit Focus Mode (Esc)' : 'Distraction-Free Focus Mode'}
            onClick={() => setIsFocusMode((prev) => !prev)}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer transition-all border ${
              isFocusMode
                ? 'bg-[#8b6f4e] text-white border-[#8b6f4e]'
                : 'bg-white hover:bg-stone-100 text-stone-700 border-stone-200 shadow-2xs'
            }`}
          >
            {isFocusMode ? (
              <>
                <MdFullscreenExit className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Exit</span>
              </>
            ) : (
              <>
                <MdFullscreen className="w-3.5 h-3.5 text-stone-500" />
                <span className="hidden sm:inline">Focus</span>
              </>
            )}
          </button>

          {/* Mode Toggle: Visual vs HTML Source */}
          <button
            type="button"
            title={isHtmlMode ? 'Switch to Visual Editor' : 'Switch to HTML Code View'}
            onClick={toggleHtmlMode}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer transition-all border ${
              isHtmlMode
                ? 'bg-[#8b6f4e] text-white border-[#8b6f4e] shadow-2xs'
                : 'bg-white hover:bg-stone-100 text-stone-700 border-stone-200 shadow-2xs'
            }`}
          >
            {isHtmlMode ? (
              <>
                <HiOutlineEye className="w-3.5 h-3.5" />
                <span>Visual</span>
              </>
            ) : (
              <>
                <span className="font-mono text-[11px] font-bold text-stone-500">&lt;/&gt;</span>
                <span>HTML</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* ─── Writing Surface ─── */}
      <div
        className={
          isFocusMode
            ? 'flex-1 overflow-y-auto px-4 sm:px-8 py-6 sm:py-10'
            : `relative bg-white cursor-text ${isEditorial ? 'px-5 sm:px-7 py-5 sm:py-6' : 'p-4'}`
        }
        style={isFocusMode ? undefined : { minHeight }}
        onClick={() => {
          if (!isHtmlMode) editorRef.current?.focus();
        }}
      >
        <div
          className={
            isFocusMode
              ? 'relative max-w-3xl mx-auto min-h-[70vh] bg-white rounded-2xl border border-stone-200/90 shadow-sm px-6 sm:px-12 py-8 sm:py-10'
              : 'relative w-full h-full'
          }
        >
          {isFocusMode && articleTitle?.trim() && (
            <h1 className="text-2xl sm:text-3xl font-bold text-stone-900 tracking-tight mb-6 pb-4 border-b border-stone-100">
              {articleTitle}
            </h1>
          )}

          {isHtmlMode ? (
            <textarea
              value={htmlContent}
              onChange={handleHtmlAreaChange}
              placeholder="<p>Write raw HTML markup here...</p>"
              className="w-full min-h-[340px] p-3.5 font-mono text-xs text-stone-800 bg-stone-50/70 border border-stone-200 rounded-xl focus:outline-none focus:border-[#8b6f4e] resize-y leading-relaxed"
            />
          ) : (
            <div className="relative">
              {!plainText && (
                <div className="pointer-events-none select-none absolute top-0 left-0 right-0 text-[15px] text-stone-400/90 leading-relaxed">
                  {placeholder}
                </div>
              )}
              <div
                ref={editorRef}
                contentEditable
                onInput={handleEditorInput}
                onBlur={handleEditorInput}
                onKeyUp={updateActiveFormats}
                onMouseUp={updateActiveFormats}
                className="rich-editor-content w-full min-h-[340px] text-[15px] text-stone-800 leading-[1.8] outline-none max-w-none focus:outline-none"
                style={{
                  outline: 'none',
                  wordBreak: 'break-word',
                }}
              />
            </div>
          )}
        </div>
      </div>

      {/* ─── Metrics & Read-Time Footer ─── */}
      <div className="px-4 sm:px-6 py-2.5 border-t border-stone-100 bg-[#faf8f5] flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500 font-medium shrink-0">
        <div className="flex flex-wrap items-center gap-3 sm:gap-4">
          <span>
            Words: <strong className="text-stone-800">{wordCount}</strong>
          </span>
          <span className="text-stone-300">•</span>
          <span>
            Characters: <strong className="text-stone-800">{charCount}</strong>
          </span>
          <span className="text-stone-300">•</span>
          <span>
            Est. Read Time: <strong className="text-[#8b6f4e]">{readTimeString}</strong>
          </span>
        </div>

        {onApplyReadTime && (
          <button
            type="button"
            onClick={() => onApplyReadTime(readTimeString)}
            className="flex items-center gap-1.5 text-xs text-[#8b6f4e] hover:text-[#725a3f] font-semibold hover:underline cursor-pointer"
          >
            {isReadTimeSynced ? (
              <>
                <HiOutlineCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span className="text-emerald-700">Synced to Read Time</span>
              </>
            ) : (
              <>
                <HiOutlineSparkles className="w-3.5 h-3.5" />
                <span>Apply to Read Time field</span>
              </>
            )}
          </button>
        )}
      </div>

      {/* ─── Insert Link Modal ─── */}
      {showLinkModal &&
        createPortal(
          <div
            className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-stone-900/40 backdrop-blur-xs"
            onClick={() => setShowLinkModal(false)}
          >
            <form
              onSubmit={handleInsertLink}
              className="w-full max-w-sm bg-white rounded-2xl p-5 shadow-2xl border border-stone-200 space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-sm text-stone-900">Insert Link</h4>
                <button
                  type="button"
                  onClick={() => setShowLinkModal(false)}
                  className="text-stone-400 hover:text-stone-700 cursor-pointer"
                >
                  <HiOutlineX className="w-4 h-4" />
                </button>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-stone-600 mb-1">Link URL</label>
                <input
                  type="url"
                  autoFocus
                  placeholder="https://example.com"
                  value={linkUrl}
                  onChange={(e) => setLinkUrl(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-stone-200 rounded-lg focus:outline-none focus:border-[#8b6f4e]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-stone-600 mb-1">Display Text (optional)</label>
                <input
                  type="text"
                  placeholder="Read our diamond guide"
                  value={linkText}
                  onChange={(e) => setLinkText(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-stone-200 rounded-lg focus:outline-none focus:border-[#8b6f4e]"
                />
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowLinkModal(false)}
                  className="px-3 py-1.5 text-xs text-stone-600 hover:bg-stone-100 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-semibold bg-[#8b6f4e] text-white rounded-lg hover:bg-[#785e40] cursor-pointer"
                >
                  Insert Link
                </button>
              </div>
            </form>
          </div>,
          document.body
        )}

      {/* ─── Insert Video Modal ─── */}
      {showVideoModal &&
        createPortal(
          <div
            className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-stone-900/40 backdrop-blur-xs"
            onClick={() => setShowVideoModal(false)}
          >
            <form
              onSubmit={handleInsertVideoSubmit}
              className="w-full max-w-md bg-white rounded-2xl p-5 shadow-2xl border border-stone-200 space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-sm text-stone-900">Embed Video</h4>
                <button
                  type="button"
                  onClick={() => setShowVideoModal(false)}
                  className="text-stone-400 hover:text-stone-700 cursor-pointer"
                >
                  <HiOutlineX className="w-4 h-4" />
                </button>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-stone-600 mb-1">
                  YouTube, Vimeo, or Direct MP4 URL
                </label>
                <input
                  type="url"
                  autoFocus
                  placeholder="https://www.youtube.com/watch?v=..."
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-stone-200 rounded-lg focus:outline-none focus:border-[#8b6f4e]"
                />
                <p className="text-[11px] text-stone-400 mt-1.5">
                  Responsive 16:9 embed is automatically generated inside your article.
                </p>
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowVideoModal(false)}
                  className="px-3 py-1.5 text-xs text-stone-600 hover:bg-stone-100 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-semibold bg-[#8b6f4e] text-white rounded-lg hover:bg-[#785e40] cursor-pointer"
                >
                  Embed Video
                </button>
              </div>
            </form>
          </div>,
          document.body
        )}

      {/* ─── Insert Image Modal ─── */}
      {showImageModal &&
        createPortal(
          <div
            className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-stone-900/40 backdrop-blur-xs"
            onClick={() => setShowImageModal(false)}
          >
            <form
              onSubmit={handleInsertImageUrl}
              className="w-full max-w-md bg-white rounded-2xl p-6 shadow-2xl border border-stone-200 space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-sm text-stone-900">Insert Article Image</h4>
                <button
                  type="button"
                  onClick={() => setShowImageModal(false)}
                  className="text-stone-400 hover:text-stone-700 cursor-pointer"
                >
                  <HiOutlineX className="w-4 h-4" />
                </button>
              </div>

              <div className="p-4 border-2 border-dashed border-stone-200 rounded-xl bg-stone-50/50 text-center space-y-2">
                <HiOutlinePhotograph className="w-8 h-8 text-[#8b6f4e] mx-auto" />
                <p className="text-xs font-semibold text-stone-700">Upload Image File</p>
                <button
                  type="button"
                  data-upload-trigger="true"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-4 py-2 bg-white border border-stone-300 text-stone-800 text-xs font-semibold rounded-lg hover:bg-stone-100 shadow-2xs cursor-pointer inline-flex items-center gap-1.5"
                >
                  Choose Local File
                </button>
              </div>

              <div className="flex items-center gap-2">
                <div className="flex-1 h-[1px] bg-stone-200" />
                <span className="text-[10px] uppercase font-bold text-stone-400">or via URL</span>
                <div className="flex-1 h-[1px] bg-stone-200" />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-stone-600 mb-1">Image Web URL</label>
                <input
                  type="url"
                  placeholder="https://images.unsplash.com/photo-..."
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-stone-200 rounded-lg focus:outline-none focus:border-[#8b6f4e]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-stone-600 mb-1">Caption / Alt text (optional)</label>
                <input
                  type="text"
                  placeholder="Exquisite 18K Solitaire Ring"
                  value={imageAlt}
                  onChange={(e) => setImageAlt(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-stone-200 rounded-lg focus:outline-none focus:border-[#8b6f4e]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowImageModal(false)}
                  className="px-3 py-1.5 text-xs text-stone-600 hover:bg-stone-100 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-semibold bg-[#8b6f4e] text-white rounded-lg hover:bg-[#785e40] cursor-pointer"
                >
                  Insert Image
                </button>
              </div>
            </form>
          </div>,
          document.body
        )}

      {/* Embedded CSS for contentEditable editorial typography */}
      <style>{`
        .rich-editor-content h1 {
          font-size: 1.65rem;
          font-weight: 700;
          color: #1c1917;
          margin-top: 1.5rem;
          margin-bottom: 0.65rem;
          line-height: 1.28;
          letter-spacing: -0.015em;
        }
        .rich-editor-content h2 {
          font-size: 1.35rem;
          font-weight: 700;
          color: #1c1917;
          margin-top: 1.4rem;
          margin-bottom: 0.55rem;
          line-height: 1.34;
          letter-spacing: -0.01em;
        }
        .rich-editor-content h3 {
          font-size: 1.125rem;
          font-weight: 600;
          color: #292524;
          margin-top: 1.15rem;
          margin-bottom: 0.45rem;
          line-height: 1.4;
        }
        .rich-editor-content h4 {
          font-size: 0.975rem;
          font-weight: 600;
          color: #44403c;
          margin-top: 0.9rem;
          margin-bottom: 0.3rem;
        }
        .rich-editor-content > *:first-child {
          margin-top: 0;
        }
        .rich-editor-content p {
          margin-top: 0.65rem;
          margin-bottom: 0.65rem;
          line-height: 1.8;
          color: #292524;
        }
        .rich-editor-content a {
          color: #8b6f4e;
          text-decoration: underline;
          text-underline-offset: 3px;
        }
        .rich-editor-content blockquote {
          border-left: 3px solid #8b6f4e;
          padding: 0.75rem 1.15rem;
          margin: 1.15rem 0;
          font-style: italic;
          color: #57534e;
          background: #faf8f5;
          border-radius: 0 10px 10px 0;
        }
        .rich-editor-content ul {
          list-style-type: disc;
          padding-left: 1.5rem;
          margin: 0.85rem 0;
        }
        .rich-editor-content ol {
          list-style-type: decimal;
          padding-left: 1.5rem;
          margin: 0.85rem 0;
        }
        .rich-editor-content li {
          margin-bottom: 0.35rem;
          line-height: 1.7;
        }
        .rich-editor-content hr {
          border: none;
          border-top: 1px solid #e7e5e4;
          margin: 1.75rem 0;
        }
        .rich-editor-content table {
          width: 100%;
          border-collapse: collapse;
          margin: 1.25rem 0;
        }
        .rich-editor-content th,
        .rich-editor-content td {
          border: 1px solid #ede6db;
          padding: 0.6rem 0.85rem;
        }
      `}</style>
    </div>
  );
}
