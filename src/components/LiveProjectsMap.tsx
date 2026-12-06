import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  LayerGroup as LeafletLayerGroup,
  Map as LeafletMap,
  Marker as LeafletMarker,
} from 'leaflet';
import {
  Building2,
  Clock,
  List,
  LocateFixed,
  Lock,
  Map as MapIcon,
  MapPin,
  Maximize2,
  Minimize2,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import type { LiveProject } from '../types/liveProject';
import { FALLBACK_LIVE_PROJECTS } from '../data/liveProjects';
import { supabase } from '../lib/supabase';
import { getMediaUrl } from '../lib/cdn';
import 'leaflet/dist/leaflet.css';
import '@styles/live-projects-map.css';

type BasemapKey = 'minimal' | 'street' | 'satellite';
type SortKey = 'progress_desc' | 'updated_desc' | 'title_asc';
type MobileViewMode = 'map' | 'list';

interface LiveProjectsMapProps {
  initialCategory?: string;
  lang?: 'id' | 'en';
}

interface LiveProjectsQueryResult {
  data: LiveProject[] | null;
  error: { message?: string } | null;
}

const CATEGORY_ORDER = ['konstruksi', 'renovasi', 'interior', 'desain', 'arsitektur'];

const BASEMAP_ATTRIBUTION: Record<BasemapKey, string> = {
  minimal: 'Esri Light Gray Canvas',
  street: 'Esri World Street Map',
  satellite: 'Esri World Imagery',
};

const COMPASS_SUFFIX_RE = /\s+(Barat|Timur|Selatan|Utara|Pusat|Raya)$/i;
const ADMIN_PREFIX_RE = /^(Kota|Kab\.?|Kabupaten)\s+/i;
const PROVINCE_SKIP_RE = /^(Jawa\s+Timur|Jatim|Jawa\s+Tengah|Jawa\s+Barat|Indonesia|NTT|NTB|DKI|DIY)$/i;

function extractCityName(areaName: string): string {
  const parts = areaName
    .split(',')
    .map((segment) => segment.trim())
    .filter(Boolean);

  if (parts.length === 0) return 'Lainnya';

  let candidate = parts[parts.length - 1];
  if (parts.length > 1 && PROVINCE_SKIP_RE.test(candidate)) {
    candidate = parts[parts.length - 2];
  }

  const normalized = candidate
    .replace(ADMIN_PREFIX_RE, '')
    .replace(COMPASS_SUFFIX_RE, '')
    .trim();

  return normalized || candidate;
}

function clampProgress(value: number): number {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return 0;
  return Math.round(Math.max(0, Math.min(100, numeric)));
}

function localizeCategory(category: string, lang: 'id' | 'en'): string {
  if (lang !== 'en') return category;
  const key = category.trim().toLowerCase();
  if (key === 'konstruksi') return 'Construction';
  if (key === 'renovasi') return 'Renovation';
  if (key === 'interior') return 'Interior';
  if (key === 'desain') return 'Design';
  if (key === 'arsitektur') return 'Architecture';
  return category;
}

function formatUpdatedLabel(isoDate: string | undefined, lang: 'id' | 'en'): string | null {
  if (!isoDate) return null;
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return null;

  const formatted = new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : 'id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(parsed);

  return lang === 'en' ? `Updated ${formatted}` : `Diperbarui ${formatted}`;
}

function buildPinHtml(progress: number, isActive: boolean, isHovered: boolean): string {
  const pct = clampProgress(progress);
  const stateClasses = [
    'lpm-pin',
    isActive ? 'is-active' : '',
    isHovered ? 'is-hovered' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return `
    <div class="${stateClasses}">
      <div class="lpm-pin__badge">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M3 21h18"/>
          <path d="M5 21V7l8-4v18"/>
          <path d="M19 21V11l-6-4"/>
        </svg>
        <span class="lpm-pin__pct">${pct}%</span>
      </div>
      <div class="lpm-pin__tip"></div>
      <div class="lpm-pin__dot"></div>
    </div>
  `;
}

export default function LiveProjectsMap({
  initialCategory = 'all',
  lang = 'id',
}: LiveProjectsMapProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const mapStageRef = useRef<HTMLDivElement>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);

  const leafletRef = useRef<typeof import('leaflet') | null>(null);
  const mapInstanceRef = useRef<LeafletMap | null>(null);
  const baseLayerGroupRef = useRef<LeafletLayerGroup | null>(null);
  const markersByIdRef = useRef<Map<string, LeafletMarker>>(new Map());

  const [projects, setProjects] = useState<LiveProject[]>(FALLBACK_LIVE_PROJECTS);
  const [mapReady, setMapReady] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(initialCategory.toLowerCase());
  const [selectedCity, setSelectedCity] = useState('all');
  const [sortBy, setSortBy] = useState<SortKey>('progress_desc');

  const [basemap, setBasemap] = useState<BasemapKey>('minimal');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [mobileView, setMobileView] = useState<MobileViewMode>('map');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isNativeFullscreen, setIsNativeFullscreen] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const isEn = lang === 'en';

  const labels = useMemo(
    () => ({
      liveTitle: isEn ? 'LIVE FIELD PROJECTS' : 'PROYEK LAPANGAN AKTIF',
      activeSuffix: isEn ? 'Active' : 'Aktif',
      searchPlaceholder: isEn
        ? 'Search project, area, or phase...'
        : 'Cari nama proyek, kawasan, atau tahap...',
      clearSearch: isEn ? 'Clear search' : 'Hapus pencarian',
      regionLabel: isEn ? 'Region' : 'Wilayah',
      allRegions: isEn ? 'All Regions' : 'Semua Wilayah',
      sortLabel: isEn ? 'Sort by' : 'Urutkan',
      sortProgress: isEn ? 'Highest Progress' : 'Progres Tertinggi',
      sortUpdated: isEn ? 'Recently Updated' : 'Terbaru Diperbarui',
      sortTitle: isEn ? 'Project Name A-Z' : 'Nama Proyek A-Z',
      allCategories: isEn ? 'All' : 'Semua',
      tabMap: isEn ? 'Map' : 'Peta',
      tabList: isEn ? 'List' : 'Daftar',
      basemapMinimal: isEn ? 'Minimal' : 'Minimal',
      basemapStreet: isEn ? 'Street' : 'Jalan',
      basemapSatellite: isEn ? 'Satellite' : 'Satelit',
      recenterLabel: isEn ? 'Fit all active projects on map' : 'Tampilkan semua titik proyek',
      enterFullscreen: isEn ? 'Open fullscreen map' : 'Buka peta layar penuh',
      exitFullscreen: isEn ? 'Exit fullscreen map' : 'Keluar layar penuh',
      closeDetail: isEn ? 'Close project details' : 'Tutup detail proyek',
      workPhase: isEn ? 'Current Work Phase' : 'Tahap Pekerjaan Saat Ini',
      emptyTitle: isEn ? 'No matching active projects' : 'Tidak ada proyek aktif yang cocok',
      emptyDesc: isEn
        ? 'Adjust your search keyword, region, or category filter to view other active sites.'
        : 'Ubah kata kunci pencarian, pilihan wilayah, atau kategori untuk melihat titik proyek lainnya.',
      resetFilters: isEn ? 'Reset Filters' : 'Reset Filter',
      privacyNote: isEn
        ? 'Map pins mark approximate project zones to protect client privacy and residence comfort.'
        : 'Titik peta merepresentasikan perkiraan kawasan proyek demi menjaga privasi dan kenyamanan pemilik hunian.',
    }),
    [isEn]
  );

  // 1. Fetch active live projects from Supabase (with 2.5s timeout fallback)
  useEffect(() => {
    let isMounted = true;

    async function loadProjects() {
      if (supabase) {
        try {
          const fetchPromise = supabase
            .from('live_projects')
            .select('*')
            .eq('is_active', true)
            .order('progress', { ascending: false }) as unknown as Promise<LiveProjectsQueryResult>;

          const timeoutPromise = new Promise<LiveProjectsQueryResult>((resolve) =>
            setTimeout(() => resolve({ data: null, error: { message: 'timeout' } }), 2500)
          );

          const result = await Promise.race([fetchPromise, timeoutPromise]);

          if (!result.error && result.data && result.data.length > 0 && isMounted) {
            setProjects(result.data);
            return;
          }
        } catch {
          // Gracefully fall back to bundled dataset when network/Supabase is unreachable
        }
      }

      if (isMounted) {
        setProjects(FALLBACK_LIVE_PROJECTS);
      }
    }

    loadProjects();
    return () => {
      isMounted = false;
    };
  }, []);

  // 2. Derived dynamic city options
  const cityOptions = useMemo(() => {
    const counts = new Map<string, number>();
    projects.forEach((proj) => {
      const city = extractCityName(proj.area_name);
      counts.set(city, (counts.get(city) || 0) + 1);
    });
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }, [projects]);

  // 3. Derived dynamic category options (counts reflect active search + region filter)
  const categoryOptions = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const regionAndSearchMatched = projects.filter((proj) => {
      const cityOk = selectedCity === 'all' || extractCityName(proj.area_name) === selectedCity;
      if (!cityOk) return false;
      if (!query) return true;
      return (
        proj.title.toLowerCase().includes(query) ||
        proj.area_name.toLowerCase().includes(query) ||
        proj.stage.toLowerCase().includes(query)
      );
    });

    const canonicalLabels = new Map<string, string>();
    const counts = new Map<string, number>();

    projects.forEach((proj) => {
      const key = proj.category.trim().toLowerCase();
      if (!canonicalLabels.has(key)) {
        canonicalLabels.set(key, proj.category.trim());
      }
      if (!counts.has(key)) {
        counts.set(key, 0);
      }
    });

    regionAndSearchMatched.forEach((proj) => {
      const key = proj.category.trim().toLowerCase();
      counts.set(key, (counts.get(key) || 0) + 1);
    });

    const dynamicList = Array.from(canonicalLabels.entries())
      .map(([key, rawName]) => ({
        id: key,
        label: localizeCategory(rawName, lang),
        count: counts.get(key) || 0,
      }))
      .sort((a, b) => {
        const ai = CATEGORY_ORDER.indexOf(a.id);
        const bi = CATEGORY_ORDER.indexOf(b.id);
        if (ai !== -1 && bi !== -1) return ai - bi;
        if (ai !== -1) return -1;
        if (bi !== -1) return 1;
        return a.label.localeCompare(b.label);
      });

    return [
      { id: 'all', label: labels.allCategories, count: regionAndSearchMatched.length },
      ...dynamicList,
    ];
  }, [projects, searchQuery, selectedCity, lang, labels.allCategories]);

  // 4. Filtered and sorted project list
  const filteredProjects = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const matched = projects.filter((proj) => {
      const catOk =
        selectedCategory === 'all' || proj.category.trim().toLowerCase() === selectedCategory;
      if (!catOk) return false;

      const cityOk = selectedCity === 'all' || extractCityName(proj.area_name) === selectedCity;
      if (!cityOk) return false;

      if (!query) return true;
      return (
        proj.title.toLowerCase().includes(query) ||
        proj.area_name.toLowerCase().includes(query) ||
        proj.stage.toLowerCase().includes(query)
      );
    });

    const sorted = [...matched];
    if (sortBy === 'progress_desc') {
      sorted.sort((a, b) => clampProgress(b.progress) - clampProgress(a.progress));
    } else if (sortBy === 'updated_desc') {
      sorted.sort((a, b) => {
        const ta = a.updated_at ? new Date(a.updated_at).getTime() : 0;
        const tb = b.updated_at ? new Date(b.updated_at).getTime() : 0;
        return tb - ta || clampProgress(b.progress) - clampProgress(a.progress);
      });
    } else {
      sorted.sort((a, b) => a.title.localeCompare(b.title));
    }

    return sorted;
  }, [projects, searchQuery, selectedCategory, selectedCity, sortBy]);

  const selectedProject = useMemo(
    () => filteredProjects.find((proj) => proj.id === selectedId) || null,
    [filteredProjects, selectedId]
  );

  // Clear selection if filtered out
  useEffect(() => {
    if (selectedId && !filteredProjects.some((p) => p.id === selectedId)) {
      setSelectedId(null);
    }
  }, [filteredProjects, selectedId]);

  const prefersReducedMotion = useCallback(() => {
    return (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  }, []);

  const fitMapToProjects = useCallback(
    (list: LiveProject[]) => {
      const L = leafletRef.current;
      const map = mapInstanceRef.current;
      if (!L || !map || list.length === 0) return;

      const bounds = L.latLngBounds(list.map((p) => [p.lat, p.lng] as [number, number]));
      map.fitBounds(bounds, {
        padding: [56, 56],
        maxZoom: 12,
        animate: !prefersReducedMotion(),
      });
    },
    [prefersReducedMotion]
  );

  const focusProjectOnMap = useCallback(
    (project: LiveProject) => {
      const L = leafletRef.current;
      const map = mapInstanceRef.current;
      const stageEl = mapStageRef.current;
      if (!L || !map || !stageEl) return;
      if (stageEl.clientWidth === 0 || stageEl.clientHeight === 0) return;

      map.invalidateSize({ animate: false });
      const size = map.getSize();
      if (size.x === 0 || size.y === 0) return;

      const targetZoom = Math.max(map.getZoom(), 12);
      const isCompact = typeof window !== 'undefined' && window.innerWidth < 992;

      let targetLatLng = L.latLng(project.lat, project.lng);
      if (isCompact) {
        const projected = map.project(targetLatLng, targetZoom);
        targetLatLng = map.unproject(L.point(projected.x, projected.y + 128), targetZoom);
      }

      if (prefersReducedMotion()) {
        map.setView(targetLatLng, targetZoom, { animate: false });
      } else {
        map.flyTo(targetLatLng, targetZoom, { duration: 0.65 });
      }
    },
    [prefersReducedMotion]
  );

  const applyBasemap = useCallback((mode: BasemapKey) => {
    const L = leafletRef.current;
    const group = baseLayerGroupRef.current;
    if (!L || !group) return;

    group.clearLayers();

    if (mode === 'minimal') {
      L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}',
        {
          maxNativeZoom: 16,
          maxZoom: 18,
        }
      ).addTo(group);
      L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}',
        {
          maxNativeZoom: 16,
          maxZoom: 18,
        }
      ).addTo(group);
    } else if (mode === 'street') {
      L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
        {
          maxZoom: 18,
        }
      ).addTo(group);
    } else {
      L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        {
          maxZoom: 18,
        }
      ).addTo(group);
      L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
        {
          maxZoom: 18,
          opacity: 0.9,
        }
      ).addTo(group);
    }
  }, []);

  // 5. Initialize Leaflet map once
  useEffect(() => {
    if (typeof window === 'undefined' || !mapContainerRef.current) return;

    let isSubscribed = true;

    import('leaflet').then((L) => {
      if (!isSubscribed || !mapContainerRef.current) return;

      leafletRef.current = L;

      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }

      const map = L.map(mapContainerRef.current, {
        center: [-7.95, 112.63],
        zoom: 10,
        zoomControl: false,
        scrollWheelZoom: false,
        attributionControl: false,
      });

      L.control.zoom({ position: 'bottomright' }).addTo(map);

      const baseGroup = L.layerGroup().addTo(map);
      baseLayerGroupRef.current = baseGroup;
      mapInstanceRef.current = map;

      map.on('click', () => {
        setSelectedId(null);
      });

      setMapReady(true);
    });

    return () => {
      isSubscribed = false;
      markersByIdRef.current.clear();
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
      baseLayerGroupRef.current = null;
      setMapReady(false);
    };
  }, []);

  // 6. Swap basemap layer cleanly without recreating map
  useEffect(() => {
    if (!mapReady) return;
    applyBasemap(basemap);
  }, [mapReady, basemap, applyBasemap]);

  // 7. Rebuild markers ONLY when filteredProjects changes
  useEffect(() => {
    if (!mapReady) return;
    const L = leafletRef.current;
    const map = mapInstanceRef.current;
    if (!L || !map) return;

    markersByIdRef.current.forEach((marker) => marker.remove());
    markersByIdRef.current.clear();

    filteredProjects.forEach((proj) => {
      const customIcon = L.divIcon({
        html: buildPinHtml(proj.progress, false, false),
        className: 'lpm-marker-wrapper',
        iconSize: [72, 46],
        iconAnchor: [36, 44],
      });

      const marker = L.marker([proj.lat, proj.lng], {
        icon: customIcon,
        title: `${proj.title} (${clampProgress(proj.progress)}%)`,
        alt: proj.title,
      }).addTo(map);

      marker.on('click', (event) => {
        L.DomEvent.stopPropagation(event);
        setSelectedId(proj.id);
      });

      marker.on('mouseover', () => setHoveredId(proj.id));
      marker.on('mouseout', () =>
        setHoveredId((current) => (current === proj.id ? null : current))
      );

      markersByIdRef.current.set(proj.id, marker);
    });

    if (filteredProjects.length > 0) {
      fitMapToProjects(filteredProjects);
    }
  }, [mapReady, filteredProjects, fitMapToProjects]);

  // 8. Sync pin active/hovered visual states in place (zero flicker)
  useEffect(() => {
    markersByIdRef.current.forEach((marker, id) => {
      const isActive = id === selectedId;
      const isHovered = id === hoveredId;
      const pinEl = marker.getElement()?.querySelector('.lpm-pin');
      if (pinEl) {
        pinEl.classList.toggle('is-active', isActive);
        pinEl.classList.toggle('is-hovered', isHovered);
      }
      marker.setZIndexOffset(isActive ? 1000 : isHovered ? 500 : 0);
    });
  }, [selectedId, hoveredId, filteredProjects]);

  // 9. Smoothly pan/fly map whenever selectedProject becomes visible on the map
  useEffect(() => {
    if (!mapReady || !selectedProject) return;
    const isDesktop = typeof window !== 'undefined' && window.innerWidth >= 992;
    if (!isDesktop && mobileView !== 'map') return;

    const rafId = window.requestAnimationFrame(() => {
      focusProjectOnMap(selectedProject);
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [mapReady, selectedProject, mobileView, focusProjectOnMap]);

  // 10. Keep Leaflet canvas cleanly sized across ResizeObserver, mobile tab switch & fullscreen
  useEffect(() => {
    if (!mapReady || !mapStageRef.current) return;
    const map = mapInstanceRef.current;
    const stageEl = mapStageRef.current;
    if (!map || !stageEl) return;

    const safeInvalidate = () => {
      if (stageEl.clientWidth > 0 && stageEl.clientHeight > 0) {
        map.invalidateSize({ animate: false });
      }
    };

    const rafId = window.requestAnimationFrame(safeInvalidate);

    if (typeof ResizeObserver === 'undefined') {
      return () => window.cancelAnimationFrame(rafId);
    }

    const observer = new ResizeObserver(safeInvalidate);
    observer.observe(stageEl);

    return () => {
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [mapReady, mobileView, isFullscreen]);

  // 11. Sync native Fullscreen API + Escape key handling
  useEffect(() => {
    const handleFullscreenChange = () => {
      const active = document.fullscreenElement === wrapperRef.current;
      setIsNativeFullscreen(active);
      setIsFullscreen(active);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (selectedId) {
        setSelectedId(null);
      } else if (isFullscreen && !isNativeFullscreen) {
        setIsFullscreen(false);
      }
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [selectedId, isFullscreen, isNativeFullscreen]);

  const handleToggleFullscreen = async () => {
    const el = wrapperRef.current;
    if (!el) return;

    if (!isFullscreen) {
      if (typeof el.requestFullscreen === 'function') {
        try {
          await el.requestFullscreen();
          return;
        } catch {
          // Fallback to fixed-viewport CSS fullscreen when native API is restricted
        }
      }
      setIsFullscreen(true);
    } else {
      if (document.fullscreenElement === el && typeof document.exitFullscreen === 'function') {
        try {
          await document.exitFullscreen();
          return;
        } catch {
          // Ignore and clear fallback state
        }
      }
      setIsFullscreen(false);
    }
  };

  const handleRecenter = () => {
    setSelectedId(null);
    if (filteredProjects.length > 0) {
      fitMapToProjects(filteredProjects);
    }
  };

  const handleSelectProject = (project: LiveProject) => {
    setSelectedId(project.id);
    if (typeof window !== 'undefined' && window.innerWidth < 992) {
      setMobileView('map');
    }
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('all');
    setSelectedCity('all');
    setSortBy('progress_desc');
    setSelectedId(null);
  };

  const markImageFailed = (id: string) => {
    setFailedImages((prev) => (prev[id] ? prev : { ...prev, [id]: true }));
  };

  const selectedUpdatedLabel = selectedProject
    ? formatUpdatedLabel(selectedProject.updated_at, lang)
    : null;

  return (
    <div
      ref={wrapperRef}
      className={`lpm-shell ${isFullscreen ? 'is-fullscreen' : ''}`}
      data-lpm-root
      data-basemap={basemap}
      data-mobile-view={mobileView}
    >
      {/* Mobile View Mode Switcher (< 992px) */}
      <div className="lpm-mobile-bar">
        <div className="lpm-live-badge">
          <span className="lpm-live-dot" aria-hidden="true"></span>
          <span>{labels.liveTitle}</span>
        </div>

        <div className="lpm-mobile-tabs" role="tablist" aria-label={labels.liveTitle}>
          <button
            type="button"
            role="tab"
            aria-selected={mobileView === 'map'}
            className={`lpm-mobile-tab ${mobileView === 'map' ? 'is-active' : ''}`}
            data-lpm-mobile-tab="map"
            onClick={() => setMobileView('map')}
          >
            <MapIcon size={15} aria-hidden="true" />
            <span>{labels.tabMap}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mobileView === 'list'}
            className={`lpm-mobile-tab ${mobileView === 'list' ? 'is-active' : ''}`}
            data-lpm-mobile-tab="list"
            onClick={() => setMobileView('list')}
          >
            <List size={15} aria-hidden="true" />
            <span>
              {labels.tabList} ({filteredProjects.length})
            </span>
          </button>
        </div>
      </div>

      {/* Editorial Split-View Grid */}
      <div className="lpm-grid">
        {/* Left Catalog & Smart Filter Sidebar */}
        <aside
          className={`lpm-sidebar ${mobileView === 'map' ? 'is-mobile-hidden' : ''}`}
          aria-label={isEn ? 'Active projects catalog' : 'Daftar proyek berjalan'}
        >
          <div className="lpm-sidebar-head">
            <div className="lpm-status-row">
              <div className="lpm-live-badge">
                <span className="lpm-live-dot" aria-hidden="true"></span>
                <span>{labels.liveTitle}</span>
              </div>
              <span className="lpm-count-meta" data-lpm-count>
                {filteredProjects.length} {labels.activeSuffix}
              </span>
            </div>

            {/* Search Input */}
            <div className="lpm-search-wrap">
              <Search size={15} className="lpm-search-icon" aria-hidden="true" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={labels.searchPlaceholder}
                aria-label={labels.searchPlaceholder}
                className="lpm-search-input"
                data-lpm-search
              />
              {searchQuery && (
                <button
                  type="button"
                  className="lpm-search-clear"
                  onClick={() => setSearchQuery('')}
                  aria-label={labels.clearSearch}
                  data-lpm-search-clear
                >
                  <X size={14} aria-hidden="true" />
                </button>
              )}
            </div>

            {/* Region + Sort Selects */}
            <div className="lpm-select-row">
              <label className="lpm-select-group">
                <span className="lpm-select-label">{labels.regionLabel}</span>
                <select
                  className="lpm-select"
                  value={selectedCity}
                  onChange={(e) => setSelectedCity(e.target.value)}
                  data-lpm-city
                >
                  <option value="all">
                    {labels.allRegions} ({projects.length})
                  </option>
                  {cityOptions.map((city) => (
                    <option key={city.name} value={city.name}>
                      {city.name} ({city.count})
                    </option>
                  ))}
                </select>
              </label>

              <label className="lpm-select-group">
                <span className="lpm-select-label">{labels.sortLabel}</span>
                <select
                  className="lpm-select"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortKey)}
                  data-lpm-sort
                >
                  <option value="progress_desc">{labels.sortProgress}</option>
                  <option value="updated_desc">{labels.sortUpdated}</option>
                  <option value="title_asc">{labels.sortTitle}</option>
                </select>
              </label>
            </div>

            {/* Dynamic Category Filter Tabs */}
            <div
              className="lpm-cat-tabs"
              role="group"
              aria-label={isEn ? 'Project categories' : 'Kategori proyek'}
            >
              {categoryOptions.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  className={`lpm-cat-tab ${selectedCategory === cat.id ? 'is-active' : ''}`}
                  aria-pressed={selectedCategory === cat.id}
                  data-lpm-cat={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                >
                  <span>{cat.label}</span>
                  <span className="lpm-cat-tab__count">{cat.count}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Scrollable Synchronized Project List */}
          <div className="lpm-list" data-lpm-list>
            {filteredProjects.length === 0 ? (
              <div className="lpm-empty" data-lpm-empty>
                <Building2 size={28} aria-hidden="true" />
                <p className="lpm-empty__title">{labels.emptyTitle}</p>
                <p className="lpm-empty__desc">{labels.emptyDesc}</p>
                <button
                  type="button"
                  className="lpm-reset-btn"
                  onClick={handleResetFilters}
                  data-lpm-reset
                >
                  <RotateCcw size={14} aria-hidden="true" />
                  <span>{labels.resetFilters}</span>
                </button>
              </div>
            ) : (
              filteredProjects.map((proj) => {
                const pct = clampProgress(proj.progress);
                const isSelected = proj.id === selectedId;
                const hasThumb = Boolean(proj.image_url) && !failedImages[proj.id];

                return (
                  <button
                    key={proj.id}
                    type="button"
                    className={`lpm-card ${isSelected ? 'is-selected' : ''}`}
                    aria-pressed={isSelected}
                    data-lpm-card={proj.id}
                    onClick={() => handleSelectProject(proj)}
                    onMouseEnter={() => setHoveredId(proj.id)}
                    onMouseLeave={() =>
                      setHoveredId((current) => (current === proj.id ? null : current))
                    }
                  >
                    <div className="lpm-card__thumb">
                      {hasThumb && proj.image_url ? (
                        <img
                          src={getMediaUrl(proj.image_url)}
                          alt={proj.title}
                          decoding="async"
                          onError={() => markImageFailed(proj.id)}
                        />
                      ) : (
                        <Building2 size={22} aria-hidden="true" />
                      )}
                    </div>

                    <div className="lpm-card__body">
                      <div className="lpm-card__top">
                        <span className="lpm-card__cat">
                          {localizeCategory(proj.category, lang)}
                        </span>
                        <span className="lpm-card__pct">{pct}%</span>
                      </div>

                      <h4 className="lpm-card__title">{proj.title}</h4>

                      <div className="lpm-card__area">
                        <MapPin size={12} aria-hidden="true" />
                        <span>{proj.area_name}</span>
                      </div>

                      <p className="lpm-card__stage">{proj.stage}</p>

                      <div className="lpm-card__bar" aria-hidden="true">
                        <div className="lpm-card__bar-fill" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Right Interactive Map Stage */}
        <div
          ref={mapStageRef}
          className={`lpm-map-stage ${mobileView === 'list' ? 'is-mobile-hidden' : ''}`}
        >
          {/* Floating Map Controls: Basemap Switcher + Recenter + Fullscreen */}
          <div className="lpm-map-toolbar">
            <div
              className="lpm-basemap-group"
              role="group"
              aria-label={isEn ? 'Map display style' : 'Mode tampilan peta'}
            >
              <button
                type="button"
                className={`lpm-basemap-btn ${basemap === 'minimal' ? 'is-active' : ''}`}
                aria-pressed={basemap === 'minimal'}
                data-lpm-basemap="minimal"
                onClick={() => setBasemap('minimal')}
              >
                {labels.basemapMinimal}
              </button>
              <button
                type="button"
                className={`lpm-basemap-btn ${basemap === 'street' ? 'is-active' : ''}`}
                aria-pressed={basemap === 'street'}
                data-lpm-basemap="street"
                onClick={() => setBasemap('street')}
              >
                {labels.basemapStreet}
              </button>
              <button
                type="button"
                className={`lpm-basemap-btn ${basemap === 'satellite' ? 'is-active' : ''}`}
                aria-pressed={basemap === 'satellite'}
                data-lpm-basemap="satellite"
                onClick={() => setBasemap('satellite')}
              >
                {labels.basemapSatellite}
              </button>
            </div>

            <div className="lpm-tool-group">
              <button
                type="button"
                className="lpm-icon-btn"
                onClick={handleRecenter}
                aria-label={labels.recenterLabel}
                title={labels.recenterLabel}
                data-lpm-recenter
              >
                <LocateFixed size={17} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="lpm-icon-btn"
                onClick={handleToggleFullscreen}
                aria-label={isFullscreen ? labels.exitFullscreen : labels.enterFullscreen}
                title={isFullscreen ? labels.exitFullscreen : labels.enterFullscreen}
                aria-pressed={isFullscreen}
                data-lpm-fullscreen
              >
                {isFullscreen ? (
                  <Minimize2 size={17} aria-hidden="true" />
                ) : (
                  <Maximize2 size={17} aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {/* Leaflet Canvas */}
          <div
            ref={mapContainerRef}
            className="lpm-map-canvas"
            aria-label={isEn ? 'Interactive field project map' : 'Peta interaktif proyek lapangan'}
          />

          {/* Floating Architectural Detail Card (Desktop bottom-left / Mobile bottom sheet) */}
          {selectedProject && (
            <article
              className="lpm-detail-card"
              data-lpm-detail={selectedProject.id}
              aria-live="polite"
            >
              <div className="lpm-detail-handle" aria-hidden="true" />

              {selectedProject.image_url && !failedImages[selectedProject.id] ? (
                <div className="lpm-detail-media">
                  <img
                    src={getMediaUrl(selectedProject.image_url)}
                    alt={selectedProject.title}
                    decoding="async"
                    onError={() => markImageFailed(selectedProject.id)}
                  />
                  <span className="lpm-detail-cat">
                    {localizeCategory(selectedProject.category, lang)}
                  </span>
                  <button
                    type="button"
                    className="lpm-detail-close"
                    onClick={() => setSelectedId(null)}
                    aria-label={labels.closeDetail}
                    data-lpm-detail-close
                  >
                    <X size={16} aria-hidden="true" />
                  </button>
                </div>
              ) : (
                <div className="lpm-detail-media lpm-detail-media--empty">
                  <Building2 size={30} aria-hidden="true" />
                  <span className="lpm-detail-cat">
                    {localizeCategory(selectedProject.category, lang)}
                  </span>
                  <button
                    type="button"
                    className="lpm-detail-close"
                    onClick={() => setSelectedId(null)}
                    aria-label={labels.closeDetail}
                    data-lpm-detail-close
                  >
                    <X size={16} aria-hidden="true" />
                  </button>
                </div>
              )}

              <div className="lpm-detail-body">
                <h4 className="lpm-detail-title">{selectedProject.title}</h4>

                <div className="lpm-detail-area">
                  <MapPin size={14} aria-hidden="true" />
                  <span>{selectedProject.area_name}</span>
                </div>

                <div className="lpm-detail-progress">
                  <div className="lpm-detail-progress__head">
                    <span className="lpm-detail-progress__label">{labels.workPhase}</span>
                    <span className="lpm-detail-progress__num">
                      {clampProgress(selectedProject.progress)}%
                    </span>
                  </div>
                  <p className="lpm-detail-progress__stage">{selectedProject.stage}</p>
                  <div className="lpm-detail-progress__track" aria-hidden="true">
                    <div
                      className="lpm-detail-progress__fill"
                      style={{ width: `${clampProgress(selectedProject.progress)}%` }}
                    />
                  </div>
                </div>

                {selectedUpdatedLabel && (
                  <div className="lpm-detail-meta">
                    <span className="lpm-detail-updated">
                      <Clock size={13} aria-hidden="true" />
                      <span>{selectedUpdatedLabel}</span>
                    </span>
                  </div>
                )}
              </div>
            </article>
          )}
        </div>
      </div>

      {/* Persistent Privacy & Map Attribution Strip */}
      <div className="lpm-footer">
        <div className="lpm-privacy">
          <Lock size={13} aria-hidden="true" />
          <span>{labels.privacyNote}</span>
        </div>
        <span className="lpm-attribution">{BASEMAP_ATTRIBUTION[basemap]}</span>
      </div>
    </div>
  );
}
