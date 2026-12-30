import React, { useState, useEffect, useRef } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Link from '@tiptap/extension-link';
import { TableKit } from '@tiptap/extension-table';
import Image from '@tiptap/extension-image';
import {
  Bold,
  Italic,
  Strikethrough,
  Code as CodeIcon,
  Heading2,
  Heading3,
  Heading4,
  List,
  ListOrdered,
  Quote,
  Minus,
  Link as LinkIcon,
  Unlink,
  Undo2,
  Redo2,
  Sparkles,
  Eye,
  Edit3,
  Code2,
  Check,
  Lightbulb,
  PhoneCall,
  Table as TableIcon,
  ImagePlus,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  formatPlainTextToHtml,
  prepareEditorialArticleHtml,
  countWords,
  calculateReadingTimeMinutes,
} from '../utils/formatContent';
import { supabase } from '../lib/supabase';
import { isGitHubConfigured, uploadToGitHubStorage, getGitHubConfig } from '../lib/github';
import { compressImageClientSide } from '../utils/imageCompression';

interface RichTextEditorProps {
  value: string;
  onChange: (htmlContent: string) => void;
  label?: string;
  placeholder?: string;
  readingTime?: number;
  previewLang?: 'id' | 'en';
}

export const RichTextEditor: React.FC<RichTextEditorProps> = ({
  value,
  onChange,
  label = 'Isi Konten Artikel',
  placeholder = 'Mulai ketik naskah artikel Anda di sini, atau gunakan tombol toolbar...',
  readingTime,
  previewLang = 'id',
}) => {
  const [activeTab, setActiveTab] = useState<'visual' | 'code' | 'preview'>('visual');
  const [htmlCode, setHtmlCode] = useState(value);
  const [showImageModal, setShowImageModal] = useState(false);
  const [imgUrl, setImgUrl] = useState('');
  const [imgAlt, setImgAlt] = useState('');
  const [imgUploading, setImgUploading] = useState(false);
  const [imgError, setImgError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: {
          levels: [2, 3, 4],
        },
      }),
      Link.configure({
        openOnClick: false,
        autolink: true,
        defaultProtocol: 'https',
        HTMLAttributes: {
          class: 'text-[#22416D] underline font-semibold hover:text-slate-900',
        },
      }),
      TableKit.configure({
        table: {
          resizable: false,
        },
      }),
      Image.configure({
        inline: false,
        allowBase64: false,
      }),
    ],
    content: value || '',
    editorProps: {
      attributes: {
        class:
          'tiptap prose prose-slate max-w-none focus:outline-none min-h-[380px] p-6 text-slate-800 leading-relaxed font-sans text-base',
      },
    },
    onUpdate: ({ editor: currentEditor }) => {
      const html = currentEditor.getHTML();
      setHtmlCode(html);
      onChange(html);
    },
  });

  useEffect(() => {
    setHtmlCode(value);
    if (editor && editor.getHTML() !== value) {
      editor.commands.setContent(value || '', { emitUpdate: false });
    }
  }, [value, editor]);

  const handleTabChange = (tab: 'visual' | 'code' | 'preview') => {
    if (tab === 'visual' && activeTab === 'code' && editor) {
      editor.commands.setContent(htmlCode, { emitUpdate: false });
    }
    setActiveTab(tab);
  };

  const handleCodeChange = (newCode: string) => {
    setHtmlCode(newCode);
    onChange(newCode);
  };

  const handleAutoFormat = () => {
    const raw = editor ? editor.getHTML() : value;
    if (!raw.trim()) return;
    const formatted = formatPlainTextToHtml(raw);
    if (editor) {
      editor.commands.setContent(formatted, { emitUpdate: true });
    }
    setHtmlCode(formatted);
    onChange(formatted);
  };

  const setLink = () => {
    if (!editor) return;
    const previousUrl = editor.getAttributes('link').href;
    const url = window.prompt('Masukkan URL tautan (contoh: https://binaproject.id/portfolio/):', previousUrl || 'https://');

    if (url === null) return;
    if (url === '') {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
      return;
    }

    editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run();
  };

  // Pure semantic inserts (zero inline style attributes so BlogDetailView monograph CSS controls visuals)
  const insertCalloutBox = () => {
    if (!editor) return;
    const calloutHtml =
      previewLang === 'en'
        ? `<div class="article-callout"><p><strong>Bina Project Technical Note:</strong> Write material recommendations, SNI standards, or practical execution tips here.</p></div>`
        : `<div class="article-callout"><p><strong>Catatan Ahli Bina Project:</strong> Tulis rekomendasi material, standar SNI, atau tips pelaksanaan lapangan di sini.</p></div>`;
    editor.chain().focus().insertContent(calloutHtml).run();
  };

  const insertCtaBox = () => {
    if (!editor) return;
    const ctaHtml =
      previewLang === 'en'
        ? `<div class="article-cta-box"><h4>Plan Your Architectural &amp; Interior Project</h4><p>Consult working drawings (DED), transparent BOQ/RAB estimates, and warrantied construction with Bina Project.</p><p><a href="/en/contact/" class="article-cta-btn">Consult Our Team</a></p></div>`
        : `<div class="article-cta-box"><h4>Rencanakan Bangunan &amp; Interior Anda Lebih Terukur</h4><p>Konsultasikan gambar kerja DED, estimasi RAB transparan, dan pengerjaan bergaransi bersama tim arsitek Bina Project.</p><p><a href="/contact/" class="article-cta-btn">Konsultasi Gratis Sekarang</a></p></div>`;
    editor.chain().focus().insertContent(ctaHtml).run();
  };

  const insertComparisonTable = () => {
    if (!editor) return;
    editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run();
  };

  const handleInlineImageFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawFile = e.target.files?.[0];
    if (!rawFile) return;

    setImgError(null);
    setImgUploading(true);
    try {
      const { file } = await compressImageClientSide(rawFile);
      const cleanName = file.name.replace(/\.[^/.]+$/, '').toLowerCase().replace(/[^a-z0-9]/g, '-');
      const ghConfigured = isGitHubConfigured();
      const ghConfig = getGitHubConfig();

      if (ghConfigured && ghConfig) {
        const res = await uploadToGitHubStorage(file, 'blog', ghConfig);
        setImgUrl(res.own_domain_url);
      } else if (supabase) {
        const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
        const filePath = `blog/${Date.now()}-${cleanName}.${ext}`;
        const { error: uploadErr } = await supabase.storage.from('media').upload(filePath, file, { upsert: true });
        if (uploadErr) throw uploadErr;
        setImgUrl(`/media/${filePath}`);
      } else {
        throw new Error('Penyimpanan foto belum terhubung. Tempel URL gambar publik secara manual.');
      }
    } catch (err: any) {
      setImgError(err?.message || 'Gagal mengunggah gambar inline.');
    } finally {
      setImgUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleInsertInlineImage = () => {
    if (!editor) return;
    const trimmedUrl = imgUrl.trim();
    const trimmedAlt = imgAlt.trim();

    if (!trimmedUrl || !/^(?:https?:\/\/|\/(?!\/))/i.test(trimmedUrl)) {
      setImgError('Masukkan URL gambar yang valid (https://... atau /media/...).');
      return;
    }
    if (trimmedAlt.length < 8) {
      setImgError('Alt text wajib diisi minimal 8 karakter deskriptif untuk SEO & aksesibilitas.');
      return;
    }

    editor.chain().focus().setImage({ src: trimmedUrl, alt: trimmedAlt }).run();
    setImgUrl('');
    setImgAlt('');
    setImgError(null);
    setShowImageModal(false);
  };

  const words = countWords(value);
  const chars = (value || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().length;
  const estimatedMin = calculateReadingTimeMinutes(value);
  const preparedPreview = activeTab === 'preview' ? prepareEditorialArticleHtml(value, previewLang) : null;
  const isInsideTable = Boolean(editor?.isActive('table'));

  return (
    <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-xs">
      {/* Top Header & Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between border-b border-slate-200 bg-slate-50/80 px-4 py-2.5 gap-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-900">{label}</span>
          <span className="text-[11px] font-medium text-slate-400 hidden sm:inline">
            (Tiptap Editorial + Tabel &amp; Gambar)
          </span>
        </div>

        {/* View Mode Tabs */}
        <div className="flex items-center gap-1 bg-slate-200/60 p-1 rounded-lg">
          <button
            type="button"
            onClick={() => handleTabChange('visual')}
            className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-md transition-all cursor-pointer ${
              activeTab === 'visual'
                ? 'bg-white text-[#1B365D] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Visual Editor</span>
          </button>
          <button
            type="button"
            onClick={() => handleTabChange('code')}
            className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-md transition-all cursor-pointer ${
              activeTab === 'code'
                ? 'bg-white text-[#1B365D] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Code2 className="w-3.5 h-3.5" />
            <span>Kode HTML</span>
          </button>
          <button
            type="button"
            onClick={() => handleTabChange('preview')}
            className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-md transition-all cursor-pointer ${
              activeTab === 'preview'
                ? 'bg-white text-[#1B365D] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Pratinjau Live</span>
          </button>
        </div>
      </div>

      {/* Visual Editor Interactive Toolbar */}
      {activeTab === 'visual' && editor && (
        <div className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur-xs text-slate-700 select-none">
          <div className="flex flex-wrap items-center gap-1 p-2">
            {/* Headings Selector Group */}
            <div className="flex items-center gap-0.5 bg-slate-100 p-0.5 rounded-lg mr-1">
              <button
                type="button"
                onClick={() => editor.chain().focus().setParagraph().run()}
                className={`px-2 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  editor.isActive('paragraph')
                    ? 'bg-[#1B365D] text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
                title="Teks Paragraf Normal"
              >
                P
              </button>
              <button
                type="button"
                onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
                className={`px-2 py-1 text-xs font-semibold rounded-md transition-colors flex items-center gap-0.5 cursor-pointer ${
                  editor.isActive('heading', { level: 2 })
                    ? 'bg-[#1B365D] text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
                title="Judul Bab (Heading 2 - pemicu Daftar Isi otomatis)"
              >
                <Heading2 className="w-3.5 h-3.5" />
                <span>H2</span>
              </button>
              <button
                type="button"
                onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
                className={`px-2 py-1 text-xs font-semibold rounded-md transition-colors flex items-center gap-0.5 cursor-pointer ${
                  editor.isActive('heading', { level: 3 })
                    ? 'bg-[#1B365D] text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
                title="Sub-Judul (Heading 3)"
              >
                <Heading3 className="w-3.5 h-3.5" />
                <span>H3</span>
              </button>
              <button
                type="button"
                onClick={() => editor.chain().focus().toggleHeading({ level: 4 }).run()}
                className={`px-2 py-1 text-xs font-semibold rounded-md transition-colors flex items-center gap-0.5 cursor-pointer ${
                  editor.isActive('heading', { level: 4 })
                    ? 'bg-[#1B365D] text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
                title="Sub-Poin Kecil (Heading 4)"
              >
                <Heading4 className="w-3.5 h-3.5" />
                <span>H4</span>
              </button>
            </div>

            <div className="h-4 w-px bg-slate-200 mx-0.5" />

            {/* Inline Formatters */}
            <button
              type="button"
              onClick={() => editor.chain().focus().toggleBold().run()}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                editor.isActive('bold') ? 'bg-[#1B365D] text-white shadow-2xs' : 'hover:bg-slate-100 text-slate-700'
              }`}
              title="Tebal (Ctrl+B)"
            >
              <Bold className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => editor.chain().focus().toggleItalic().run()}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                editor.isActive('italic') ? 'bg-[#1B365D] text-white shadow-2xs' : 'hover:bg-slate-100 text-slate-700'
              }`}
              title="Miring (Ctrl+I)"
            >
              <Italic className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => editor.chain().focus().toggleStrike().run()}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                editor.isActive('strike') ? 'bg-[#1B365D] text-white shadow-2xs' : 'hover:bg-slate-100 text-slate-700'
              }`}
              title="Coret Teks"
            >
              <Strikethrough className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => editor.chain().focus().toggleCode().run()}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                editor.isActive('code') ? 'bg-[#1B365D] text-white shadow-2xs' : 'hover:bg-slate-100 text-slate-700'
              }`}
              title="Kode Inline"
            >
              <CodeIcon className="w-4 h-4" />
            </button>

            <div className="h-4 w-px bg-slate-200 mx-0.5" />

            {/* Lists */}
            <button
              type="button"
              onClick={() => editor.chain().focus().toggleBulletList().run()}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                editor.isActive('bulletList') ? 'bg-[#1B365D] text-white shadow-2xs' : 'hover:bg-slate-100 text-slate-700'
              }`}
              title="Daftar Poin"
            >
              <List className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => editor.chain().focus().toggleOrderedList().run()}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                editor.isActive('orderedList') ? 'bg-[#1B365D] text-white shadow-2xs' : 'hover:bg-slate-100 text-slate-700'
              }`}
              title="Daftar Nomor"
            >
              <ListOrdered className="w-4 h-4" />
            </button>

            <div className="h-4 w-px bg-slate-200 mx-0.5" />

            {/* Blocks & Links */}
            <button
              type="button"
              onClick={() => editor.chain().focus().toggleBlockquote().run()}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                editor.isActive('blockquote') ? 'bg-[#1B365D] text-white shadow-2xs' : 'hover:bg-slate-100 text-slate-700'
              }`}
              title="Kutipan / Referensi"
            >
              <Quote className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => editor.chain().focus().setHorizontalRule().run()}
              className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-700 transition-colors cursor-pointer"
              title="Garis Pembatas"
            >
              <Minus className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={setLink}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                editor.isActive('link') ? 'bg-[#1B365D] text-white shadow-2xs' : 'hover:bg-slate-100 text-slate-700'
              }`}
              title="Sisipkan Tautan URL"
            >
              <LinkIcon className="w-4 h-4" />
            </button>
            {editor.isActive('link') && (
              <button
                type="button"
                onClick={() => editor.chain().focus().unsetLink().run()}
                className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600 transition-colors cursor-pointer"
                title="Hapus Tautan"
              >
                <Unlink className="w-4 h-4" />
              </button>
            )}

            <div className="h-4 w-px bg-slate-200 mx-0.5" />

            {/* Structured Media & GEO Blocks */}
            <button
              type="button"
              onClick={insertComparisonTable}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 transition-colors cursor-pointer"
              title="Sisipkan Tabel Perbandingan / Estimasi RAB (3x3)"
            >
              <TableIcon className="w-3.5 h-3.5 text-[#1B365D]" />
              <span>+ Tabel</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setImgError(null);
                setShowImageModal((prev) => !prev);
              }}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                showImageModal
                  ? 'bg-[#1B365D] text-white border-[#1B365D]'
                  : 'text-slate-700 bg-slate-100 hover:bg-slate-200 border-slate-200'
              }`}
              title="Sisipkan Foto Ilustrasi / Proyek di Tengah Artikel"
            >
              <ImagePlus className="w-3.5 h-3.5" />
              <span>+ Gambar</span>
            </button>

            <button
              type="button"
              onClick={insertCalloutBox}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200/80 transition-colors cursor-pointer"
              title="Sisipkan Catatan Ahli (tanpa inline style)"
            >
              <Lightbulb className="w-3.5 h-3.5 text-emerald-600" />
              <span>+ Catatan</span>
            </button>

            <button
              type="button"
              onClick={insertCtaBox}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200/80 transition-colors cursor-pointer"
              title="Sisipkan Box CTA Konsultasi Semantik"
            >
              <PhoneCall className="w-3.5 h-3.5 text-blue-600" />
              <span>+ Box CTA</span>
            </button>

            <button
              type="button"
              onClick={handleAutoFormat}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 transition-colors cursor-pointer"
              title="Rapikan teks polos menjadi paragraf, H2, dan list"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#1B365D]" />
              <span>Format Rapi</span>
            </button>

            {/* History Undo / Redo */}
            <div className="ml-auto flex items-center gap-1">
              <button
                type="button"
                onClick={() => editor.chain().focus().undo().run()}
                disabled={!editor.can().undo()}
                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
                title="Urungkan (Ctrl+Z)"
              >
                <Undo2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => editor.chain().focus().redo().run()}
                disabled={!editor.can().redo()}
                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
                title="Ulangi (Ctrl+Y)"
              >
                <Redo2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Contextual Table Controls */}
          {isInsideTable && (
            <div className="flex flex-wrap items-center gap-1.5 px-3 py-1.5 bg-slate-50 border-t border-slate-200 text-[11px]">
              <span className="font-semibold text-slate-500 mr-1">Kontrol Tabel:</span>
              <button
                type="button"
                onClick={() => editor.chain().focus().addRowAfter().run()}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-slate-200 bg-white hover:bg-slate-100 font-medium text-slate-700 cursor-pointer"
              >
                <Plus className="w-3 h-3" /> Baris
              </button>
              <button
                type="button"
                onClick={() => editor.chain().focus().addColumnAfter().run()}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-slate-200 bg-white hover:bg-slate-100 font-medium text-slate-700 cursor-pointer"
              >
                <Plus className="w-3 h-3" /> Kolom
              </button>
              <button
                type="button"
                onClick={() => editor.chain().focus().deleteRow().run()}
                className="px-2 py-0.5 rounded border border-slate-200 bg-white hover:bg-rose-50 hover:text-rose-700 font-medium text-slate-600 cursor-pointer"
              >
                Hapus Baris
              </button>
              <button
                type="button"
                onClick={() => editor.chain().focus().deleteColumn().run()}
                className="px-2 py-0.5 rounded border border-slate-200 bg-white hover:bg-rose-50 hover:text-rose-700 font-medium text-slate-600 cursor-pointer"
              >
                Hapus Kolom
              </button>
              <button
                type="button"
                onClick={() => editor.chain().focus().deleteTable().run()}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 font-semibold cursor-pointer ml-auto"
              >
                <Trash2 className="w-3 h-3" /> Hapus Tabel
              </button>
            </div>
          )}

          {/* Inline Image Inserter Drawer */}
          {showImageModal && (
            <div className="p-3.5 bg-slate-50 border-t border-slate-200 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-900">
                  Sisipkan Gambar Inline (Wajib Alt Text Deskriptif)
                </span>
                <button
                  type="button"
                  onClick={() => setShowImageModal(false)}
                  className="p-1 rounded text-slate-500 hover:text-slate-900 cursor-pointer"
                  aria-label="Tutup panel gambar"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-700 block">URL Gambar atau Upload</label>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={imgUrl}
                      onChange={(e) => setImgUrl(e.target.value)}
                      placeholder="/media/blog/... atau https://..."
                      className="flex-1 h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-800 focus:outline-none focus:border-[#1B365D]"
                    />
                    <label className="inline-flex items-center gap-1 px-2.5 h-8 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer shrink-0">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{imgUploading ? '...' : 'Upload'}</span>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleInlineImageFile}
                        disabled={imgUploading}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-700 block">
                    Deskripsi Foto (Alt Text) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={imgAlt}
                    onChange={(e) => setImgAlt(e.target.value)}
                    placeholder="Contoh: Detail finishing HPL kitchen set dapur minimalis di Malang"
                    className="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-800 focus:outline-none focus:border-[#1B365D]"
                  />
                </div>
              </div>
              {imgError && <p className="text-[11px] font-medium text-rose-600">{imgError}</p>}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowImageModal(false)}
                  className="px-3 py-1 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-600 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleInsertInlineImage}
                  disabled={imgUploading}
                  className="px-3 py-1 rounded-lg bg-[#1B365D] text-white text-xs font-semibold hover:bg-[#132845] cursor-pointer"
                >
                  Sisipkan ke Artikel
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Editor Main Canvas */}
      {activeTab === 'visual' && (
        <div className="bg-white min-h-[400px]">
          <EditorContent editor={editor} />
        </div>
      )}

      {/* Raw HTML Code Tab */}
      {activeTab === 'code' && (
        <div className="p-4 bg-slate-900">
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-800 text-xs text-slate-400">
            <span>Editor HTML Mentah (Otomatis disaring sanitizer allowlist saat pratinjau &amp; tayang)</span>
            <span className="font-mono text-emerald-400">UTF-8 HTML</span>
          </div>
          <textarea
            rows={18}
            value={htmlCode}
            onChange={(e) => handleCodeChange(e.target.value)}
            placeholder="<p>...</p>"
            className="w-full font-mono text-xs md:text-sm text-slate-100 bg-transparent leading-relaxed border-0 focus:outline-none focus:ring-0 resize-y p-2 min-h-[380px]"
          />
        </div>
      )}

      {/* Live Website Monograph Preview Tab (Synced with BlogDetailView.astro) */}
      {activeTab === 'preview' && (
        <div className="p-6 md:p-8 min-h-[400px] bg-white">
          <div className="mb-5 pb-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Pratinjau Monograf Live (68ch)
            </span>
            <div className="flex items-center gap-2 text-[11px] font-semibold">
              <span
                className={`px-2 py-0.5 rounded border ${
                  (preparedPreview?.h2Count || 0) >= 2
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-amber-50 text-amber-800 border-amber-200'
                }`}
              >
                {(preparedPreview?.h2Count || 0) >= 2
                  ? `Daftar Isi Otomatis Aktif (${preparedPreview?.h2Count} H2)`
                  : `Perlu >= 2 H2 untuk Daftar Isi (${preparedPreview?.h2Count || 0} H2)`}
              </span>
              {preparedPreview?.hasTable && (
                <span className="px-2 py-0.5 rounded border bg-blue-50 text-[#1B365D] border-blue-200">
                  Tabel Responsif Aktif
                </span>
              )}
            </div>
          </div>

          {preparedPreview && preparedPreview.html.trim() ? (
            <div className="mx-auto max-w-[68ch] bd-admin-preview" dangerouslySetInnerHTML={{ __html: preparedPreview.html }} />
          ) : (
            <div className="py-16 text-center text-slate-400 text-sm italic">
              Belum ada isi konten naskah. Silakan tulis di Tab Visual Editor.
            </div>
          )}
        </div>
      )}

      {/* Bottom Status Bar */}
      <div className="flex flex-wrap items-center justify-between px-4 py-2.5 border-t border-slate-200 bg-slate-50 text-xs text-slate-600 gap-2">
        <div className="flex items-center gap-4">
          <span>
            <strong className="text-slate-900 font-semibold">{words}</strong> kata
          </span>
          <span>
            <strong className="text-slate-900 font-semibold">{chars}</strong> karakter
          </span>
          <span>
            Waktu Baca: <strong className="text-slate-900 font-semibold">{readingTime || estimatedMin} menit</strong>
          </span>
        </div>

        <div className="flex items-center gap-1.5 text-emerald-700 font-semibold">
          <Check className="w-4 h-4 text-emerald-600" />
          <span>Allowlist Sanitizer Aktif</span>
        </div>
      </div>

      {/* Editor & Live Preview Scoped Styles (Aligned with BlogDetailView.astro) */}
      <style>{`
        .tiptap {
          outline: none !important;
        }
        .tiptap p,
        .bd-admin-preview p {
          margin-top: 0;
          margin-bottom: 1.35rem;
          line-height: 1.82;
          font-size: 1.04rem;
          color: #1E293B;
        }
        .tiptap h2,
        .bd-admin-preview h2 {
          font-size: 1.5rem;
          font-weight: 600;
          color: #0F172A;
          margin-top: 2.3rem;
          margin-bottom: 0.85rem;
          line-height: 1.28;
          letter-spacing: -0.015em;
        }
        .tiptap h3,
        .bd-admin-preview h3 {
          font-size: 1.22rem;
          font-weight: 600;
          color: #0F172A;
          margin-top: 1.8rem;
          margin-bottom: 0.6rem;
          line-height: 1.35;
        }
        .tiptap h4,
        .bd-admin-preview h4 {
          font-size: 1.05rem;
          font-weight: 600;
          color: #0F172A;
          margin-top: 1.35rem;
          margin-bottom: 0.5rem;
        }
        .tiptap ul,
        .bd-admin-preview ul {
          list-style-type: disc;
          padding-left: 1.5rem;
          margin-bottom: 1.4rem;
        }
        .tiptap ol,
        .bd-admin-preview ol {
          list-style-type: decimal;
          padding-left: 1.5rem;
          margin-bottom: 1.4rem;
        }
        .tiptap li,
        .bd-admin-preview li {
          margin-bottom: 0.45rem;
          line-height: 1.75;
          color: #1E293B;
        }
        .tiptap blockquote,
        .bd-admin-preview blockquote,
        .tiptap .article-callout,
        .bd-admin-preview .article-callout,
        .bd-admin-preview .article-reference {
          margin: 1.6rem 0;
          padding: 1.1rem 1.35rem;
          background: #F8FAFC;
          border: 1px solid #E2E8F0;
          border-left: 3px solid #22416D;
          border-radius: 6px;
          color: #1E293B;
        }
        .tiptap .article-cta-box,
        .bd-admin-preview .article-cta-box {
          margin: 1.8rem 0;
          padding: 1.4rem 1.55rem;
          background: #F8FAFC;
          border: 1px solid #CBD5E1;
          border-top: 3px solid #22416D;
          border-radius: 8px;
        }
        .tiptap .article-cta-box a,
        .bd-admin-preview .article-cta-box a {
          display: inline-flex;
          align-items: center;
          padding: 9px 18px;
          border-radius: 8px;
          background: #22416D;
          color: #FFFFFF;
          font-size: 0.875rem;
          font-weight: 600;
          text-decoration: none;
        }
        .tiptap img,
        .bd-admin-preview img {
          max-width: 100%;
          height: auto;
          border-radius: 8px;
          border: 1px solid #E2E8F0;
          margin: 1.5rem auto;
          display: block;
        }
        .bd-admin-preview .bd-table-scroll {
          width: 100%;
          overflow-x: auto;
          margin: 1.6rem 0;
          border: 1px solid #E2E8F0;
          border-radius: 8px;
        }
        .tiptap table,
        .bd-admin-preview table {
          width: 100%;
          border-collapse: collapse;
          font-size: 0.92rem;
          margin: 1.4rem 0;
        }
        .bd-admin-preview .bd-table-scroll table {
          margin: 0;
          min-width: 460px;
        }
        .tiptap th,
        .tiptap td,
        .bd-admin-preview th,
        .bd-admin-preview td {
          border: 1px solid #E2E8F0;
          padding: 10px 12px;
          text-align: left;
          vertical-align: top;
        }
        .tiptap th,
        .bd-admin-preview th {
          background: #F8FAFC;
          font-weight: 600;
          color: #0F172A;
        }
        .tiptap hr,
        .bd-admin-preview hr {
          border: none;
          height: 1px;
          background: #E2E8F0;
          margin: 2rem 0;
        }
        .tiptap code,
        .bd-admin-preview code {
          background-color: #F1F5F9;
          color: #0F172A;
          padding: 2px 6px;
          border-radius: 4px;
          font-size: 0.9em;
          font-family: monospace;
        }
      `}</style>
    </div>
  );
};
