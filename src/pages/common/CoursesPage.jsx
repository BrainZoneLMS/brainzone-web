import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Header from '../../components/common/Header';
import Footer from '../../components/common/Footer';
import AnimatedTitle from '../../components/common/AnimatedTitle';
import RecommendedCoursesSection from '../../components/common/RecommendedCoursesSection';
import '../../styles/home.css';
import courseService from '../../api/course-service';
import enrollmentService from '../../api/enrollment-service';
import { tokenStorage } from '../../api/axiosClientApi';
import { prefetchRoute } from '../../utils/routePrefetch';

const DIFF_LABELS = {
  ADV: 'Chuyên sâu',
  INT: 'Trung cấp',
  BEG: 'Nền tảng',
  ALL: 'Mọi cấp độ'
};

export const resolveCategoryImageUrl = (cat) => {
  if (!cat) return null;
  const raw =
    cat.icon_url ||
    cat.iconUrl ||
    cat.imageUrl ||
    cat.image_url ||
    cat.thumbnailUrl ||
    cat.thumbnail_url ||
    cat.coverUrl ||
    cat.cover_url ||
    cat.bannerUrl ||
    cat.banner_url ||
    cat.url ||
    cat.icon ||
    null;

  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  if (/^[a-z0-9_-]+$/i.test(trimmed) && !trimmed.includes('.') && !trimmed.includes('/')) {
    return { isIconName: true, iconName: trimmed, url: null };
  }

  let finalUrl = trimmed;
  if (finalUrl.includes('minio:9000')) {
    finalUrl = finalUrl.replace('http://minio:9000', 'http://localhost:9000');
  }

  if (
    finalUrl.startsWith('data:') ||
    finalUrl.startsWith('blob:') ||
    finalUrl.startsWith('http://') ||
    finalUrl.startsWith('https://')
  ) {
    return { isIconName: false, iconName: null, url: finalUrl };
  }

  if (finalUrl.startsWith('/')) {
    const apiGateway = (import.meta.env?.VITE_API_GATEWAY_URL || 'http://localhost:8080').replace(/\/+$/, '');
    return { isIconName: false, iconName: null, url: `${apiGateway}${finalUrl}` };
  }

  const minioEndpoint = (import.meta.env?.VITE_MINIO_ENDPOINT || 'http://localhost:9000').replace(/\/+$/, '');
  const minioBucket = import.meta.env?.VITE_MINIO_BUCKET || 'lms-docs';
  return { isIconName: false, iconName: null, url: `${minioEndpoint}/${minioBucket}/${finalUrl}` };
};

export const getCategoryFallbackImage = (cat) => {
  const name = String(cat?.name || '').toLowerCase();
  const code = String(cat?.code || cat?.slug || '').toLowerCase();

  if (name.includes('python') || code.includes('python')) {
    return 'https://images.unsplash.com/photo-1526379095098-d400fd0bf935?w=800&auto=format&fit=crop&q=80';
  }
  if (name.includes('thông tin') || name.includes('phần mềm') || code.includes('it') || code.includes('dev')) {
    return 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=800&auto=format&fit=crop&q=80';
  }
  if (name.includes('cloud') || name.includes('devops') || code.includes('cloud')) {
    return 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=800&auto=format&fit=crop&q=80';
  }
  if (name.includes('kafka') || name.includes('event')) {
    return 'https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/Certificate-Kafka.png';
  }
  if (name.includes('microservice')) {
    return 'https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/Microservice.png';
  }
  return 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=800&auto=format&fit=crop&q=80';
};

export default function CoursesPage() {
  const location = useLocation();
  const [enrolledCourseIds, setEnrolledCourseIds] = useState([]);

  useEffect(() => {
    if (!tokenStorage.getAccessToken()) return;
    let active = true;
    enrollmentService
      .getMyEnrollments({ size: 50 })
      .then((res) => {
        if (!active) return;
        const list = res?.content || res?.data?.content || (Array.isArray(res) ? res : []);
        const ids = list
          .map((item) => item?.courseId || item?.course?.id || item?.id)
          .filter(Boolean)
          .map(String);
        setEnrolledCourseIds(ids);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Categories State (GET /api/v1/categories)
  const [categoriesList, setCategoriesList] = useState([]);
  const [isCategoriesLoading, setIsCategoriesLoading] = useState(false);

  // Courses State (GET /api/v1/courses)
  const [serverCourses, setServerCourses] = useState([]);
  const [isCoursesLoading, setIsCoursesLoading] = useState(false);
  const [totalCoursesCount, setTotalCoursesCount] = useState(0);
  const [serverTotalPages, setServerTotalPages] = useState(1);
  const [suggestedKeywords, setSuggestedKeywords] = useState([]);

  // Filters State
  const [searchQuery, setSearchQuery] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [searchNonce, setSearchNonce] = useState(0);
  const [selectedCat, setSelectedCat] = useState('all');
  const [selectedDiff, setSelectedDiff] = useState('all');
  const [selectedDur, setSelectedDur] = useState('all');
  const [selectedInst, setSelectedInst] = useState('all');
  const [selectedPrice, setSelectedPrice] = useState('all');
  const [selectedSort, setSelectedSort] = useState('rating');
  const [isListView, setIsListView] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [isSimulatedError, setIsSimulatedError] = useState(false);
  const [favs, setFavs] = useState({});

  const debounceTimerRef = useRef(null);
  const SEARCH_DEBOUNCE_MS = 400;
  const PAGE_SIZE = 6;

  // Scroll to section if hash targets #danh-sach or #lien-he
  useEffect(() => {
    const h = location.hash || window.location.hash;
    if (h === '#danh-sach') {
      setTimeout(() => {
        document.getElementById('danh-sach')?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else if (h === '#lien-he') {
      setTimeout(() => {
        document.getElementById('lien-he')?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      window.scrollTo({ top: 0 });
    }
  }, [location.hash]);

  // 1. Gọi GET /api/v1/categories cho phần Khóa học chuyên sâu
  const fetchCategoriesList = useCallback(async () => {
    setIsCategoriesLoading(true);
    try {
      const res = await courseService.getCategories();
      const data = res?.data !== undefined ? res.data : res;
      const list = Array.isArray(data) ? data : (data?.content || []);
      setCategoriesList(list);
      return list;
    } catch (err) {
      console.warn('[CoursesPage] Error calling GET /api/v1/categories:', err.message);
      setCategoriesList([]);
      return [];
    } finally {
      setIsCategoriesLoading(false);
    }
  }, []);

  // 2. Load danh mục & từ khóa gợi ý tìm kiếm một lần khi mount trang Khóa học
  useEffect(() => {
    fetchCategoriesList();

    let cancelled = false;
    courseService
      .getSuggestedKeywords(5)
      .then((res) => {
        if (cancelled) return;
        const data = res?.data !== undefined ? res.data : res;
        const list = Array.isArray(data) ? data.filter((k) => typeof k === 'string' && k.trim()) : [];
        setSuggestedKeywords(list);
      })
      .catch((err) => {
        if (cancelled) return;
        console.warn('[CoursesPage] Error calling GET /api/v1/courses/suggested-keywords:', err.message);
        setSuggestedKeywords([]);
      });

    return () => {
      cancelled = true;
    };
  }, [fetchCategoriesList]);

  // Dọn timer debounce khi unmount
  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  // 3. Nguồn gọi GET /api/v1/courses duy nhất (kèm AbortController tránh race condition)
  useEffect(() => {
    const controller = new AbortController();

    const fetchApiCourses = async () => {
      setIsCoursesLoading(true);
      try {
        const queryParams = {
          page: Math.max(0, currentPage - 1),
          size: PAGE_SIZE,
        };

        if (appliedSearch && appliedSearch.trim()) {
          queryParams.q = appliedSearch.trim();
        }

        if (selectedCat && selectedCat !== 'all') {
          queryParams.categoryId = selectedCat;
        }

        if (selectedDiff && selectedDiff !== 'all') {
          const diffMap = { advanced: 'ADVANCED', intermediate: 'INTERMEDIATE', beginner: 'BEGINNER' };
          queryParams.level = diffMap[selectedDiff] || selectedDiff.toUpperCase();
        }

        if (selectedPrice === 'free') {
          queryParams.isFree = true;
        } else if (selectedPrice === 'paid') {
          queryParams.isFree = false;
        }

        if (selectedSort) {
          queryParams.sort = selectedSort;
        }

        const res = await courseService.getCourses(queryParams, { signal: controller.signal });
        if (controller.signal.aborted) return;

        const data = res?.data !== undefined ? res.data : res;
        const list = data?.content || (Array.isArray(data) ? data : (Array.isArray(res) ? res : []));
        const total = data?.totalElements !== undefined ? data.totalElements : list.length;
        const totalP = data?.totalPages !== undefined ? data.totalPages : Math.ceil(total / PAGE_SIZE) || 1;

        setServerCourses(list);
        setTotalCoursesCount(total);
        setServerTotalPages(totalP);
      } catch (err) {
        if (controller.signal.aborted || err?.name === 'CanceledError' || err?.code === 'ERR_CANCELED') {
          return;
        }
        console.warn('[CoursesPage] Error calling GET /api/v1/courses:', err.message);
        setServerCourses([]);
        setTotalCoursesCount(0);
        setServerTotalPages(1);
      } finally {
        if (!controller.signal.aborted) {
          setIsCoursesLoading(false);
        }
      }
    };

    fetchApiCourses();
    return () => controller.abort();
  }, [appliedSearch, selectedCat, selectedDiff, selectedPrice, selectedSort, currentPage, PAGE_SIZE, searchNonce]);

  const toggleFav = (id) => {
    setFavs(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const clearPendingSearchDebounce = () => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
  };

  const handleSearchChange = (e) => {
    const val = e.target.value;
    setSearchQuery(val);
    clearPendingSearchDebounce();
    debounceTimerRef.current = setTimeout(() => {
      setAppliedSearch(val);
      setCurrentPage(1);
    }, SEARCH_DEBOUNCE_MS);
  };

  const handleSearchSubmit = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    clearPendingSearchDebounce();
    if (appliedSearch === searchQuery && currentPage === 1) {
      setSearchNonce((n) => n + 1);
    } else {
      setAppliedSearch(searchQuery);
      setCurrentPage(1);
    }
  };

  const handleCategoryFilterChange = (val) => {
    setSelectedCat(val);
    setCurrentPage(1);
  };

  const handleDiffFilterChange = (val) => {
    setSelectedDiff(val);
    setCurrentPage(1);
  };

  const handlePriceFilterChange = (val) => {
    setSelectedPrice(val);
    setCurrentPage(1);
  };

  const handleSortFilterChange = (val) => {
    setSelectedSort(val);
  };

  const handleSelectCategoryCard = (catItem) => {
    const catId = typeof catItem === 'object' ? (catItem.categoryId || catItem.id || catItem.code) : catItem;
    const catStr = String(catId);
    setSelectedCat(catStr);
    setCurrentPage(1);
    const el = document.getElementById('danh-sach-khoa-hoc');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const handleQuickSearch = (keyword) => {
    clearPendingSearchDebounce();
    setSearchQuery(keyword);
    setAppliedSearch(keyword);
    setCurrentPage(1);
    const el = document.getElementById('danh-sach-khoa-hoc');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const handleResetFilters = () => {
    clearPendingSearchDebounce();
    setSearchQuery('');
    setAppliedSearch('');
    setSelectedCat('all');
    setSelectedDiff('all');
    setSelectedDur('all');
    setSelectedInst('all');
    setSelectedPrice('all');
    setSelectedSort('rating');
    setCurrentPage(1);
    setIsSimulatedError(false);
  };

  // Xây dựng cây danh mục đa cấp + danh sách phẳng có độ sâu (hỗ trợ cả tree children lẫn flat parentId)
  const { categoryTree, flatCategoryOptions, categoryMap } = useMemo(() => {
    const source = Array.isArray(categoriesList) ? categoriesList : [];
    const byId = new Map();

    const normalizeNode = (cat, idx, fallbackParentId = null) => {
      const id = String(cat.categoryId || cat.id || cat.category_id || `cat-${idx + 1}`);
      const parentRaw = cat.parentId ?? cat.parent_id ?? fallbackParentId;
      const parentId = parentRaw ? String(parentRaw) : null;
      const code = String(cat.code || cat.slug || id);
      const name = cat.name || cat.title || 'Chuyên đề';
      const desc = cat.description || cat.desc || '';
      const count = cat.courseCount || cat.coursesCount || 0;
      const rawChildren = Array.isArray(cat.children) ? cat.children : [];
      const resolvedIcon = resolveCategoryImageUrl(cat);
      const iconSymbol = resolvedIcon?.isIconName ? resolvedIcon.iconName : (cat.icon || 'category');

      const node = {
        id,
        categoryId: id,
        parentId,
        code,
        name,
        desc,
        courseCount: count,
        iconSymbol,
        children: rawChildren.map((child, cIdx) => normalizeNode(child, cIdx, id)),
        raw: cat,
      };
      byId.set(id, node);
      return node;
    };

    const hasNestedChildren = source.some((cat) => Array.isArray(cat?.children) && cat.children.length > 0);
    let roots = [];
    if (hasNestedChildren) {
      roots = source.map((cat, idx) => normalizeNode(cat, idx, null));
    } else {
      const flatNodes = source.map((cat, idx) => normalizeNode(cat, idx, null));
      flatNodes.forEach((node) => {
        if (node.parentId && byId.has(node.parentId) && node.parentId !== node.id) {
          byId.get(node.parentId).children.push(node);
        } else {
          roots.push(node);
        }
      });
    }

    const flatOptions = [];
    const flatten = (nodes, depth = 0) => {
      nodes.forEach((node) => {
        flatOptions.push({ ...node, depth });
        if (node.children.length > 0) {
          flatten(node.children, depth + 1);
        }
      });
    };
    flatten(roots, 0);

    return { categoryTree: roots, flatCategoryOptions: flatOptions, categoryMap: byId };
  }, [categoriesList]);

  const activeCategory = useMemo(() => {
    if (!selectedCat || selectedCat === 'all') return null;
    const target = String(selectedCat).toLowerCase();
    const found = flatCategoryOptions.find(
      (c) =>
        String(c.id).toLowerCase() === target ||
        String(c.categoryId).toLowerCase() === target ||
        String(c.code).toLowerCase() === target ||
        String(c.name).toLowerCase() === target
    );
    if (found) return found;
    return {
      id: selectedCat,
      categoryId: selectedCat,
      parentId: null,
      name: 'Chuyên đề đang chọn',
      children: [],
    };
  }, [flatCategoryOptions, selectedCat]);

  // Đường dẫn phân cấp từ gốc -> danh mục đang chọn (hỗ trợ lọc nhiều cấp & breadcrumb)
  const categoryPath = useMemo(() => {
    if (!activeCategory) return [];
    const path = [];
    const visited = new Set();
    let curr = categoryMap.get(activeCategory.id) || activeCategory;
    while (curr && !visited.has(curr.id)) {
      visited.add(curr.id);
      path.unshift(curr);
      curr = curr.parentId ? categoryMap.get(curr.parentId) : null;
    }
    return path;
  }, [activeCategory, categoryMap]);

  const hasActiveFilters = Boolean(
    activeCategory ||
    appliedSearch.trim() ||
    selectedDiff !== 'all' ||
    selectedDur !== 'all' ||
    selectedInst !== 'all' ||
    selectedPrice !== 'all'
  );

  const availableInstructors = useMemo(() => {
    const seen = new Map();
    (serverCourses || []).forEach((c) => {
      const rawInst = c?.instructor;
      const name = String(
        typeof rawInst === 'object' && rawInst !== null
          ? (rawInst.fullName || rawInst.name || '')
          : (c?.instructorName || rawInst || '')
      ).trim();
      if (!name || name === 'Giảng viên') return;
      const key = name.toLowerCase();
      if (!seen.has(key)) {
        seen.set(key, {
          key,
          name,
          avatar: (typeof rawInst === 'object' && rawInst !== null ? (rawInst.avatarUrl || rawInst.avatar) : null) || c?.instructorAvatar || null,
          courseCount: 1
        });
      } else {
        seen.get(key).courseCount += 1;
      }
    });
    return Array.from(seen.values());
  }, [serverCourses]);

  const activeCategoryKeys = useMemo(() => {
    const keys = new Set();
    if (!selectedCat || selectedCat === 'all') return keys;
    keys.add(String(selectedCat).toLowerCase().trim());

    const walk = (node) => {
      if (!node || typeof node !== 'object') return;
      [node.id, node.categoryId, node.category_id, node.code, node.slug, node.name, node.title]
        .filter(Boolean)
        .forEach((v) => keys.add(String(v).toLowerCase().trim()));
      const children = node.children || node.raw?.children;
      if (Array.isArray(children)) {
        children.forEach(walk);
      }
    };

    if (activeCategory) {
      walk(activeCategory);
      if (activeCategory.raw) walk(activeCategory.raw);
    }
    return keys;
  }, [activeCategory, selectedCat]);

  const displayCourses = useMemo(() => {
    const normalized = serverCourses.map((c) => {
      const realId = c.courseId || c.id || '';
      const catStr =
        typeof c.category === 'object'
          ? c.category?.name || c.category?.code || 'Chuyên đề'
          : c.categoryName || c.category || 'Chuyên đề';
      const instStr =
        typeof c.instructor === 'object'
          ? c.instructor?.fullName || c.instructor?.name || 'Giảng viên'
          : c.instructorName || c.instructor || 'Giảng viên';

      const rawLevel = (c.level || c.difficulty || 'ADVANCED').toUpperCase();
      const levelCode = rawLevel.includes('BEG') ? 'BEG' : rawLevel.includes('INT') ? 'INT' : 'ADV';

      const durationHours = c.durationHours
        || (c.totalDuration ? Math.round(c.totalDuration / 3600) : (c.h || 24));

      const priceNum = c.price !== undefined ? Number(c.price) : 0;
      const rawRating = c.ratingAvg ?? c.rating ?? c.averageRating;
      const ratingNum = rawRating !== undefined && rawRating !== null ? Number(rawRating) : 0;
      const reviewsCount = Number(c.ratingCount ?? c.reviewCount ?? c.reviewsCount ?? 0);

      const courseCatId = String(
        c.categoryId ||
        c.category_id ||
        (typeof c.category === 'object' ? (c.category?.id || c.category?.categoryId || c.category?.category_id) : '') ||
        ''
      );
      const courseCatCode = String(
        c.categoryCode ||
        c.category_code ||
        (typeof c.category === 'object' ? (c.category?.code || c.category?.slug) : '') ||
        ''
      );

      return {
        id: realId,
        title: c.title || 'Khóa học chuyên sâu',
        desc: c.headline || c.description || c.desc || '',
        c: String(catStr).toLowerCase(),
        cl: String(catStr).toUpperCase(),
        categoryId: courseCatId,
        categoryCode: courseCatCode,
        d: levelCode,
        h: durationHours,
        i: String(instStr).toLowerCase().replace(/\s+/g, ''),
        instructor: instStr,
        instructorAvatar: c.instructor?.avatarUrl || c.instructorAvatar || null,
        r: ratingNum,
        rv: reviewsCount,
        en: c.enrollmentCount || c.studentsCount || c.enrolledCount || 0,
        p: priceNum,
        img: c.thumbnailUrl || c.coverUrl || c.thumbnail_url || c.cover_url || '',
        raw: c
      };
    });

    return normalized.filter((c) => {
      if (appliedSearch && appliedSearch.trim()) {
        const q = appliedSearch.toLowerCase().trim();
        const inTitle = c.title.toLowerCase().includes(q);
        const inDesc = c.desc.toLowerCase().includes(q);
        const inInst = c.instructor.toLowerCase().includes(q);
        const inCat = c.c.toLowerCase().includes(q) || c.cl.toLowerCase().includes(q);
        if (!inTitle && !inDesc && !inInst && !inCat) return false;
      }
      if (selectedCat && selectedCat !== 'all') {
        const target = String(selectedCat).toLowerCase().trim();
        const catCandidates = [
          c.categoryId,
          c.categoryCode,
          c.c,
          c.raw?.category?.id,
          c.raw?.category?.categoryId,
          c.raw?.category?.slug,
          c.raw?.category?.code,
          c.raw?.category?.name
        ]
          .filter(Boolean)
          .map((v) => String(v).toLowerCase().trim());

        const matchHierarchy = catCandidates.some((val) => activeCategoryKeys.has(val));
        const matchName = c.c && (c.c.includes(target) || target.includes(c.c));

        if (c.categoryId && !matchHierarchy && !matchName) {
          return false;
        }
      }
      if (selectedDiff && selectedDiff !== 'all') {
        const diffMap = { advanced: 'ADV', intermediate: 'INT', beginner: 'BEG' };
        const targetD = diffMap[selectedDiff] || selectedDiff.toUpperCase();
        if (c.d !== targetD) return false;
      }
      if (selectedPrice === 'free' && c.p > 0) return false;
      if (selectedPrice === 'paid' && c.p === 0) return false;
      if (selectedInst && selectedInst !== 'all') {
        const instTarget = selectedInst.toLowerCase().replace(/\s+/g, '');
        if (!c.i.includes(instTarget) && !c.instructor.toLowerCase().includes(selectedInst.toLowerCase())) {
          return false;
        }
      }
      return true;
    });
  }, [serverCourses, appliedSearch, selectedCat, activeCategoryKeys, selectedDiff, selectedPrice, selectedInst]);

  const totalPages = Math.max(1, serverTotalPages || Math.ceil(displayCourses.length / PAGE_SIZE) || 1);
  const paginatedCourses = useMemo(() => {
    if (displayCourses.length <= PAGE_SIZE) {
      return displayCourses;
    }
    const start = (currentPage - 1) * PAGE_SIZE;
    return displayCourses.slice(start, start + PAGE_SIZE);
  }, [displayCourses, currentPage, PAGE_SIZE]);

  return (
    <div className="homepage-wrapper min-h-screen flex flex-col bg-white">
      <Header activeNav={location.hash === '#lien-he' ? 'contact' : 'courses'} />

      <main className="flex-1">
        <div id="view-courses" className="view on">
          {/* Program Banner */}
          <section className="pt-4 pb-10 sm:pt-6 sm:pb-12 lg:pt-6 lg:pb-14 overflow-hidden">
            <div className="wrap grid lg:grid-cols-2 gap-8 lg:gap-10 items-center">
              <div className="space-y-6 lg:pl-8">
                <div className="font-black text-brand-500 text-5xl sm:text-6xl lg:text-7xl tracking-tight leading-none">
                  BrainZone<span className="text-navy-900">.</span>
                </div>
                <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-[#0E1424] tracking-tight">
                  Kho khóa học đa lĩnh vực
                </h2>
                <p className="text-base sm:text-lg lg:text-xl text-[#5A5A66] leading-relaxed max-w-xl font-medium">
                  Khám phá hàng loạt khóa học từ Lập trình, Dữ liệu &amp; AI đến Cloud và Thiết kế — đầy đủ bài giảng video HD, tài liệu PDF, bài Quiz và chứng chỉ xác thực.
                </p>
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => document.getElementById('danh-sach')?.scrollIntoView({ behavior: 'smooth' })}
                    className="tactile-btn btn-primary text-base sm:text-lg px-8 py-3.5 rounded-xl font-bold shadow-md inline-flex items-center gap-2 cursor-pointer"
                  >
                    Tìm khóa học ngay <span className="material-symbols-outlined text-xl">arrow_forward</span>
                  </button>
                </div>
              </div>

              <div className="relative mx-auto w-full max-w-[460px] lg:max-w-[500px] aspect-square">
                <div className="absolute inset-0 bg-brand-500 overflow-hidden shadow-2xl" style={{ borderRadius: '50% 50% 50% 4%' }}>
                  <button
                    type="button"
                    onClick={() => document.getElementById('danh-sach-khoa-hoc')?.scrollIntoView({ behavior: 'smooth' })}
                    className="text-center text-white font-black text-[36px] sm:text-[46px] pt-[5%] sm:pt-[15%] tracking-wider drop-shadow-sm block hover:opacity-95 transition-opacity w-full cursor-pointer"
                  >
                    KHÁM PHÁ
                  </button>
                  <div
                    onClick={() => document.getElementById('danh-sach-khoa-hoc')?.scrollIntoView({ behavior: 'smooth' })}
                    className="group/vid ph absolute left-[10%] right-[8%] bottom-[10%] top-[10%] sm:top-[10%] rounded-2xl shadow-2xl overflow-hidden block cursor-pointer"
                  >
                    <img
                      src="https://raw.githubusercontent.com/Phi0604/VIDEO-IMAGE/main/IMAGE/SOA.png"
                      alt="Khám phá kho khóa học BrainZone LMS"
                      className="w-full h-full object-cover transition-transform duration-300 group-hover/vid:scale-105"
                    />
                    <div className="absolute inset-0 bg-navy-900/25 group-hover/vid:bg-navy-900/15 transition-colors" />
                    <div className="absolute bottom-2.5 sm:bottom-3 left-2.5 sm:left-3 right-2.5 sm:right-3 flex items-center justify-between px-3 py-1.5 rounded-lg bg-navy-900/80 backdrop-blur text-white text-[11px] sm:text-xs font-semibold shadow-md">
                      <span className="flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-xs sm:text-sm text-brand-400">menu_book</span>
                        <span>Đa chuyên đề • Học thử miễn phí</span>
                      </span>
                      <span className="flex items-center gap-1 text-[10px] sm:text-[11px] text-brand-200 font-bold uppercase tracking-wider">
                        <span>Xem danh mục</span>
                        <span className="material-symbols-outlined text-xs sm:text-sm">arrow_forward</span>
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* INSTRUCTORS SHOWCASE */}
          <section className="py-14 sm:py-16 bg-white border-t border-[#ECECF1]">
            <div className="wrap">
              <div className="relative text-center mb-10">
                <AnimatedTitle
                  lines={['Đội ngũ giảng viên', 'giàu kinh nghiệm thực tiễn']}
                  sparkles="both"
                />
                <p className="text-sm sm:text-base text-[#6E6E7A] mt-2 max-w-xl mx-auto">
                  Các giảng viên đến từ nhiều lĩnh vực công nghệ, dữ liệu và thiết kế — trực tiếp biên soạn giáo trình và đồng hành giải đáp Q&amp;A cùng học viên.
                </p>
              </div>

              {availableInstructors.length === 0 ? (
                <div className="bg-[#F8FAFC] rounded-2xl border border-dashed border-[#CBD5E1] p-10 text-center space-y-2">
                  <span className="material-symbols-outlined text-4xl text-[#98A2B3]">school</span>
                  <p className="text-sm sm:text-base font-bold text-[#0E1424]">
                    Chưa có giảng viên công bố khóa học
                  </p>
                  <p className="text-xs sm:text-sm text-[#6E6E7A]">
                    Danh sách giảng viên sẽ tự động cập nhật khi hệ thống có khóa học được xuất bản.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                  {availableInstructors.slice(0, 4).map((t) => (
                    <div
                      key={t.key}
                      onClick={() => {
                        setSelectedInst(t.key);
                        document.getElementById('danh-sach')?.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className="card group bg-white border border-[#ECECF1] rounded-2xl overflow-hidden shadow-xs hover:shadow-lg hover:border-brand-300 transition-all cursor-pointer p-5 space-y-3"
                      title={`Xem các khóa học của ${t.name}`}
                    >
                      <div className="w-16 h-16 rounded-2xl bg-[#FDECEB] text-[#E5382E] flex items-center justify-center font-extrabold text-xl overflow-hidden mx-auto">
                        {t.avatar ? (
                          <img src={t.avatar} alt={t.name} className="w-full h-full object-cover" />
                        ) : (
                          <span>{t.name.slice(0, 2).toUpperCase()}</span>
                        )}
                      </div>
                      <div className="text-center space-y-1">
                        <div className="text-sm sm:text-base font-bold text-[#0E1424] group-hover:text-brand-500 transition-colors">
                          {t.name}
                        </div>
                        <div className="text-xs font-semibold text-[#E5382E]">
                          Giảng viên BrainZone
                        </div>
                        <div className="text-xs text-[#6E6E7A]">
                          {t.courseCount} khóa học đang giảng dạy
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* Khối Gợi ý Khóa học Cá nhân hóa (Hybrid Recommender) */}
          <RecommendedCoursesSection
            placement="COURSES"
            enrolledCourseIds={enrolledCourseIds}
            maxItems={4}
          />

          {/* 1. Search Hero & Filter Controls */}
          <section id="danh-sach" className="pt-14 pb-12 bg-[#F6F8FB] border-t border-b border-[#ECECF1]">
            <div className="wrap text-center space-y-7">
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-navy-900 tracking-tight leading-tight">
                Chọn đúng khóa học, bứt phá sự nghiệp nhanh hơn
              </h2>
              <p className="text-base sm:text-lg text-[#6E6E7A] max-w-2xl mx-auto">
                Không còn loay hoay giữa hàng trăm tài liệu rời rạc — tìm ngay lộ trình bài bản theo đúng kỹ năng, trình độ và mục tiêu bạn cần.
              </p>

              <form
                onSubmit={handleSearchSubmit}
                className="max-w-3xl mx-auto flex items-center bg-white border-2 border-[#ECECF1] hover:border-brand-200 focus-within:border-brand-500 focus-within:ring-4 focus-within:ring-brand-50 rounded-2xl shadow-md p-2 sm:p-2.5 pl-4 sm:pl-6 transition-all"
              >
                <span className="material-symbols-outlined text-[#A6A6B0] text-2xl sm:text-3xl">search</span>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={handleSearchChange}
                  placeholder="Tìm kiếm khóa học, giảng viên hoặc chủ đề bạn quan tâm (Python, React, SQL, AI...)"
                  className="flex-1 border-0 focus:ring-0 text-base sm:text-lg text-[#17171C] placeholder-[#A6A6B0] px-3 py-2 bg-transparent focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      clearPendingSearchDebounce();
                      setSearchQuery('');
                      setAppliedSearch('');
                      setCurrentPage(1);
                    }}
                    className="text-[#A6A6B0] hover:text-[#0E1424] mr-2 p-1 cursor-pointer"
                    title="Xóa tìm kiếm"
                  >
                    <span className="material-symbols-outlined text-lg">close</span>
                  </button>
                )}
                <button
                  type="submit"
                  className="tactile-btn px-7 sm:px-9 py-3.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-base sm:text-lg font-bold shadow-md shrink-0 flex items-center gap-2 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-xl sm:text-2xl">search</span>
                  <span>Tìm kiếm</span>
                </button>
              </form>

              {suggestedKeywords.length > 0 && (
                <div className="text-sm sm:text-base text-[#6E6E7A] flex flex-wrap items-center justify-center gap-2.5 pt-1">
                  <span className="font-semibold text-[#3F3F49]">Gợi ý tìm kiếm:</span>
                  {suggestedKeywords.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => handleQuickSearch(tag)}
                      className="px-4 sm:px-5 py-2 rounded-full bg-white border border-[#ECECF1] hover:border-brand-500 hover:text-brand-500 text-sm sm:text-base font-semibold shadow-xs transition-colors cursor-pointer"
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              )}

              <div className="w-full pt-4">
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5 sm:gap-4 w-full text-left text-sm sm:text-base font-bold text-[#17171C]">
                  <label className="block w-full">
                    Cấp độ
                    <div className="relative mt-2 group">
                      <select
                        value={selectedDiff}
                        onChange={(e) => handleDiffFilterChange(e.target.value)}
                        className="fsel block w-full bg-white border border-[#ECECF1] rounded-xl px-3 py-2.5 text-xs sm:text-sm font-semibold appearance-none"
                      >
                        <option value="all">Tất cả cấp độ</option>
                        <option value="advanced">Chuyên sâu (Senior)</option>
                        <option value="intermediate">Trung cấp (Mid)</option>
                        <option value="beginner">Nền tảng (Junior)</option>
                      </select>
                      <span className="material-symbols-outlined pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-2xl text-[#6E6E7A] group-focus-within:text-brand-500 transition-colors">
                        expand_more
                      </span>
                    </div>
                  </label>

                  <label className="block w-full">
                    Thời lượng
                    <div className="relative mt-2 group">
                      <select
                        value={selectedDur}
                        onChange={(e) => {
                          setSelectedDur(e.target.value);
                          setCurrentPage(1);
                        }}
                        className="fsel block w-full bg-white border border-[#ECECF1] rounded-xl px-3 py-2.5 text-xs sm:text-sm font-semibold appearance-none"
                      >
                        <option value="all">Tất cả thời lượng</option>
                        <option value="short">Ngắn (&lt; 15h)</option>
                        <option value="medium">Trung bình (15-35h)</option>
                        <option value="long">Dài (&gt; 35h)</option>
                      </select>
                      <span className="material-symbols-outlined pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-2xl text-[#6E6E7A] group-focus-within:text-brand-500 transition-colors">
                        expand_more
                      </span>
                    </div>
                  </label>

                  <label className="block w-full">
                    Giảng viên
                    <div className="relative mt-2 group">
                      <select
                        value={selectedInst}
                        onChange={(e) => {
                          setSelectedInst(e.target.value);
                          setCurrentPage(1);
                        }}
                        className="fsel block w-full bg-white border border-[#ECECF1] rounded-xl px-3 py-2.5 text-xs sm:text-sm font-semibold appearance-none"
                      >
                        <option value="all">Tất cả giảng viên</option>
                        {availableInstructors.map((inst) => (
                          <option key={inst.key} value={inst.key}>
                            {inst.name}
                          </option>
                        ))}
                      </select>
                      <span className="material-symbols-outlined pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-2xl text-[#6E6E7A] group-focus-within:text-brand-500 transition-colors">
                        expand_more
                      </span>
                    </div>
                  </label>

                  <label className="block w-full">
                    Học phí
                    <div className="relative mt-2 group">
                      <select
                        value={selectedPrice}
                        onChange={(e) => handlePriceFilterChange(e.target.value)}
                        className="fsel block w-full bg-white border border-[#ECECF1] rounded-xl px-3 py-2.5 text-xs sm:text-sm font-semibold appearance-none"
                      >
                        <option value="all">Tất cả học phí</option>
                        <option value="paid">Có phí</option>
                        <option value="free">Miễn phí</option>
                      </select>
                      <span className="material-symbols-outlined pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-2xl text-[#6E6E7A] group-focus-within:text-brand-500 transition-colors">
                        expand_more
                      </span>
                    </div>
                  </label>

                  <label className="block w-full">
                    Sắp xếp
                    <div className="relative mt-2 group">
                      <select
                        value={selectedSort}
                        onChange={(e) => handleSortFilterChange(e.target.value)}
                        className="fsel block w-full bg-white border border-[#ECECF1] rounded-xl px-3 py-2.5 text-xs sm:text-sm font-semibold appearance-none"
                      >
                        <option value="rating">Đánh giá cao nhất</option>
                        <option value="newest">Mới nhất</option>
                        <option value="popular">Học viên đông nhất</option>
                        <option value="price_asc">Học phí tăng dần</option>
                        <option value="price_desc">Học phí giảm dần</option>
                      </select>
                      <span className="material-symbols-outlined pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-2xl text-[#6E6E7A] group-focus-within:text-brand-500 transition-colors">
                        expand_more
                      </span>
                    </div>
                  </label>
                </div>
              </div>
            </div>
          </section>

          {/* Danh sách khóa học & Bộ lọc danh mục đa cấp */}
          <section id="danh-sach-khoa-hoc" className="wrap py-10 space-y-6 bg-white">
            {/* Thanh lọc danh mục nhiều cấp (Cascading chips) */}
            {!isCategoriesLoading && categoryTree.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => handleCategoryFilterChange('all')}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition-all cursor-pointer border ${
                      !activeCategory
                        ? 'bg-brand-500 text-white border-brand-500 shadow-sm'
                        : 'bg-white text-[#3F3F49] border-[#ECECF1] hover:border-brand-500 hover:text-brand-500'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[17px]">apps</span>
                    <span>Tất cả khóa học</span>
                  </button>
                  {categoryTree.map((rootCat) => {
                    const isRootActive = categoryPath[0]?.id === rootCat.id;
                    return (
                      <button
                        key={rootCat.id}
                        type="button"
                        onClick={() => handleCategoryFilterChange(rootCat.id)}
                        className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-all cursor-pointer border ${
                          isRootActive
                            ? 'bg-brand-500 text-white border-brand-500 shadow-sm'
                            : 'bg-white text-[#3F3F49] border-[#ECECF1] hover:border-brand-500 hover:text-brand-500'
                        }`}
                      >
                        <span className={`material-symbols-outlined text-[17px] ${isRootActive ? 'text-white' : 'text-[#6E6E7A]'}`}>
                          {rootCat.iconSymbol || 'category'}
                        </span>
                        <span>{rootCat.name}</span>
                        {rootCat.children.length > 0 && (
                          <span
                            className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${
                              isRootActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-[#6E6E7A]'
                            }`}
                          >
                            {rootCat.children.length}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Các hàng lọc nhánh con theo từng cấp đang chọn (hỗ trợ đa cấp) */}
                {categoryPath.map((pathNode, levelIdx) => {
                  if (!pathNode.children || pathNode.children.length === 0) return null;
                  const nextInPath = categoryPath[levelIdx + 1];
                  const isExactParentSelected = selectedCat === pathNode.id;
                  return (
                    <div
                      key={`sublevel-${pathNode.id}`}
                      className="flex items-center gap-2 flex-wrap pl-3 sm:pl-4 py-2.5 pr-3 rounded-2xl bg-slate-50/90 border border-[#ECECF1]"
                    >
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#6E6E7A] mr-1">
                        <span className="material-symbols-outlined text-sm text-brand-500">subdirectory_arrow_right</span>
                        <span>{pathNode.name}:</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCategoryFilterChange(pathNode.id)}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer border ${
                          isExactParentSelected
                            ? 'bg-[#0B4B52] text-white border-[#0B4B52] shadow-xs'
                            : 'bg-white text-[#3F3F49] border-[#ECECF1] hover:border-[#0B4B52] hover:text-[#0B4B52]'
                        }`}
                      >
                        Tất cả
                      </button>
                      {pathNode.children.map((child) => {
                        const isChildActive = nextInPath?.id === child.id;
                        return (
                          <button
                            key={child.id}
                            type="button"
                            onClick={() => handleCategoryFilterChange(child.id)}
                            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer border ${
                              isChildActive
                                ? 'bg-[#0B4B52] text-white border-[#0B4B52] shadow-xs'
                                : 'bg-white text-[#3F3F49] border-[#ECECF1] hover:border-[#0B4B52] hover:text-[#0B4B52]'
                            }`}
                          >
                            {child.iconSymbol && (
                              <span className={`material-symbols-outlined text-[15px] ${isChildActive ? 'text-white' : 'text-[#6E6E7A]'}`}>
                                {child.iconSymbol}
                              </span>
                            )}
                            <span>{child.name}</span>
                            {child.children.length > 0 && (
                              <span
                                className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${
                                  isChildActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-[#6E6E7A]'
                                }`}
                              >
                                {child.children.length}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            )}

            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-slate-50 border border-[#ECECF1]">
                <div className="space-y-1">
                  {categoryPath.length > 0 ? (
                    <nav className="flex items-center gap-1.5 flex-wrap text-xs font-semibold text-[#6E6E7A]" aria-label="Đường dẫn danh mục">
                      <button
                        type="button"
                        onClick={() => handleCategoryFilterChange('all')}
                        className="hover:text-brand-500 transition-colors cursor-pointer"
                      >
                        Tất cả khóa học
                      </button>
                      {categoryPath.map((node, idx) => (
                        <React.Fragment key={node.id}>
                          <span className="material-symbols-outlined text-xs text-[#A6A6B0]">chevron_right</span>
                          <button
                            type="button"
                            onClick={() => handleCategoryFilterChange(node.id)}
                            className={`transition-colors cursor-pointer ${
                              idx === categoryPath.length - 1
                                ? 'text-[#E5382E] font-extrabold'
                                : 'hover:text-brand-500'
                            }`}
                          >
                            {node.name}
                          </button>
                        </React.Fragment>
                      ))}
                    </nav>
                  ) : (
                    <div className="text-xs font-extrabold text-[#E5382E] uppercase tracking-wider">
                      {appliedSearch.trim() ? 'KẾT QUẢ TÌM KIẾM' : 'DANH SÁCH KHÓA HỌC'}
                    </div>
                  )}
                  <h3 className="text-xl sm:text-2xl font-black text-[#0E1424]">
                    {activeCategory && appliedSearch.trim()
                      ? `${activeCategory.name} — "${appliedSearch.trim()}"`
                      : activeCategory
                        ? activeCategory.name
                        : appliedSearch.trim()
                          ? `Từ khóa: "${appliedSearch.trim()}"`
                          : 'Tất cả khóa học'}
                  </h3>
                  {activeCategory?.desc && (
                    <p className="text-xs sm:text-sm text-[#6E6E7A] max-w-2xl">
                      {activeCategory.desc}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-4 flex-wrap shrink-0">
                  <span className="text-xs sm:text-sm font-semibold text-[#6E6E7A]">
                    Hiển thị {paginatedCourses.length} trên tổng {totalCoursesCount || displayCourses.length} khóa học
                  </span>
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="text-xs sm:text-sm font-semibold text-[#6E6E7A] hover:text-brand-500 flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-base">restart_alt</span>
                      <span>Đặt lại</span>
                    </button>
                  )}
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => setIsListView(false)}
                      className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                        !isListView ? 'bg-brand-500 text-white shadow-xs' : 'text-[#6E6E7A] hover:bg-slate-200'
                      }`}
                      title="Dạng lưới"
                    >
                      <span className="material-symbols-outlined text-lg">grid_view</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsListView(true)}
                      className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                        isListView ? 'bg-brand-500 text-white shadow-xs' : 'text-[#6E6E7A] hover:bg-slate-200'
                      }`}
                      title="Dạng danh sách"
                    >
                      <span className="material-symbols-outlined text-lg">view_list</span>
                    </button>
                  </div>
                </div>
              </div>

                {isSimulatedError && (
                  <div className="p-5 rounded-2xl bg-rose-50 border border-rose-200 text-sm sm:text-base text-rose-800 flex items-center justify-between gap-4">
                    <span>
                      <b>Không thể tải danh sách khóa học lúc này.</b> Kết nối đang tạm gián đoạn, vui lòng thử lại sau giây lát.
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setIsSimulatedError(false);
                        setCurrentPage(1);
                        setSearchNonce((n) => n + 1);
                      }}
                      className="px-5 py-2 rounded-xl bg-brand-500 text-white font-bold text-sm shadow-sm cursor-pointer"
                    >
                      Thử Lại Ngay
                    </button>
                  </div>
                )}

                {isCoursesLoading && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {Array.from({ length: 6 }).map((_, idx) => (
                      <div key={idx} className="bg-white rounded-2xl border border-[#ECECF1] p-5 space-y-4 animate-pulse">
                        <div className="aspect-video bg-slate-200 rounded-xl w-full" />
                        <div className="h-4 bg-slate-200 rounded w-1/4" />
                        <div className="h-6 bg-slate-200 rounded w-3/4" />
                        <div className="h-4 bg-slate-200 rounded w-full" />
                        <div className="h-8 bg-slate-200 rounded w-1/3" />
                      </div>
                    ))}
                  </div>
                )}

                {!isSimulatedError && !isCoursesLoading && paginatedCourses.length === 0 && (
                  <div className="bg-white rounded-2xl border border-[#ECECF1] p-12 text-center space-y-3.5">
                    <span className="material-symbols-outlined text-brand-500 text-5xl">manage_search</span>
                    <h3 className="text-xl font-bold text-navy-900">Không tìm thấy khóa học phù hợp</h3>
                    <p className="text-sm sm:text-base text-[#6E6E7A] max-w-md mx-auto leading-relaxed">
                      Không có khóa học nào thuộc chuyên đề này hoặc khớp với từ khóa tìm kiếm.
                    </p>
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="tactile-btn btn-primary text-sm sm:text-base px-7 py-3 mt-2 cursor-pointer"
                    >
                      Xem Tất Cả Khóa Học
                    </button>
                  </div>
                )}

                {!isSimulatedError && !isCoursesLoading && paginatedCourses.length > 0 && (
                  <div id="courseGrid" className={isListView ? 'list space-y-4' : 'grid sm:grid-cols-2 lg:grid-cols-3 gap-6'}>
                    {paginatedCourses.map((c) => {
                      const courseLinkState = {
                        vt: true,
                        previewCourse: {
                          id: c.id,
                          title: c.title,
                          desc: c.desc,
                          thumbnailUrl: c.img,
                          category: c.cl,
                          level: c.raw?.level || c.d,
                          price: c.p,
                          rating: c.r,
                          reviews: c.rv,
                          enrolled: c.en,
                          hours: c.h,
                          instructor: c.instructor
                        }
                      };
                      const courseDetailUrl = `/course-detail?id=${c.id}`;
                      return (
                      <article
                        key={c.id}
                        onMouseEnter={() => prefetchRoute('/course-detail')}
                        onFocus={() => prefetchRoute('/course-detail')}
                        className="card group bg-white border border-[#ECECF1] rounded-2xl overflow-hidden flex flex-col shadow-xs hover:shadow-lg transition-all"
                      >
                        <div className="ph aspect-video relative overflow-hidden bg-slate-100">
                          <Link
                            to={courseDetailUrl}
                            viewTransition
                            state={courseLinkState}
                            className="block w-full h-full"
                          >
                            {c.img ? (
                              <img
                                src={c.img}
                                alt={c.title}
                                style={{ viewTransitionName: `course-thumb-${c.id}` }}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                loading="lazy"
                              />
                            ) : (
                              <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 text-slate-400 p-4">
                                <span className="material-symbols-outlined text-4xl text-slate-400">school</span>
                                <span className="text-xs font-semibold mt-2 text-slate-500 text-center line-clamp-1">{c.cl || 'Khóa học'}</span>
                              </div>
                            )}
                          </Link>
                          <span className="pointer-events-none absolute top-3 left-3 px-3 py-1.5 rounded-lg bg-white/95 text-xs sm:text-sm font-extrabold text-[#E5382E] shadow-sm">
                            {DIFF_LABELS[c.d] || c.d}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              toggleFav(c.id);
                            }}
                            className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white shadow-sm flex items-center justify-center hover:scale-105 transition-transform cursor-pointer"
                            aria-label="Yêu thích khóa học"
                          >
                            <span
                              className={`material-symbols-outlined text-lg ${favs[c.id] ? 'text-[#E5382E]' : 'text-[#6E6E7A]'}`}
                              style={{ fontVariationSettings: favs[c.id] ? "'FILL' 1" : "'FILL' 0" }}
                            >
                              favorite
                            </span>
                          </button>
                        </div>

                        <div className="p-6 flex-1 flex flex-col gap-3">
                          <div className="text-xs sm:text-sm font-extrabold text-[#E5382E] uppercase tracking-wider">
                            {c.cl}
                          </div>

                          <h3 className="text-lg sm:text-xl font-bold text-[#0E1424] leading-snug line-clamp-2">
                            <Link
                              to={courseDetailUrl}
                              viewTransition
                              state={courseLinkState}
                              className="hover:text-[#E5382E] transition-colors"
                            >
                              {c.title}
                            </Link>
                          </h3>

                          <p className="text-sm sm:text-base text-[#6E6E7A] line-clamp-2 leading-relaxed">
                            {c.desc}
                          </p>

                          <div className="flex items-center gap-2.5 text-sm sm:text-base text-[#17171C]">
                            <span className="inst-avatar w-7 h-7 sm:w-8 sm:h-8 rounded-full shrink-0 overflow-hidden bg-[#FDECEB] text-[#E5382E] flex items-center justify-center font-bold text-xs">
                              {c.instructorAvatar ? (
                                <img
                                  src={c.instructorAvatar}
                                  alt={c.instructor || 'Giảng viên'}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <span>{(c.instructor || 'GV').slice(0, 2).toUpperCase()}</span>
                              )}
                            </span>
                            <span className="font-semibold">{c.instructor}</span>
                          </div>

                          <div className="flex items-center gap-4 text-sm sm:text-base text-[#6E6E7A] font-medium">
                            <span className="flex items-center gap-1.5">
                              <span className="material-symbols-outlined text-lg sm:text-xl">schedule</span>
                              {c.h} giờ
                            </span>
                            <span className="flex items-center gap-1.5">
                              <span
                                className={`material-symbols-outlined text-lg sm:text-xl ${c.rv > 0 ? 'text-amber-500' : 'text-slate-300'}`}
                                style={{ fontVariationSettings: "'FILL' 1" }}
                              >
                                star
                              </span>
                              {c.rv > 0 ? `${c.r?.toFixed(1)} (${c.rv?.toLocaleString()})` : 'Chưa có đánh giá'}
                            </span>
                          </div>

                          <div className="mt-auto pt-4 border-t border-[#ECECF1] flex items-center justify-between">
                            <span className={`text-xl sm:text-2xl font-black font-mono ${c.p ? 'text-[#0E1424]' : 'text-emerald-600'}`}>
                              {c.p ? `${c.p.toLocaleString('en-US')} đ` : 'MIỄN PHÍ'}
                            </span>
                            <Link
                              to={courseDetailUrl}
                              viewTransition
                              state={courseLinkState}
                              className="w-11 h-11 rounded-xl bg-[#FDECEB] text-[#E5382E] hover:bg-[#E5382E] hover:text-white flex items-center justify-center transition-colors shadow-xs"
                              title="Xem chi tiết khóa học"
                            >
                              <span className="material-symbols-outlined text-xl">arrow_forward</span>
                            </Link>
                          </div>
                        </div>
                      </article>
                      );
                    })}
                  </div>
                )}

                {!isSimulatedError && !isCoursesLoading && totalPages > 1 && (
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-[#ECECF1]">
                    <div className="text-xs sm:text-sm text-[#6E6E7A]">
                      Trang {currentPage} trên tổng số {totalPages} (Tổng {totalCoursesCount || displayCourses.length} khóa học)
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={currentPage === 1}
                        onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                        className="px-3.5 py-2 rounded-xl border border-[#ECECF1] text-xs sm:text-sm font-semibold disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50 cursor-pointer"
                      >
                        Trước
                      </button>
                      {Array.from({ length: totalPages }).map((_, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setCurrentPage(idx + 1)}
                          className={`w-9 h-9 rounded-xl text-xs sm:text-sm font-bold cursor-pointer transition-colors ${
                            currentPage === idx + 1
                              ? 'bg-[#E5382E] text-white shadow-xs'
                              : 'border border-[#ECECF1] text-[#0E1424] hover:bg-slate-50'
                          }`}
                        >
                          {idx + 1}
                        </button>
                      ))}
                      <button
                        type="button"
                        disabled={currentPage === totalPages}
                        onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
                        className="px-3.5 py-2 rounded-xl border border-[#ECECF1] text-xs sm:text-sm font-semibold disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50 cursor-pointer"
                      >
                        Sau
                      </button>
                    </div>
                  </div>
                )}
              </div>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
