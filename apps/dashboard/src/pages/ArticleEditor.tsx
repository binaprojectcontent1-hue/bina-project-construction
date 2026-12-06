import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '../lib/supabase';
import { generateSlug, checkSlugAvailability, record301Redirect } from '../utils/slug';
import { articleFormSchema, type ArticleFaqItem } from '../schemas/articleSchema';
import {
  calculateReadingTimeMinutes,
  countWords,
  prepareEditorialArticleHtml,
} from '../utils/formatContent';
import { GoogleSerpPreview } from '../components/GoogleSerpPreview';
import { ImageUploader } from '../components/ImageUploader';
import { RichTextEditor } from '../components/RichTextEditor';
import { HelpTooltip } from '../components/ui/HelpTooltip';
import { triggerCloudflareDeploy } from '../lib/cloudflare';
import { submitContentUrl } from '../lib/indexing';
import { Button } from '../components/ui/button';
import { Input, Textarea } from '../components/ui/input';
import { Badge } from '../components/ui/badge';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/card';
import { useToast } from '../components/ui/Toast';
import {
  ArrowLeft,
  Save,
  Globe,
  Check,
  AlertCircle,
  RefreshCw,
  Rocket,
  Lock,
  Unlock,
  Plus,
  Trash2,
  CheckCircle2,
  CircleAlert,
  Languages,
  Sparkles,
  HelpCircle,
} from 'lucide-react';
import { Skeleton } from '../components/ui/skeleton';

export interface Article {
  id?: string;
  slug: string;
  title: string;
  author: string;
  author_role?: string | null;
  publish_date: string;
  category: string;
  excerpt: string;
  content: string;
  cover_image: string;
  cover_caption?: string | null;
  key_takeaways?: string | null;
  key_takeaways_en?: string | null;
  faqs?: ArticleFaqItem[] | null;
  faqs_en?: ArticleFaqItem[] | null;
  title_en?: string | null;
  excerpt_en?: string | null;
  content_en?: string | null;
  meta_title_en?: string | null;
  meta_description_en?: string | null;
  meta_title?: string;
  meta_description?: string;
  focus_keyword?: string;
  alt_cover_image?: string;
  og_image_type?: 'branded' | 'raw_cover';
  status?: 'published' | 'draft';
  reading_time?: number;
  published_at?: string | null;
  created_at?: string;
  updated_at?: string;
}

interface ArticleEditorProps {
  articleId?: string;
  onBack?: () => void;
  onSave?: (id: string) => void;
}

const AUTHOR_PRESETS = [
  { name: 'Bina Project Editorial', role: 'Tim Redaksi Arsitektur & Konstruksi' },
  { name: 'Gesang Sudrajad, S.ST., M.M.', role: 'Founder & Owner (Teknik Sipil)' },
  { name: 'Ir. Marhaendra Muslim Bachtiyar, S.T.', role: 'Project Management Specialist (Insinyur Sipil)' },
  { name: 'Kuncoro Widiyan Nugroho, S.Ak.', role: 'Financial Specialist & RAB Estimator' },
  { name: 'Firdhan Choirul Anwar, S.Ikom.', role: 'Digital Marketing Specialist' },
];

const OPTIONAL_SCHEMA_COLUMNS = [
  'og_image_type',
  'author_role',
  'cover_caption',
  'key_takeaways',
  'key_takeaways_en',
  'faqs',
  'faqs_en',
  'title_en',
  'excerpt_en',
  'content_en',
  'meta_title_en',
  'meta_description_en',
] as const;

export function ArticleEditor({ articleId, onBack, onSave }: ArticleEditorProps) {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deploying, setDeploying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isDirty, setIsDirty] = useState(false);
  const [editorLang, setEditorLang] = useState<'id' | 'en'>('id');
  const toast = useToast();

  // Core Indonesian Fields
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [initialSlug, setInitialSlug] = useState('');
  const [initialPublishedAt, setInitialPublishedAt] = useState<string | null>(null);
  const [category, setCategory] = useState('Interior');
  const [author, setAuthor] = useState('Bina Project Editorial');
  const [authorRole, setAuthorRole] = useState('');
  const [publishDate, setPublishDate] = useState(
    new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
  );
  const [excerpt, setExcerpt] = useState('');
  const [content, setContent] = useState('');
  const [coverImage, setCoverImage] = useState('');
  const [altCoverImage, setAltCoverImage] = useState('');
  const [coverCaption, setCoverCaption] = useState('');
  const [status, setStatus] = useState<'published' | 'draft'>('published');
  const [readingTime, setReadingTime] = useState(1);

  // GEO Structured Fields (ID)
  const [keyTakeaways, setKeyTakeaways] = useState('');
  const [faqs, setFaqs] = useState<ArticleFaqItem[]>([]);

  // Optional English Fields (/en/blog/[slug])
  const [titleEn, setTitleEn] = useState('');
  const [excerptEn, setExcerptEn] = useState('');
  const [contentEn, setContentEn] = useState('');
  const [keyTakeawaysEn, setKeyTakeawaysEn] = useState('');
  const [faqsEn, setFaqsEn] = useState<ArticleFaqItem[]>([]);
  const [metaTitleEn, setMetaTitleEn] = useState('');
  const [metaDescriptionEn, setMetaDescriptionEn] = useState('');

  // SEO Fields (ID)
  const [metaTitle, setMetaTitle] = useState('');
  const [metaDescription, setMetaDescription] = useState('');
  const [focusKeyword, setFocusKeyword] = useState('');
  const [ogImageType, setOgImageType] = useState<'branded' | 'raw_cover'>('branded');
  const [autoSlug, setAutoSlug] = useState(!articleId);
  const [isSlugLocked, setIsSlugLocked] = useState(Boolean(articleId));
  const [slugAvailable, setSlugAvailable] = useState<boolean | null>(null);

  useEffect(() => {
    if (!articleId || !supabase) return;

    async function loadArticle() {
      setLoading(true);
      try {
        const { data, error: err } = await supabase!
          .from('articles')
          .select('*')
          .eq('id', articleId)
          .single();

        if (err) throw err;
        if (data) {
          setTitle(data.title || '');
          setSlug(data.slug || '');
          setInitialSlug(data.slug || '');
          setInitialPublishedAt(data.published_at || null);
          setCategory(data.category || 'Interior');
          setAuthor(data.author || 'Bina Project Editorial');
          setAuthorRole(data.author_role || '');
          setPublishDate(
            data.publish_date ||
              new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
          );
          setExcerpt(data.excerpt || '');
          setContent(data.content || '');
          setCoverImage(data.cover_image || '');
          setAltCoverImage(data.alt_cover_image || '');
          setCoverCaption(data.cover_caption || '');
          setStatus(data.status === 'draft' ? 'draft' : 'published');
          setReadingTime(calculateReadingTimeMinutes(data.content || ''));
          setMetaTitle(data.meta_title || '');
          setMetaDescription(data.meta_description || '');
          setFocusKeyword(data.focus_keyword || '');
          if (data.og_image_type) setOgImageType(data.og_image_type);
          setKeyTakeaways(data.key_takeaways || '');
          setFaqs(Array.isArray(data.faqs) ? data.faqs : []);
          setTitleEn(data.title_en || '');
          setExcerptEn(data.excerpt_en || '');
          setContentEn(data.content_en || '');
          setKeyTakeawaysEn(data.key_takeaways_en || '');
          setFaqsEn(Array.isArray(data.faqs_en) ? data.faqs_en : []);
          setMetaTitleEn(data.meta_title_en || '');
          setMetaDescriptionEn(data.meta_description_en || '');
          setAutoSlug(false);
          setIsSlugLocked(true);
          setIsDirty(false);
        }
      } catch (err: any) {
        setError('Gagal memuat artikel: ' + err.message);
        toast.error('Gagal Memuat Artikel', err.message);
      } finally {
        setLoading(false);
      }
    }

    loadArticle();
  }, [articleId]);

  const handleTitleChange = (val: string) => {
    setTitle(val);
    setIsDirty(true);
    if (autoSlug && !isSlugLocked) {
      const generated = generateSlug(val);
      setSlug(generated);
      validateSlug(generated);
    }
  };

  const handleSlugChange = (val: string) => {
    setAutoSlug(false);
    setIsDirty(true);
    const cleaned = generateSlug(val);
    setSlug(cleaned);
    validateSlug(cleaned);
  };

  const validateSlug = async (checkValue: string) => {
    if (!checkValue) {
      setSlugAvailable(null);
      return;
    }
    const isAvail = await checkSlugAvailability(checkValue, 'articles', articleId);
    setSlugAvailable(isAvail);
  };

  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isDirty) {
        e.preventDefault();
        e.returnValue = '';
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  const handleBack = () => {
    if (isDirty) {
      if (!window.confirm('Ada perubahan artikel yang belum disimpan. Yakin ingin keluar?')) {
        return;
      }
    }
    onBack && onBack();
  };

  const handleContentChange = (val: string) => {
    setContent(val);
    setIsDirty(true);
    setReadingTime(calculateReadingTimeMinutes(val));
  };

  const handleAuthorPresetChange = (selectedName: string) => {
    setAuthor(selectedName);
    setIsDirty(true);
    const preset = AUTHOR_PRESETS.find((p) => p.name === selectedName);
    if (preset) {
      setAuthorRole(preset.role);
    }
  };

  // FAQ Repeater Helpers
  const activeFaqsList = editorLang === 'en' ? faqsEn : faqs;
  const setActiveFaqsList = editorLang === 'en' ? setFaqsEn : setFaqs;

  const handleAddFaq = () => {
    setActiveFaqsList((prev) => [...prev, { question: '', answer: '' }]);
    setIsDirty(true);
  };

  const handleUpdateFaq = (idx: number, field: 'question' | 'answer', val: string) => {
    setActiveFaqsList((prev) => prev.map((item, i) => (i === idx ? { ...item, [field]: val } : item)));
    setIsDirty(true);
  };

  const handleRemoveFaq = (idx: number) => {
    setActiveFaqsList((prev) => prev.filter((_, i) => i !== idx));
    setIsDirty(true);
  };

  // Live Editorial & GEO Readiness Diagnostics
  const readiness = useMemo(() => {
    const analyzed = prepareEditorialArticleHtml(content, 'id');
    const cleanFaqs = faqs.filter((f) => f.question.trim().length >= 5 && f.answer.trim().length >= 10);
    const metaDescEffective = (metaDescription || excerpt || '').trim();
    const takeawayWords = countWords(keyTakeaways);
    const hasEnReady = Boolean(titleEn.trim() && countWords(contentEn) >= 5);

    const checks = [
      {
        label: `Panjang naskah (${analyzed.wordCount} kata, target >= 600)`,
        ok: analyzed.wordCount >= 600,
      },
      {
        label: `Subjudul H2 untuk Daftar Isi (${analyzed.h2Count} H2, target >= 2)`,
        ok: analyzed.h2Count >= 2,
      },
      {
        label: `Ringkasan Answer-First (${takeawayWords} kata, ideal 35-70)`,
        ok: takeawayWords >= 25,
      },
      {
        label: analyzed.hasTable ? 'Tabel perbandingan / RAB terdeteksi' : 'Belum ada tabel data / perbandingan',
        ok: analyzed.hasTable,
      },
      {
        label: `FAQ Artikel untuk FAQPage schema (${cleanFaqs.length} item, target >= 2)`,
        ok: cleanFaqs.length >= 2,
      },
      {
        label: `Meta description (${metaDescEffective.length}/160 char, ideal 110-160)`,
        ok: metaDescEffective.length >= 110 && metaDescEffective.length <= 160,
      },
    ];

    const passed = checks.filter((c) => c.ok).length;
    return { checks, passed, total: checks.length, hasEnReady, wordCount: analyzed.wordCount };
  }, [content, faqs, metaDescription, excerpt, keyTakeaways, titleEn, contentEn]);

  const handleSave = async (autoDeploy = false) => {
    const cleanedFaqs = faqs
      .map((f) => ({ question: f.question.trim(), answer: f.answer.trim() }))
      .filter((f) => f.question || f.answer);
    const cleanedFaqsEn = faqsEn
      .map((f) => ({ question: f.question.trim(), answer: f.answer.trim() }))
      .filter((f) => f.question || f.answer);

    const computedReadingMinutes = calculateReadingTimeMinutes(content);

    const validation = articleFormSchema.safeParse({
      title,
      slug,
      category,
      publish_date: publishDate,
      excerpt,
      content,
      cover_image: coverImage,
      alt_cover_image: altCoverImage,
      cover_caption: coverCaption,
      meta_title: metaTitle,
      meta_description: metaDescription,
      focus_keyword: focusKeyword,
      author,
      author_role: authorRole,
      key_takeaways: keyTakeaways,
      faqs: cleanedFaqs,
      title_en: titleEn,
      excerpt_en: excerptEn,
      content_en: contentEn,
      meta_title_en: metaTitleEn,
      meta_description_en: metaDescriptionEn,
      key_takeaways_en: keyTakeawaysEn,
      faqs_en: cleanedFaqsEn,
      og_image_type: ogImageType,
      status,
    });

    if (!validation.success) {
      setError(validation.error.issues[0].message);
      return;
    }

    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      if (!supabase) throw new Error('Koneksi Supabase tidak tersedia.');

      const isAvail = await checkSlugAvailability(slug, 'articles', articleId);
      if (!isAvail) {
        throw new Error(`Slug URL "${slug}" sudah digunakan pada artikel lain.`);
      }

      const hasEnReady = Boolean(titleEn.trim() && countWords(contentEn) >= 5);

      // 301 Redirect Protection (records ID path and optionally EN path)
      if (articleId && initialSlug && initialSlug !== slug && status === 'published') {
        const redirectRes = await record301Redirect(initialSlug, slug, 'blog', hasEnReady);
        if (!redirectRes.success) {
          console.warn('Gagal mencatat 301 redirect artikel:', redirectRes.message);
        }
      }

      const nowIso = new Date().toISOString();
      const resolvedPublishedAt =
        status === 'published' ? initialPublishedAt || nowIso : initialPublishedAt || null;

      const payload: Record<string, any> = {
        title: title.trim(),
        slug: slug.trim(),
        category,
        author: author.trim() || 'Bina Project Editorial',
        author_role: authorRole.trim() || null,
        publish_date:
          publishDate.trim() ||
          new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }),
        excerpt: excerpt.trim(),
        content,
        cover_image: coverImage,
        alt_cover_image: altCoverImage.trim(),
        cover_caption: coverCaption.trim() || null,
        og_image_type: ogImageType,
        status,
        reading_time: computedReadingMinutes,
        published_at: resolvedPublishedAt,
        meta_title: metaTitle.trim() || null,
        meta_description: metaDescription.trim() || null,
        focus_keyword: focusKeyword.trim() || null,
        key_takeaways: keyTakeaways.trim() || null,
        key_takeaways_en: keyTakeawaysEn.trim() || null,
        faqs: cleanedFaqs.length > 0 ? cleanedFaqs : [],
        faqs_en: cleanedFaqsEn.length > 0 ? cleanedFaqsEn : [],
        title_en: titleEn.trim() || null,
        excerpt_en: excerptEn.trim() || null,
        content_en: contentEn.trim() || null,
        meta_title_en: metaTitleEn.trim() || null,
        meta_description_en: metaDescriptionEn.trim() || null,
        updated_at: nowIso,
      };

      const executeMutationWithFallback = async (workingPayload: Record<string, any>) => {
        const droppedCols: string[] = [];
        for (let attempt = 0; attempt < OPTIONAL_SCHEMA_COLUMNS.length + 1; attempt++) {
          const res = articleId
            ? await supabase!.from('articles').update(workingPayload).eq('id', articleId)
            : await supabase!.from('articles').insert([workingPayload]);

          if (!res.error) return { droppedCols };

          const errMsg = res.error.message || '';
          const missingCol = OPTIONAL_SCHEMA_COLUMNS.find(
            (col) => col in workingPayload && errMsg.includes(col)
          );
          if (missingCol) {
            delete workingPayload[missingCol];
            droppedCols.push(missingCol);
            continue;
          }

          throw res.error;
        }
        return { droppedCols };
      };

      const { droppedCols } = await executeMutationWithFallback({ ...payload });
      setReadingTime(computedReadingMinutes);
      setInitialPublishedAt(resolvedPublishedAt);
      setIsDirty(false);

      if (droppedCols.length > 0) {
        toast.info(
          'Artikel Tersimpan (Migrasi SQL Belum Dijalankan)',
          `Kolom baru (${droppedCols.slice(0, 3).join(', ')}...) belum ada di database. Jalankan file supabase/migrations/20261206_blog_geo_bilingual.sql di Supabase SQL Editor.`
        );
      } else {
        toast.success('Artikel Berhasil Disimpan', 'Seluruh data naskah, SEO, dan GEO telah tersimpan.');
      }
      setSuccess('Artikel berhasil disimpan!');

      if (autoDeploy) {
        setDeploying(true);
        const deployToastId = toast.loading('Memicu deployment & sinyal pengindeksan...');
        const [deployRes] = await Promise.all([
          triggerCloudflareDeploy(),
          submitContentUrl('blog', slug, { includeEn: hasEnReady }).catch(() => null),
        ]);
        toast.dismiss(deployToastId);
        if (deployRes.success) {
          toast.success(
            'Deploy & Indexing Terpicu',
            'Website sedang diperbarui, 301 redirect disinkronkan saat build, dan URL dikirim ke IndexNow.'
          );
          setSuccess('Artikel tersimpan, Trigger Deploy ke Cloudflare Pages & IndexNow berhasil dikirim!');
        } else {
          toast.error('Deploy Gagal', deployRes.message);
          setError('Artikel tersimpan, namun webhook Cloudflare gagal: ' + deployRes.message);
        }
        setDeploying(false);
      }

      setTimeout(() => {
        onSave && onSave(articleId!);
      }, 1200);
    } catch (err: any) {
      const msg = err?.message || 'Terjadi kesalahan saat menyimpan artikel.';
      setError(msg);
      toast.error('Gagal Menyimpan Artikel', msg);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto space-y-6 pb-28 animate-in fade-in duration-150">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200/80 pb-4">
          <div className="flex items-center gap-3">
            <Skeleton className="h-9 w-9 rounded-xl" />
            <div className="space-y-2">
              <Skeleton className="h-6 w-48 rounded-lg" />
              <Skeleton className="h-4 w-72 rounded-md" />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Skeleton className="h-9 w-24 rounded-xl" />
            <Skeleton className="h-9 w-36 rounded-xl" />
          </div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-6">
            <Card className="p-6 space-y-4 rounded-2xl">
              <Skeleton className="h-5 w-40 rounded-md" />
              <Skeleton className="h-10 w-full rounded-xl" />
              <Skeleton className="h-44 w-full rounded-xl" />
            </Card>
          </div>
          <div className="lg:col-span-5 space-y-6">
            <Card className="p-5 space-y-3 rounded-2xl">
              <Skeleton className="h-5 w-40 rounded-md" />
              <Skeleton className="h-36 w-full rounded-xl" />
            </Card>
          </div>
        </div>
      </div>
    );
  }

  const takeawayWordsActive = countWords(editorLang === 'en' ? keyTakeawaysEn : keyTakeaways);

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-28">
      {/* Sticky Action Bar */}
      <div className="sticky top-0 z-20 bg-white/95 backdrop-blur-xs border border-slate-200/90 rounded-xl p-3.5 shadow-xs mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Button
            variant="outline"
            size="icon"
            onClick={handleBack}
            className="h-8 w-8 text-slate-600 shrink-0"
            title="Kembali ke Daftar Artikel"
          >
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base font-semibold tracking-tight text-slate-900 truncate">
                {articleId ? 'Edit Artikel' : 'Tulis Artikel Baru'}
              </h2>
              <Badge variant={status === 'published' ? 'success' : 'warning'} className="text-[11px] py-0 px-2">
                {status === 'published' ? 'Live di Web' : 'Draft'}
              </Badge>
              {readiness.hasEnReady && (
                <Badge variant="secondary" className="text-[11px] py-0 px-2 bg-blue-50 text-[#1B365D] border border-blue-200">
                  EN Aktif (/en)
                </Badge>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-0.5 truncate">
              Selaras penuh dengan tampilan monograf /blog/[slug], schema JSON-LD, dan GEO.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleSave(false)}
            disabled={saving || deploying}
            className="text-xs font-semibold gap-1.5"
          >
            <Save className="w-3.5 h-3.5 text-slate-500" />
            <span>{saving && !deploying ? 'Menyimpan...' : 'Simpan Draft'}</span>
          </Button>

          <Button
            size="sm"
            onClick={() => handleSave(true)}
            disabled={saving || deploying}
            className="text-xs font-semibold gap-1.5"
          >
            {deploying ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Rocket className="w-3.5 h-3.5" />}
            <span>{deploying ? 'Mempublikasikan...' : 'Simpan & Publikasikan'}</span>
          </Button>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-md bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {success && (
        <div className="p-3 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-center gap-2">
          <Check className="w-4 h-4 flex-shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {/* Main Two Column Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Content, Media, GEO & FAQ */}
        <div className="lg:col-span-7 space-y-6">
          <Card className="rounded-xl shadow-xs">
            <CardHeader className="pb-3 border-b border-slate-100">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <CardTitle className="text-sm font-semibold text-slate-900">
                    Konten &amp; Naskah Artikel
                  </CardTitle>
                  <CardDescription className="text-xs text-slate-500">
                    {editorLang === 'id'
                      ? 'Naskah utama Bahasa Indonesia (/blog/[slug]/)'
                      : 'Terjemahan Bahasa Inggris opsional (/en/blog/[slug]/ hanya tayang jika terisi)'}
                  </CardDescription>
                </div>

                {/* Language Tab Switcher */}
                <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg border border-slate-200/80">
                  <button
                    type="button"
                    onClick={() => setEditorLang('id')}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-md transition-all cursor-pointer ${
                      editorLang === 'id'
                        ? 'bg-[#1B365D] text-white shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <span>ID (Utama)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditorLang('en')}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-md transition-all cursor-pointer ${
                      editorLang === 'en'
                        ? 'bg-[#1B365D] text-white shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Languages className="w-3.5 h-3.5" />
                    <span>EN (Opsional)</span>
                  </button>
                </div>
              </div>
            </CardHeader>

            <CardContent className="pt-4 space-y-4">
              {editorLang === 'id' ? (
                <>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-800 block">
                      Judul Artikel <span className="text-rose-500">*</span>
                    </label>
                    <Input
                      value={title}
                      onChange={(e) => handleTitleChange(e.target.value)}
                      placeholder="Contoh: Biaya Bangun Rumah per m2 di Malang 2026 & Rincian RAB"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-800 block">Kategori Artikel</label>
                      <select
                        value={category}
                        onChange={(e) => {
                          setCategory(e.target.value);
                          setIsDirty(true);
                        }}
                        className="flex h-9 w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 shadow-2xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B365D]/20 focus-visible:border-[#1B365D]"
                      >
                        <option value="Interior">Interior</option>
                        <option value="Konstruksi">Konstruksi</option>
                        <option value="Arsitektur">Arsitektur</option>
                        <option value="Tips & Panduan">Tips &amp; Panduan</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-800 block">Tanggal Publikasi</label>
                      <Input
                        value={publishDate}
                        onChange={(e) => {
                          setPublishDate(e.target.value);
                          setIsDirty(true);
                        }}
                        placeholder="12 September 2026"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-800 flex items-center justify-between">
                        <span>Penulis (E-E-A-T Author)</span>
                        <select
                          aria-label="Pilih preset penulis tim Bina Project"
                          value={AUTHOR_PRESETS.some((p) => p.name === author) ? author : ''}
                          onChange={(e) => e.target.value && handleAuthorPresetChange(e.target.value)}
                          className="text-[11px] font-medium text-[#1B365D] bg-transparent cursor-pointer focus:outline-none"
                        >
                          <option value="">Pilih Tim...</option>
                          {AUTHOR_PRESETS.map((p) => (
                            <option key={p.name} value={p.name}>
                              {p.name}
                            </option>
                          ))}
                        </select>
                      </label>
                      <Input
                        value={author}
                        onChange={(e) => {
                          setAuthor(e.target.value);
                          setIsDirty(true);
                        }}
                        placeholder="Bina Project Editorial"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-800 flex items-center">
                        Kredensial / Jabatan Penulis
                        <HelpTooltip content="Masuk ke schema Person (jobTitle) untuk memperkuat otoritas E-E-A-T di Google dan AI Search." />
                      </label>
                      <Input
                        value={authorRole}
                        onChange={(e) => {
                          setAuthorRole(e.target.value);
                          setIsDirty(true);
                        }}
                        placeholder="Contoh: Project Management Specialist (Insinyur Sipil)"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-800 flex items-center">
                      Ringkasan Singkat Artikel (Excerpt) <span className="text-rose-500 ml-0.5">*</span>
                      <HelpTooltip content="Wajib minimal 20 karakter (maks 300). Muncul di kartu blog dan menjadi cadangan deskripsi Google." />
                    </label>
                    <Textarea
                      rows={3}
                      value={excerpt}
                      onChange={(e) => {
                        setExcerpt(e.target.value);
                        setIsDirty(true);
                      }}
                      placeholder="Tulis 1-2 kalimat ringkas yang berbeda dari paragraf pertama agar tidak duplikatif..."
                    />
                  </div>

                  <div className="space-y-1.5 pt-1">
                    <RichTextEditor
                      label="Isi Konten Artikel (ID)"
                      value={content}
                      onChange={handleContentChange}
                      readingTime={readingTime}
                      previewLang="id"
                      placeholder="Tulis naskah lengkap minimal 600 kata dengan >= 2 Heading H2, tabel perbandingan, dan contoh nyata..."
                    />
                  </div>
                </>
              ) : (
                <>
                  <div className="p-3 rounded-lg bg-blue-50/70 border border-blue-200/80 text-xs text-slate-700 leading-relaxed">
                    Halaman <strong>/en/blog/{slug || 'slug'}/</strong> dan tag <code>hreflang="en"</code> hanya akan diterbitkan otomatis apabila <strong>English Title</strong> dan <strong>English Content</strong> di tab ini terisi. Kosongkan jika artikel hanya untuk audiens Indonesia.
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-800 block">
                      English Article Title
                    </label>
                    <Input
                      value={titleEn}
                      onChange={(e) => {
                        setTitleEn(e.target.value);
                        setIsDirty(true);
                      }}
                      placeholder="Example: Modern Kitchen Set Design Tips for Comfortable Homes"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-800 block">
                      English Short Summary (Excerpt)
                    </label>
                    <Textarea
                      rows={3}
                      value={excerptEn}
                      onChange={(e) => {
                        setExcerptEn(e.target.value);
                        setIsDirty(true);
                      }}
                      placeholder="Write a 1-2 sentence English summary..."
                    />
                  </div>

                  <div className="space-y-1.5 pt-1">
                    <RichTextEditor
                      label="Article Body Content (EN)"
                      value={contentEn}
                      onChange={(val) => {
                        setContentEn(val);
                        setIsDirty(true);
                      }}
                      readingTime={calculateReadingTimeMinutes(contentEn)}
                      previewLang="en"
                      placeholder="Write the full English article content here..."
                    />
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          {/* GEO: Answer-First Takeaways & FAQ Schema Card */}
          <Card className="rounded-xl shadow-xs">
            <CardHeader className="pb-3 border-b border-slate-100">
              <CardTitle className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-[#1B365D]" />
                <span>Optimasi GEO: Ringkasan Cepat &amp; FAQ Schema ({editorLang.toUpperCase()})</span>
              </CardTitle>
              <CardDescription className="text-xs text-slate-500">
                Membantu Google AI Overviews, ChatGPT Search, dan Perplexity mengutip jawaban langsung dari artikel Anda.
              </CardDescription>
            </CardHeader>

            <CardContent className="pt-4 space-y-5">
              {/* Answer-First Key Takeaways */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-800 flex items-center">
                    {editorLang === 'id'
                      ? 'Ringkasan Jawaban Cepat (Answer-First / Key Takeaways)'
                      : 'English Key Takeaways (Answer-First)'}
                    <HelpTooltip content="Paragraf 40-60 kata di atas artikel yang langsung menjawab pertanyaan utama pembaca secara faktual dan mandiri." />
                  </label>
                  <span
                    className={`text-[11px] font-semibold ${
                      takeawayWordsActive >= 30 && takeawayWordsActive <= 75
                        ? 'text-emerald-600'
                        : 'text-slate-400'
                    }`}
                  >
                    {takeawayWordsActive} kata (ideal 40-60)
                  </span>
                </div>
                <Textarea
                  rows={3}
                  value={editorLang === 'id' ? keyTakeaways : keyTakeawaysEn}
                  onChange={(e) => {
                    if (editorLang === 'id') setKeyTakeaways(e.target.value);
                    else setKeyTakeawaysEn(e.target.value);
                    setIsDirty(true);
                  }}
                  placeholder={
                    editorLang === 'id'
                      ? 'Contoh: Kitchen set ideal memadukan tinggi meja kerja ergonomis 85-90 cm, material plywood anti-lembap finishing HPL/Duco, dan zonasi segitiga kerja...'
                      : 'Write a direct 40-60 word factual answer summarizing this guide...'
                  }
                />
              </div>

              {/* FAQ Repeater for Automatic FAQPage JSON-LD */}
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                      <HelpCircle className="w-3.5 h-3.5 text-[#1B365D]" />
                      {editorLang === 'id' ? 'FAQ Artikel (Otomatis jadi FAQPage JSON-LD)' : 'English Article FAQs'}
                    </span>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Tampil sebagai accordion rapi di bawah artikel sekaligus terindeks sebagai skema FAQPage.
                    </p>
                  </div>
                  <Button type="button" variant="outline" size="sm" onClick={handleAddFaq} className="h-8 text-xs gap-1">
                    <Plus className="w-3.5 h-3.5" />
                    <span>Tambah FAQ</span>
                  </Button>
                </div>

                {activeFaqsList.length === 0 ? (
                  <div className="p-3.5 rounded-lg border border-dashed border-slate-200 bg-slate-50/70 text-center text-xs text-slate-500">
                    Belum ada FAQ. Klik <strong>Tambah FAQ</strong> untuk menambahkan 2-5 pertanyaan umum calon klien.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {activeFaqsList.map((item, idx) => (
                      <div key={idx} className="p-3 rounded-lg border border-slate-200 bg-slate-50/60 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-semibold text-slate-500 uppercase">FAQ #{idx + 1}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveFaq(idx)}
                            className="inline-flex items-center gap-1 text-[11px] font-medium text-rose-600 hover:text-rose-800 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Hapus</span>
                          </button>
                        </div>
                        <Input
                          value={item.question}
                          onChange={(e) => handleUpdateFaq(idx, 'question', e.target.value)}
                          placeholder={
                            editorLang === 'id'
                              ? 'Pertanyaan: Berapa estimasi biaya pembuatan kitchen set per meter di Malang?'
                              : 'Question: How long does custom kitchen set fabrication take?'
                          }
                          className="bg-white text-xs"
                        />
                        <Textarea
                          rows={2}
                          value={item.answer}
                          onChange={(e) => handleUpdateFaq(idx, 'answer', e.target.value)}
                          placeholder={
                            editorLang === 'id'
                              ? 'Jawaban faktual langsung 1-3 kalimat (sertakan angka/garansi bila relevan)...'
                              : 'Direct factual answer in 1-3 sentences...'
                          }
                          className="bg-white text-xs"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <ImageUploader
            label="Cover Gambar Artikel"
            value={coverImage}
            onChange={(url) => {
              setCoverImage(url);
              setIsDirty(true);
            }}
            altText={altCoverImage}
            onAltChange={(alt) => {
              setAltCoverImage(alt);
              setIsDirty(true);
            }}
            bucket="media"
            folder="blog"
            requiredAlt={true}
          />

          <Card className="rounded-xl shadow-xs">
            <CardContent className="pt-4 space-y-1.5">
              <label className="text-xs font-semibold text-slate-800 flex items-center">
                Caption Foto Sampul (Opsional)
                <HelpTooltip content="Keterangan singkat di bawah gambar cover (misal: lokasi proyek, material, atau konteks foto) untuk pembaca dan AI multimodal." />
              </label>
              <Input
                value={coverCaption}
                onChange={(e) => {
                  setCoverCaption(e.target.value);
                  setIsDirty(true);
                }}
                placeholder="Contoh: Proyek custom kitchen set HPL anti-lembap oleh tim workshop Bina Project di Surabaya."
              />
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Editorial Checklist, Slug, Status, SEO & SERP */}
        <div className="lg:col-span-5 space-y-6">
          {/* Live Editorial & GEO Readiness Checklist */}
          <Card className="shadow-xs rounded-xl border-slate-200">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-semibold text-slate-900">
                  Skor Kesiapan Editorial &amp; GEO
                </CardTitle>
                <span
                  className={`text-xs font-bold px-2 py-0.5 rounded-md ${
                    readiness.passed >= 5
                      ? 'bg-emerald-100 text-emerald-800'
                      : readiness.passed >= 3
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {readiness.passed}/{readiness.total} Lulus
                </span>
              </div>
              <CardDescription className="text-xs text-slate-500">
                Panduan otomatis agar artikel kuat di Google Search &amp; AI Overviews
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-1 space-y-2">
              {readiness.checks.map((item, idx) => (
                <div key={idx} className="flex items-start gap-2 text-xs">
                  {item.ok ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <CircleAlert className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                  )}
                  <span className={item.ok ? 'text-slate-700 font-medium' : 'text-slate-500'}>{item.label}</span>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Smart Slug Engine with Padlock */}
          <Card className="shadow-xs rounded-xl">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm flex items-center gap-1.5 font-semibold text-slate-900">
                  <Globe className="w-4 h-4 text-slate-500" />
                  <span>Alamat Link Halaman</span>
                  <HelpTooltip content="Alamat link halaman artikel (misal: binaproject.id/blog/tips-memilih-kontraktor/). Perubahan slug otomatis dicatat menjadi HTTP 301 saat build." />
                </CardTitle>
                <div className="flex items-center gap-2">
                  {!isSlugLocked && (
                    <button
                      type="button"
                      onClick={() => {
                        setAutoSlug(true);
                        const generated = generateSlug(title);
                        setSlug(generated);
                        validateSlug(generated);
                      }}
                      className="text-xs text-[#1B365D] hover:underline font-semibold cursor-pointer"
                    >
                      Reset dari Judul
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setIsSlugLocked((prev) => !prev)}
                    className={`flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-md border transition-colors cursor-pointer ${
                      isSlugLocked
                        ? 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                        : 'border-amber-200 bg-amber-50 text-amber-800'
                    }`}
                  >
                    {isSlugLocked ? (
                      <>
                        <Lock className="w-3 h-3 text-slate-500" />
                        <span>Terkunci</span>
                      </>
                    ) : (
                      <>
                        <Unlock className="w-3 h-3 text-amber-600" />
                        <span>Buka Kunci</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
              <CardDescription className="text-xs text-slate-500">
                {isSlugLocked
                  ? 'Alamat link dikunci otomatis untuk mencegah link rusak tak sengaja.'
                  : 'Mode ubah link aktif. Gunakan huruf kecil dan tanda hubung (-).'}
              </CardDescription>
            </CardHeader>

            <CardContent className="pt-2 space-y-3">
              <div className="space-y-1.5">
                <div
                  className={`flex rounded-lg border shadow-2xs transition-all overflow-hidden ${
                    isSlugLocked
                      ? 'bg-slate-50/80 border-slate-200'
                      : 'bg-white border-[#1B365D] ring-2 ring-[#1B365D]/10'
                  }`}
                >
                  <span className="inline-flex items-center px-3 bg-slate-100 text-slate-500 text-xs font-mono select-none border-r border-slate-200">
                    /blog/
                  </span>
                  <input
                    type="text"
                    value={slug}
                    readOnly={isSlugLocked}
                    onChange={(e) => handleSlugChange(e.target.value)}
                    placeholder="tips-memilih-kontraktor-malang"
                    className={`flex-1 px-3 py-2 text-xs font-mono focus:outline-none ${
                      isSlugLocked ? 'text-slate-600 bg-slate-50/80 cursor-not-allowed' : 'text-slate-900 bg-white'
                    }`}
                  />
                </div>

                <div className="flex items-center justify-between text-xs pt-1 flex-wrap gap-1">
                  {slugAvailable === true && (
                    <span className="text-emerald-600 flex items-center gap-1 font-medium text-[11px]">
                      <Check className="w-3.5 h-3.5" /> Alamat link aman &amp; siap dipakai
                    </span>
                  )}
                  {slugAvailable === false && (
                    <span className="text-rose-600 flex items-center gap-1 font-medium text-[11px]">
                      <AlertCircle className="w-3.5 h-3.5" /> Alamat link sudah pernah digunakan!
                    </span>
                  )}
                  {initialSlug && initialSlug !== slug && (
                    <span className="text-amber-600 text-[11px] font-medium">
                      (HTTP 301 redirect dari /blog/{initialSlug} akan dibuat saat publikasi/build)
                    </span>
                  )}
                </div>
              </div>

              <div className="space-y-1.5 pt-1">
                <label className="text-xs font-semibold text-slate-700 flex items-center">
                  Target Kata Kunci Google
                  <HelpTooltip content="Dipakai juga untuk mencocokkan 3 proyek portofolio terkait di bawah artikel." />
                </label>
                <Input
                  value={focusKeyword}
                  onChange={(e) => {
                    setFocusKeyword(e.target.value);
                    setIsDirty(true);
                  }}
                  placeholder="Contoh: kontraktor rumah malang, kitchen set hpl"
                />
              </div>
            </CardContent>
          </Card>

          {/* Visibility & Status Card */}
          <Card className="shadow-xs rounded-xl">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold text-slate-900">Status Publikasi</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50 border border-slate-100">
                <div>
                  <label className="text-xs font-medium text-slate-700 flex items-center">
                    Status Publikasi
                    <HelpTooltip content="Pilih 'Published' agar tayang di binaproject.id atau 'Draft' saat masih disunting." />
                  </label>
                  <span className="text-[11px] text-slate-500">
                    {status === 'published' ? 'Tayang di Website Publik' : 'Draft Internal'}
                  </span>
                </div>
                <div className="flex items-center p-1 bg-white rounded-lg border border-slate-200 shadow-2xs">
                  <button
                    type="button"
                    onClick={() => {
                      setStatus('draft');
                      setIsDirty(true);
                    }}
                    className={`px-3 py-1 text-xs font-medium rounded-md transition-all cursor-pointer ${
                      status === 'draft' ? 'bg-slate-100 text-slate-900 font-semibold' : 'text-slate-500'
                    }`}
                  >
                    Draft
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setStatus('published');
                      setIsDirty(true);
                    }}
                    className={`px-3 py-1 text-xs font-medium rounded-md transition-all cursor-pointer ${
                      status === 'published' ? 'bg-[#1B365D] text-white font-semibold shadow-2xs' : 'text-slate-500'
                    }`}
                  >
                    Published
                  </button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Custom Meta Tag Card */}
          <Card className="shadow-xs rounded-xl">
            <CardHeader className="pb-3">
              <div className="flex items-center gap-1.5">
                <CardTitle className="text-sm font-semibold text-slate-900">
                  Pengaturan SEO Google ({editorLang.toUpperCase()})
                </CardTitle>
                <HelpTooltip content="Opsional. Jika dikosongkan, halaman akan memakai Judul Artikel + suffix Blog Bina Project dan Excerpt terpotong rapi <= 158 karakter." />
              </div>
              <CardDescription className="text-xs text-slate-500">
                Kustomisasi judul dan ringkasan khusus untuk hasil pencarian Google
              </CardDescription>
            </CardHeader>

            <CardContent className="pt-4 space-y-3">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-700 flex items-center">
                  {editorLang === 'id' ? 'Judul Tampilan Google (Meta Title)' : 'English Meta Title'}
                </label>
                <Input
                  value={editorLang === 'id' ? metaTitle : metaTitleEn}
                  onChange={(e) => {
                    if (editorLang === 'id') setMetaTitle(e.target.value);
                    else setMetaTitleEn(e.target.value);
                    setIsDirty(true);
                  }}
                  placeholder={
                    editorLang === 'id'
                      ? 'Contoh: 7 Tips Kontraktor Rumah Malang Terbaik (Panduan 2026)'
                      : 'Example: Modern Kitchen Set Design Guide (2026)'
                  }
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-700 flex items-center">
                  {editorLang === 'id' ? 'Kalimat Ringkasan Google (Meta Description)' : 'English Meta Description'}
                </label>
                <Textarea
                  rows={2}
                  value={editorLang === 'id' ? metaDescription : metaDescriptionEn}
                  onChange={(e) => {
                    if (editorLang === 'id') setMetaDescription(e.target.value);
                    else setMetaDescriptionEn(e.target.value);
                    setIsDirty(true);
                  }}
                  placeholder="Deskripsi 120-155 karakter yang padat dan menarik klik..."
                />
              </div>

              {/* OG Social Share Preview Selector */}
              <div className="pt-3 border-t border-slate-100 space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                    Gambar Share WhatsApp &amp; Medsos
                  </label>
                  <span className="text-[10px] bg-amber-100 text-amber-800 font-medium px-2 py-0.5 rounded-full">
                    1200 x 630 px PNG
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setOgImageType('branded');
                      setIsDirty(true);
                    }}
                    className={`p-2.5 rounded-lg border text-left transition-all cursor-pointer ${
                      ogImageType === 'branded'
                        ? 'border-amber-500 bg-amber-50/60 ring-1 ring-amber-500'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-medium text-xs text-slate-900">
                      <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
                      Split-Screen Otomatis
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                      Kartu berlogo resmi, judul rapi, waktu baca asli, dan foto cover.
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOgImageType('raw_cover');
                      setIsDirty(true);
                    }}
                    className={`p-2.5 rounded-lg border text-left transition-all cursor-pointer ${
                      ogImageType === 'raw_cover'
                        ? 'border-amber-500 bg-amber-50/60 ring-1 ring-amber-500'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-medium text-xs text-slate-900">
                      <span className="w-2 h-2 rounded-full bg-slate-400 shrink-0" />
                      Foto Cover Asli
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                      Menggunakan file foto cover polos tanpa grafis tambahan.
                    </p>
                  </button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Google SERP Simulation */}
          <GoogleSerpPreview
            title={editorLang === 'id' ? title : titleEn || title}
            metaTitle={editorLang === 'id' ? metaTitle : metaTitleEn}
            description={editorLang === 'id' ? excerpt : excerptEn || excerpt}
            metaDescription={editorLang === 'id' ? metaDescription : metaDescriptionEn}
            slug={slug}
            type="blog"
            publishedDate={publishDate}
          />
        </div>
      </div>

      {/* Sticky Bottom Floating Action Bar */}
      <div className="fixed bottom-0 left-0 md:left-72 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/90 py-3 px-4 md:px-8 shadow-lg flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="text-xs font-semibold text-slate-500 hidden sm:inline">Status:</span>
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold ${
              status === 'published' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
            }`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${status === 'published' ? 'bg-emerald-500' : 'bg-amber-500'}`} />
            {status === 'published' ? 'Tayang (Live)' : 'Draft'}
          </span>
          <span className="text-xs text-slate-500 hidden md:inline">
            {readiness.wordCount} kata / {readingTime} menit baca
          </span>
          {isDirty && (
            <span className="text-xs text-amber-600 font-medium hidden sm:inline">
              (Belum disimpan)
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleBack}
            disabled={saving || deploying}
            className="text-xs h-9 px-3 text-slate-600"
          >
            Batal
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => handleSave(false)}
            disabled={saving || deploying}
            className="text-xs h-9 px-3.5 gap-1.5 text-slate-800 font-semibold"
          >
            <Save className="w-3.5 h-3.5 text-slate-500" />
            <span>{saving && !deploying ? 'Menyimpan...' : 'Simpan Draft'}</span>
          </Button>

          <Button
            type="button"
            size="sm"
            onClick={() => handleSave(true)}
            disabled={saving || deploying}
            className="text-xs h-9 px-4 gap-1.5 bg-[#1B365D] hover:bg-[#132845] text-white shadow-xs font-semibold"
          >
            {deploying ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Rocket className="w-3.5 h-3.5" />}
            <span>{deploying ? 'Mempublikasikan...' : 'Simpan & Publikasikan'}</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
