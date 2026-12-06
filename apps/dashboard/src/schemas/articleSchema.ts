import { z } from 'zod';
import { stripHtmlToPlainText } from '../utils/formatContent';

const JUNK_ALT_PATTERN =
  /^(?:foto|dokumentasi|gambar)\s+(?:\d+|img|dsc|whatsapp|screenshot)|tanpa judul|piksel|\b(?:whatsapp image|img[_-]?\d+|dsc[_-]?\d+|screenshot[_-]?\d+)\b/i;

export const articleFaqItemSchema = z.object({
  question: z.string().trim().min(5, 'Pertanyaan FAQ minimal 5 karakter.'),
  answer: z.string().trim().min(10, 'Jawaban FAQ minimal 10 karakter.'),
});

export const articleFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(5, 'Judul artikel wajib diisi minimal 5 karakter.')
    .max(150, 'Judul artikel maksimal 150 karakter.'),
  slug: z
    .string()
    .trim()
    .min(3, 'Alamat link wajib diisi minimal 3 karakter.')
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      'Format alamat link tidak valid. Gunakan huruf kecil, angka, dan tanda hubung (-) saja.'
    ),
  category: z.string().trim().min(1, 'Kategori wajib dipilih.'),
  publish_date: z.string().trim().min(3, 'Tanggal publikasi wajib diisi.').optional().or(z.literal('')),
  excerpt: z
    .string()
    .trim()
    .min(20, 'Ringkasan singkat artikel wajib diisi minimal 20 karakter.')
    .max(300, 'Ringkasan artikel maksimal 300 karakter.'),
  content: z
    .string()
    .trim()
    .refine(
      (val) => stripHtmlToPlainText(val).length >= 30,
      'Isi naskah artikel wajib diisi minimal 30 karakter teks (di luar tag HTML).'
    ),
  cover_image: z
    .string()
    .trim()
    .min(1, 'Foto sampul utama wajib diunggah atau dipilih.'),
  alt_cover_image: z
    .string()
    .trim()
    .min(10, 'Deskripsi foto sampul (Alt Text) minimal 10 karakter deskriptif.')
    .refine(
      (val) => !JUNK_ALT_PATTERN.test(val),
      'Deskripsi foto sampul tidak boleh memakai nama file mentah (mis. IMG/WhatsApp/angka). Tulis deskripsi objek foto yang jelas.'
    ),
  cover_caption: z.string().trim().max(240, 'Caption foto sampul maksimal 240 karakter.').optional().or(z.literal('')),
  meta_title: z
    .string()
    .trim()
    .max(70, 'Judul tampilan Google disarankan maksimal 70 karakter.')
    .optional()
    .or(z.literal('')),
  meta_description: z
    .string()
    .trim()
    .max(160, 'Ringkasan tampilan Google disarankan maksimal 160 karakter.')
    .optional()
    .or(z.literal('')),
  focus_keyword: z.string().trim().optional().or(z.literal('')),
  author: z.string().trim().optional().or(z.literal('')),
  author_role: z.string().trim().max(150).optional().or(z.literal('')),
  key_takeaways: z.string().trim().max(600, 'Ringkasan cepat maksimal 600 karakter.').optional().or(z.literal('')),
  faqs: z.array(articleFaqItemSchema).optional(),
  // Optional English translation fields
  title_en: z.string().trim().max(150, 'English title maksimal 150 karakter.').optional().or(z.literal('')),
  excerpt_en: z.string().trim().max(300, 'English excerpt maksimal 300 karakter.').optional().or(z.literal('')),
  content_en: z.string().trim().optional().or(z.literal('')),
  meta_title_en: z.string().trim().max(70, 'English meta title maksimal 70 karakter.').optional().or(z.literal('')),
  meta_description_en: z.string().trim().max(160, 'English meta description maksimal 160 karakter.').optional().or(z.literal('')),
  key_takeaways_en: z.string().trim().max(600, 'English key takeaways maksimal 600 karakter.').optional().or(z.literal('')),
  faqs_en: z.array(articleFaqItemSchema).optional(),
  og_image_type: z.enum(['branded', 'raw_cover']).default('branded').optional(),
  status: z.enum(['published', 'draft']).default('published'),
});

export type ArticleFaqItem = z.infer<typeof articleFaqItemSchema>;
export type ArticleFormData = z.infer<typeof articleFormSchema>;
