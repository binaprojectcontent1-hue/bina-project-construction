import React, { useState } from 'react';
import {
  Library,
  Plus,
  Search,
  ExternalLink,
  Copy,
  Check,
  Trash2,
  X,
  AlertCircle,
  Folder,
} from 'lucide-react';
import { AssetItem } from '../types';
import {
  ASSET_CATEGORIES,
  AssetCategory,
  normalizeHttpsUrl,
} from '../utils/pipelineRules';

interface AssetLibraryViewProps {
  assets: AssetItem[];
  onCreateAsset: (data: {
    assetName: string;
    category: AssetCategory;
    description: string;
    driveUrl: string;
  }) => Promise<void>;
  onDeleteAsset: (assetId: string) => Promise<void>;
}

export const AssetLibraryView: React.FC<AssetLibraryViewProps> = ({
  assets,
  onCreateAsset,
  onDeleteAsset,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<'Semua' | AssetCategory>('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [assetName, setAssetName] = useState('');
  const [category, setCategory] = useState<AssetCategory>('Drone Kawasan');
  const [description, setDescription] = useState('');
  const [driveUrl, setDriveUrl] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const filteredAssets = assets.filter((item) => {
    const matchCategory =
      selectedCategory === 'Semua' || item.category === selectedCategory;
    const q = searchQuery.trim().toLowerCase();
    const matchSearch =
      !q ||
      item.assetName.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q);
    return matchCategory && matchSearch;
  });

  const handleCopyUrl = async (id: string, url: string) => {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // Fallback
    }
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleOpenModal = () => {
    setAssetName('');
    setCategory('Drone Kawasan');
    setDescription('');
    setDriveUrl('');
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!assetName.trim() || !driveUrl.trim()) {
      setFormError('Nama aset dan tautan folder Google Drive wajib diisi.');
      return;
    }

    setSaving(true);
    try {
      await onCreateAsset({
        assetName: assetName.trim(),
        category,
        description: description.trim(),
        driveUrl: normalizeHttpsUrl(driveUrl),
      });
      setIsModalOpen(false);
    } catch (err: any) {
      setFormError(err.message || 'Gagal menyimpan aset B-Roll.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Studio Header Card */}
      <div className="bg-white rounded-2xl border border-stone-200/90 shadow-card p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-stone-100 text-stone-600 border border-stone-200">
                Penyimpanan Global
              </span>
              <span className="text-[11px] font-medium text-stone-400">
                Aset Visual & Audio
              </span>
            </div>
            <h1 className="text-[20px] sm:text-[24px] font-bold text-stone-900 tracking-tight leading-tight">
              Library Aset & B-Roll
            </h1>
            <p className="text-[13px] text-stone-500 mt-1 max-w-xl">
              Koleksi rekaman drone kawasan, detail material konstruksi, template bumper grafis, dan audio studio.
            </p>
          </div>

          <button
            type="button"
            onClick={handleOpenModal}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] text-white text-[12px] sm:text-[13px] font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-sm shrink-0 self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" strokeWidth={2} />
            <span>Tambah Aset Baru</span>
          </button>
        </div>
      </div>

      {/* Control Strip: Category Tabs & Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar bg-stone-100 p-1 rounded-xl border border-stone-200/90">
          {(['Semua', ...ASSET_CATEGORIES] as const).map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`min-h-[34px] px-3.5 py-1 rounded-lg text-[12px] font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white text-stone-900 font-semibold shadow-sm border border-stone-200/70'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <div className="relative flex-1 sm:max-w-xs">
          <Search
            className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2"
            strokeWidth={1.75}
          />
          <input
            type="search"
            aria-label="Cari aset B-Roll"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama aset..."
            className="w-full min-h-[38px] pl-9 pr-3.5 py-1.5 rounded-xl bg-white border border-stone-200/90 text-[13px] text-stone-900 placeholder-stone-400 shadow-sm focus:outline-none focus:ring-2 focus:ring-[#C2410C]"
          />
        </div>
      </div>

      {/* Asset Cards Grid */}
      {filteredAssets.length === 0 ? (
        <div className="bg-white rounded-2xl border border-stone-200/90 shadow-card p-10 text-center">
          <div className="w-12 h-12 rounded-xl bg-stone-100 border border-stone-200 text-stone-400 flex items-center justify-center mx-auto mb-3">
            <Library className="w-6 h-6" strokeWidth={1.75} />
          </div>
          <h2 className="text-[16px] font-bold text-stone-900 mb-1">
            Belum Ada Aset pada Kategori Ini
          </h2>
          <p className="text-[13px] text-stone-500 mb-4 max-w-sm mx-auto">
            Simpan tautan Google Drive footage drone atau template bumper agar tim dapat langsung memakainya.
          </p>
          <button
            type="button"
            onClick={handleOpenModal}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] text-white text-[12px] sm:text-[13px] font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors shadow-sm"
          >
            <Plus className="w-4 h-4" strokeWidth={2} />
            <span>Tambah Aset Pertama</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {filteredAssets.map((asset) => (
            <article
              key={asset.id}
              className="bg-white rounded-2xl border border-stone-200/90 shadow-card hover:shadow-card-hover transition-all p-4 sm:p-5 flex flex-col justify-between group"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2 pb-2 border-b border-stone-100">
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-stone-100 text-stone-600 border border-stone-200">
                    {asset.category}
                  </span>
                  <button
                    type="button"
                    onClick={() => onDeleteAsset(asset.id)}
                    aria-label={`Hapus aset ${asset.assetName}`}
                    title="Hapus Aset"
                    className="p-1 rounded-md text-stone-400 hover:text-red-600 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                  </button>
                </div>

                <h2 className="text-[15px] font-bold text-stone-900 tracking-tight leading-snug mb-1.5 group-hover:text-[#C2410C] transition-colors">
                  {asset.assetName}
                </h2>

                {asset.description ? (
                  <p className="text-[12px] text-stone-600 leading-relaxed mb-4 line-clamp-2">
                    {asset.description}
                  </p>
                ) : (
                  <p className="text-[12px] text-stone-400 italic mb-4">
                    Tidak ada deskripsi tambahan.
                  </p>
                )}
              </div>

              <div className="pt-2 border-t border-stone-100 flex items-center gap-2">
                <a
                  href={asset.driveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 min-h-[38px] px-3.5 py-1.5 rounded-xl bg-stone-50 border border-stone-200/80 hover:bg-stone-100 text-stone-800 text-[12px] font-medium flex items-center justify-between gap-2 transition-colors"
                >
                  <span className="truncate flex items-center gap-1.5">
                    <Folder className="w-3.5 h-3.5 text-stone-500" />
                    <span>Buka Google Drive</span>
                  </span>
                  <ExternalLink className="w-3.5 h-3.5 text-stone-400 shrink-0" strokeWidth={2} />
                </a>

                <button
                  type="button"
                  onClick={() => handleCopyUrl(asset.id, asset.driveUrl)}
                  aria-label={`Salin tautan aset ${asset.assetName}`}
                  title="Salin Tautan Drive"
                  className="min-h-[38px] min-w-[38px] rounded-xl bg-white border border-stone-200/80 hover:bg-stone-100 text-stone-600 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                >
                  {copiedId === asset.id ? (
                    <Check className="w-3.5 h-3.5 text-teal-600" strokeWidth={2} />
                  ) : (
                    <Copy className="w-3.5 h-3.5" strokeWidth={1.8} />
                  )}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Modal Tambah Aset (Responsive Center on Desktop, Bottom Sheet on Mobile) */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-stone-900/50 backdrop-blur-xs p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="asset-modal-title"
        >
          <div className="w-full max-w-md bg-white rounded-t-3xl sm:rounded-2xl shadow-float p-5 sm:p-6 border border-stone-200/90">
            <div className="w-10 h-1 bg-stone-300 rounded-full mx-auto mb-3 sm:hidden" />
            <div className="flex items-center justify-between gap-3 mb-4 pb-3 border-b border-stone-100">
              <h2
                id="asset-modal-title"
                className="text-[16px] sm:text-[18px] font-bold text-stone-900"
              >
                Tambah Aset ke Global Library
              </h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                aria-label="Tutup modal aset"
                className="w-8 h-8 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-600 flex items-center justify-center cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" strokeWidth={2} />
              </button>
            </div>

            {formError && (
              <div
                role="alert"
                className="mb-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-[12px] font-medium flex items-center gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0" strokeWidth={2} />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleCreateSubmit} className="space-y-3.5">
              <div>
                <label
                  htmlFor="asset-name-input"
                  className="block text-[12px] font-medium text-stone-700 mb-1"
                >
                  Nama Aset / Koleksi B-Roll
                </label>
                <input
                  id="asset-name-input"
                  type="text"
                  value={assetName}
                  onChange={(e) => setAssetName(e.target.value)}
                  placeholder="Contoh: Drone Kawasan Sentul 4K Landscape"
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-stone-50 border border-stone-200 text-[13px] text-stone-900 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-[#C2410C] focus:bg-white"
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="asset-category-select"
                  className="block text-[12px] font-medium text-stone-700 mb-1"
                >
                  Kategori Aset
                </label>
                <select
                  id="asset-category-select"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as AssetCategory)}
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-stone-50 border border-stone-200 text-[13px] font-medium text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#C2410C] focus:bg-white"
                >
                  {ASSET_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="asset-drive-url"
                  className="block text-[12px] font-medium text-stone-700 mb-1"
                >
                  Tautan Folder Google Drive
                </label>
                <input
                  id="asset-drive-url"
                  type="text"
                  value={driveUrl}
                  onChange={(e) => setDriveUrl(e.target.value)}
                  placeholder="drive.google.com/drive/folders/..."
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-stone-50 border border-stone-200 text-[13px] text-stone-900 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-[#C2410C] focus:bg-white"
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="asset-description"
                  className="block text-[12px] font-medium text-stone-700 mb-1"
                >
                  Deskripsi / Catatan Resolusi (Opsional)
                </label>
                <textarea
                  id="asset-description"
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Contoh: Format D-Log 4K 60fps untuk grading arsitektur..."
                  className="w-full px-3.5 py-2 rounded-xl bg-stone-50 border border-stone-200 text-[13px] text-stone-900 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-[#C2410C] focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 text-[13px] font-medium cursor-pointer transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="min-h-[42px] px-5 py-2 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] text-white text-[13px] font-semibold cursor-pointer transition-colors shadow-sm"
                >
                  {saving ? 'Menyimpan...' : 'Simpan Aset'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
