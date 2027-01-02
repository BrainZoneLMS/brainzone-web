import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Footer from '../../components/common/Footer';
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

const EDITORIAL_CARD_THEMES = [
  { bg: '#F2DDD8', ink: '#5C2224', arc: 'rgba(92, 34, 36, 0.1)', icon: 'code' },
  { bg: '#EFE3C8', ink: '#5B3E16', arc: 'rgba(91, 62, 22, 0.1)', icon: 'database' },
  { bg: '#E5DEF2', ink: '#3D2A68', arc: 'rgba(61, 42, 104, 0.1)', icon: 'hub' },
  { bg: '#DCE8EC', ink: '#1E4C5C', arc: 'rgba(30, 76, 92, 0.1)', icon: 'cloud' },
  { bg: '#F2DCE4', ink: '#6B2440', arc: 'rgba(107, 36, 64, 0.1)', icon: 'draw' },
  { bg: '#DCE9DD', ink: '#1F4E35', arc: 'rgba(31, 78, 53, 0.1)', icon: 'bar_chart' }
];

const getEditorialCardVisual = (course) => {
  const hay = `${course?.title || ''} ${course?.cl || ''}`.toUpperCase();
  const keywordRules = [
    { test: /PYTHON/, label: 'PYTHON', themeIdx: 0, icon: 'code' },
    { test: /SQL|POSTGRES|MYSQL|DATABASE|CƠ SỞ DỮ LIỆU/, label: 'SQL', themeIdx: 1, icon: 'database' },
    { test: /REACT|FRONTEND|NEXT|VUE/, label: 'REACT', themeIdx: 2, icon: 'hub' },
    { test: /CLOUD|DEVOPS|KUBERNETES|DOCKER|AWS|HẠ TẦNG/, label: 'CLOUD', themeIdx: 3, icon: 'cloud' },
    { test: /UI\/UX|FIGMA|THIẾT KẾ|DESIGN/, label: 'UI/UX', themeIdx: 4, icon: 'draw' },
    { test: /DATA|PHÂN TÍCH|ANALYTICS|\bAI\b|ML|TRÍ TUỆ/, label: 'DATA', themeIdx: 5, icon: 'bar_chart' },
    { test: /JAVA|SPRING/, label: 'JAVA', themeIdx: 0, icon: 'terminal' },
    { test: /NODE|EXPRESS|BACKEND|MICROSERVICE|API/, label: 'BACKEND', themeIdx: 3, icon: 'dns' },
    { test: /SECURITY|AN TOÀN|BẢO MẬT|TEST/, label: 'SECURITY', themeIdx: 4, icon: 'shield' },
    { test: /MOBILE|FLUTTER|ANDROID|IOS|DI ĐỘNG/, label: 'MOBILE', themeIdx: 2, icon: 'smartphone' }
  ];
  const matched = keywordRules.find((r) => r.test.test(hay));
  if (matched) {
    const t = EDITORIAL_CARD_THEMES[matched.themeIdx];
    return { ...t, label: matched.label, icon: matched.icon };
  }
  const seed = String(course?.id || course?.title || '')
    .split('')
    .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const t = EDITORIAL_CARD_THEMES[seed % EDITORIAL_CARD_THEMES.length];
  const fallbackWord = String(course?.cl || course?.title || 'COURSE')
    .trim()
    .split(/\s+/)[0]
    .slice(0, 8)
    .toUpperCase();
  return { ...t, label: fallbackWord || 'COURSE' };
};

function CourseCardMedia({ course, url, state }) {
  const [imgFailed, setImgFailed] = useState(false);
  useEffect(() => {
    setImgFailed(false);
  }, [url, course?.img]);

  const visual = getEditorialCardVisual(course);

  return (
    <Link
      to={url}
      viewTransition
      state={state}
      className="block w-full h-full"
    >
      {course.img && !imgFailed ? (
        <img
          src={course.img}
          alt={course.title}
          style={{ viewTransitionName: `course-thumb-${course.id}` }}
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
          loading="lazy"
        />
      ) : (
        <div
          className="relative w-full h-full overflow-hidden flex items-center justify-between px-5 pt-8 pb-4 select-none"
          style={{ backgroundColor: visual.bg, color: visual.ink }}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 180 180"
            fill="none"
            className="pointer-events-none absolute -right-10 -top-6 w-48 h-48"
          >
            <circle cx="110" cy="96" r="54" stroke={visual.arc} strokeWidth="1.5" />
            <circle cx="110" cy="96" r="82" stroke={visual.arc} strokeWidth="1.5" />
          </svg>
          <span className="relative z-10 text-2xl sm:text-[26px] font-black tracking-[-0.03em] leading-none truncate pr-2">
            {visual.label}
          </span>
          <span className="relative z-10 material-symbols-outlined text-[40px] shrink-0 opacity-90">
            {visual.icon}
          </span>
        </div>
      )}
    </Link>
  );
}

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
  const PAGE_SIZE = 9;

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
          const sortMap = {
            rating: 'ratingAvg,desc',
            newest: 'createdAt,desc',
            popular: 'enrolledCount,desc',
            price_asc: 'price,asc',
            price_desc: 'price,desc',
          };
          queryParams.sort = sortMap[selectedSort] || selectedSort;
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
    <div className="homepage-wrapper flex-1 flex flex-col bg-white">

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

          {/* Khối Gợi ý Khóa học Cá nhân hóa (Hybrid Recommender) */}
          <RecommendedCoursesSection
            placement="COURSES"
            enrolledCourseIds={enrolledCourseIds}
            maxItems={4}
          />

          {/* 1. Danh mục & Bộ lọc + Lưới khóa học (Editorial Layout) */}
          <section id="danh-sach" className="py-12 sm:py-16 bg-white border-t border-[#ECECF1]">
            <div id="danh-sach-khoa-hoc" className="wrap space-y-6">
              {/* Top Heading + Compact Search */}
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
                <div className="space-y-1.5">
                  <div className="font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-[#A8241D]">
                    01 &nbsp;/&nbsp; DANH MỤC
                  </div>
                  <h2 className="text-3xl sm:text-[34px] font-extrabold text-[#101828] tracking-[-0.025em] leading-[1.12]">
                    Khám phá khóa học
                  </h2>
                  <p className="text-sm sm:text-[15px] text-[#667085] max-w-xl">
                    Tìm khóa học phù hợp với kỹ năng, trình độ và mục tiêu của bạn.
                  </p>
                </div>

                <form
                  onSubmit={handleSearchSubmit}
                  className="w-full lg:w-[440px] xl:w-[480px] lg:ml-auto shrink-0 flex items-center bg-white border border-[#E4E7EC] hover:border-[#D0D5DD] focus-within:border-[#9E2A32] focus-within:ring-2 focus-within:ring-[#FEF3F2] rounded-xl h-11 pl-3.5 pr-1.5 transition-all"
                >
                  <span className="material-symbols-outlined text-[#98A2B3] text-[20px] shrink-0">search</span>
                  <input
                    type="text"
                    data-testid="courses-search-input"
                    value={searchQuery}
                    onChange={handleSearchChange}
                    placeholder="Tìm khóa học, giảng viên..."
                    className="flex-1 min-w-0 border-0 focus:ring-0 text-sm text-[#101828] placeholder-[#98A2B3] px-2.5 bg-transparent focus:outline-none"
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
                      className="text-[#98A2B3] hover:text-[#101828] p-1 cursor-pointer"
                      title="Xóa tìm kiếm"
                      aria-label="Xóa từ khóa tìm kiếm"
                    >
                      <span className="material-symbols-outlined text-[18px]">close</span>
                    </button>
                  )}
                  <button
                    type="submit"
                    className="h-8 px-4 rounded-lg bg-[#9E2A32] hover:bg-[#821F26] text-white text-xs font-semibold shrink-0 transition-colors cursor-pointer"
                  >
                    Tìm
                  </button>
                </form>
              </div>

              {/* Thanh lọc danh mục (Lưới đều hàng, canh thẳng mép trái/phải với ô tìm kiếm & toolbar) */}
              {!isCategoriesLoading && categoryTree.length > 0 && (() => {
                const totalCatItems = categoryTree.length + 1;
                const desktopColsClass =
                  totalCatItems <= 4
                    ? 'lg:grid-cols-4'
                    : totalCatItems === 6 || totalCatItems === 8
                      ? 'lg:grid-cols-4'
                      : 'lg:grid-cols-5';
                return (
                  <div className="space-y-2.5 pt-1">
                    <div className={`grid grid-cols-2 sm:grid-cols-3 ${desktopColsClass} gap-2.5`}>
                      <button
                        type="button"
                        onClick={() => handleCategoryFilterChange('all')}
                        className={`w-full min-w-0 inline-flex items-center justify-center sm:justify-start gap-2 h-10 px-3.5 rounded-[10px] text-[13px] font-semibold transition-colors cursor-pointer border ${
                          !activeCategory
                            ? 'bg-[#9E2A32] text-white border-[#9E2A32] shadow-sm'
                            : 'bg-white text-[#344054] border-[#E4E7EC] hover:border-[#D0D5DD] hover:text-[#9E2A32]'
                        }`}
                        title="Tất cả khóa học"
                      >
                        <span className="material-symbols-outlined text-[18px] shrink-0">grid_view</span>
                        <span className="truncate">Tất cả khóa học</span>
                      </button>
                      {categoryTree.map((rootCat) => {
                        const isRootActive = categoryPath[0]?.id === rootCat.id;
                        return (
                          <button
                            key={rootCat.id}
                            type="button"
                            onClick={() => handleCategoryFilterChange(rootCat.id)}
                            className={`w-full min-w-0 inline-flex items-center justify-center sm:justify-start gap-2 h-10 px-3.5 rounded-[10px] text-[13px] font-semibold transition-colors cursor-pointer border ${
                              isRootActive
                                ? 'bg-[#9E2A32] text-white border-[#9E2A32] shadow-sm'
                                : 'bg-white text-[#344054] border-[#E4E7EC] hover:border-[#D0D5DD] hover:text-[#9E2A32]'
                            }`}
                            title={rootCat.name}
                          >
                            <span className={`material-symbols-outlined text-[18px] shrink-0 ${isRootActive ? 'text-white' : 'text-[#9E2A32]'}`}>
                              {rootCat.iconSymbol || 'category'}
                            </span>
                            <span className="truncate">{rootCat.name}</span>
                          </button>
                        );
                      })}
                    </div>

                  {/* Các hàng lọc nhánh con theo từng cấp đang chọn */}
                  {categoryPath.map((pathNode, levelIdx) => {
                    if (!pathNode.children || pathNode.children.length === 0) return null;
                    const nextInPath = categoryPath[levelIdx + 1];
                    const isExactParentSelected = selectedCat === pathNode.id;
                    return (
                      <div
                        key={`sublevel-${pathNode.id}`}
                        className="flex items-center gap-2 flex-wrap pl-3 py-2 pr-3 rounded-xl bg-[#F8FAFC] border border-[#EAECF0]"
                      >
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#667085] mr-1">
                          <span className="material-symbols-outlined text-sm text-[#A8241D]">subdirectory_arrow_right</span>
                          <span>{pathNode.name}:</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCategoryFilterChange(pathNode.id)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer border ${
                            isExactParentSelected
                              ? 'bg-[#101828] text-white border-[#101828]'
                              : 'bg-white text-[#344054] border-[#E4E7EC] hover:border-[#101828]'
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
                              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer border ${
                                isChildActive
                                  ? 'bg-[#101828] text-white border-[#101828]'
                                  : 'bg-white text-[#344054] border-[#E4E7EC] hover:border-[#101828]'
                              }`}
                            >
                              {child.iconSymbol && (
                                <span className={`material-symbols-outlined text-[15px] ${isChildActive ? 'text-white' : 'text-[#667085]'}`}>
                                  {child.iconSymbol}
                                </span>
                              )}
                              <span>{child.name}</span>
                            </button>
                          );
                        })}
                      </div>
                    );
                  })}
                  </div>
                );
              })()}

              {/* 2-Column Catalog Layout: Left Filter Sidebar + Right Course Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-[248px_minmax(0,1fr)] gap-7 items-start pt-2">
                {/* Left Sidebar Filters */}
                <aside className="bg-white rounded-2xl border border-[#EAECF0] p-5 lg:sticky lg:top-24">
                  <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#F2F4F7]">
                    <div className="flex items-center gap-2 text-[#101828]">
                      <span className="material-symbols-outlined text-[19px] text-[#A8241D]">tune</span>
                      <span className="text-[15px] font-bold">Bộ lọc</span>
                    </div>
                    {hasActiveFilters && (
                      <button
                        type="button"
                        data-testid="btn-reset-filters"
                        onClick={handleResetFilters}
                        className="text-xs font-semibold text-[#A8241D] hover:underline cursor-pointer"
                      >
                        Đặt lại
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4 pt-4">
                    <label className="block w-full">
                      <span className="block text-[12.5px] font-semibold text-[#344054] mb-1.5">Cấp độ</span>
                      <div className="relative">
                        <select
                          data-testid="filter-level-select"
                          value={selectedDiff}
                          onChange={(e) => handleDiffFilterChange(e.target.value)}
                          className="catalog-select"
                        >
                          <option value="all">Tất cả cấp độ</option>
                          <option value="advanced">Chuyên sâu (Senior)</option>
                          <option value="intermediate">Trung cấp (Mid)</option>
                          <option value="beginner">Nền tảng (Junior)</option>
                        </select>
                        <span className="material-symbols-outlined pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[18px] text-[#667085]">
                          expand_more
                        </span>
                      </div>
                    </label>

                    <label className="block w-full">
                      <span className="block text-[12.5px] font-semibold text-[#344054] mb-1.5">Thời lượng</span>
                      <div className="relative">
                        <select
                          value={selectedDur}
                          onChange={(e) => {
                            setSelectedDur(e.target.value);
                            setCurrentPage(1);
                          }}
                          className="catalog-select"
                        >
                          <option value="all">Tất cả thời lượng</option>
                          <option value="short">Ngắn (&lt; 15h)</option>
                          <option value="medium">Trung bình (15-35h)</option>
                          <option value="long">Dài (&gt; 35h)</option>
                        </select>
                        <span className="material-symbols-outlined pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[18px] text-[#667085]">
                          expand_more
                        </span>
                      </div>
                    </label>

                    <label className="block w-full">
                      <span className="block text-[12.5px] font-semibold text-[#344054] mb-1.5">Giảng viên</span>
                      <div className="relative">
                        <select
                          value={selectedInst}
                          onChange={(e) => {
                            setSelectedInst(e.target.value);
                            setCurrentPage(1);
                          }}
                          className="catalog-select"
                        >
                          <option value="all">Tất cả giảng viên</option>
                          {availableInstructors.map((inst) => (
                            <option key={inst.key} value={inst.key}>
                              {inst.name}
                            </option>
                          ))}
                        </select>
                        <span className="material-symbols-outlined pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[18px] text-[#667085]">
                          expand_more
                        </span>
                      </div>
                    </label>

                    <label className="block w-full">
                      <span className="block text-[12.5px] font-semibold text-[#344054] mb-1.5">Học phí</span>
                      <div className="relative">
                        <select
                          data-testid="filter-price-select"
                          value={selectedPrice}
                          onChange={(e) => handlePriceFilterChange(e.target.value)}
                          className="catalog-select"
                        >
                          <option value="all">Tất cả học phí</option>
                          <option value="paid">Có phí</option>
                          <option value="free">Miễn phí</option>
                        </select>
                        <span className="material-symbols-outlined pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[18px] text-[#667085]">
                          expand_more
                        </span>
                      </div>
                    </label>
                  </div>
                </aside>

                {/* Right Main Course Catalog */}
                <div className="min-w-0 space-y-5">
                  {/* Catalog Toolbar */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0 space-y-0.5">
                      {categoryPath.length > 0 && (
                        <nav className="flex items-center gap-1 flex-wrap text-xs font-medium text-[#667085] mb-1" aria-label="Đường dẫn danh mục">
                          <button
                            type="button"
                            onClick={() => handleCategoryFilterChange('all')}
                            className="hover:text-[#A8241D] transition-colors cursor-pointer"
                          >
                            Tất cả khóa học
                          </button>
                          {categoryPath.map((node, idx) => (
                            <React.Fragment key={node.id}>
                              <span className="material-symbols-outlined text-[14px] text-[#98A2B3]">chevron_right</span>
                              <button
                                type="button"
                                onClick={() => handleCategoryFilterChange(node.id)}
                                className={`transition-colors cursor-pointer ${
                                  idx === categoryPath.length - 1
                                    ? 'text-[#A8241D] font-semibold'
                                    : 'hover:text-[#A8241D]'
                                }`}
                              >
                                {node.name}
                              </button>
                            </React.Fragment>
                          ))}
                        </nav>
                      )}
                      <h3 className="text-lg sm:text-xl font-extrabold text-[#101828] tracking-[-0.02em] truncate">
                        {activeCategory && appliedSearch.trim()
                          ? `${activeCategory.name} — "${appliedSearch.trim()}"`
                          : activeCategory
                            ? activeCategory.name
                            : appliedSearch.trim()
                              ? `Từ khóa: "${appliedSearch.trim()}"`
                              : 'Tất cả khóa học'}
                      </h3>
                      <p className="text-[12.5px] text-[#667085] tabular-nums">
                        {totalCoursesCount || displayCourses.length} khóa học
                        {activeCategory?.desc ? ` · ${activeCategory.desc}` : ''}
                      </p>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <div className="relative w-[176px]">
                        <select
                          data-testid="filter-sort-select"
                          value={selectedSort}
                          onChange={(e) => handleSortFilterChange(e.target.value)}
                          aria-label="Sắp xếp khóa học"
                          className="catalog-select !h-9"
                        >
                          <option value="rating">Đánh giá cao nhất</option>
                          <option value="newest">Mới nhất</option>
                          <option value="popular">Học viên đông nhất</option>
                          <option value="price_asc">Học phí tăng dần</option>
                          <option value="price_desc">Học phí giảm dần</option>
                        </select>
                        <span className="material-symbols-outlined pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[18px] text-[#667085]">
                          expand_more
                        </span>
                      </div>

                      <div className="inline-flex items-center h-9 p-0.5 rounded-[10px] border border-[#E4E7EC] bg-white">
                        <button
                          type="button"
                          onClick={() => setIsListView(false)}
                          className={`w-8 h-full rounded-[7px] flex items-center justify-center transition-colors cursor-pointer ${
                            !isListView ? 'bg-[#FEF3F2] text-[#A8241D]' : 'text-[#667085] hover:text-[#101828]'
                          }`}
                          title="Dạng lưới"
                          aria-label="Xem dạng lưới"
                          aria-pressed={!isListView}
                        >
                          <span className="material-symbols-outlined text-[18px]">grid_view</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setIsListView(true)}
                          className={`w-8 h-full rounded-[7px] flex items-center justify-center transition-colors cursor-pointer ${
                            isListView ? 'bg-[#FEF3F2] text-[#A8241D]' : 'text-[#667085] hover:text-[#101828]'
                          }`}
                          title="Dạng danh sách"
                          aria-label="Xem dạng danh sách"
                          aria-pressed={isListView}
                        >
                          <span className="material-symbols-outlined text-[18px]">view_list</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {isSimulatedError && (
                    <div className="p-5 rounded-2xl bg-rose-50 border border-rose-200 text-sm text-rose-800 flex items-center justify-between gap-4">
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
                        className="px-4 py-2 rounded-xl bg-[#9E2A32] text-white font-semibold text-xs shrink-0 cursor-pointer"
                      >
                        Thử lại
                      </button>
                    </div>
                  )}

                  {isCoursesLoading && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                      {Array.from({ length: PAGE_SIZE }).map((_, idx) => (
                        <div key={idx} className="bg-white rounded-2xl border border-[#EAECF0] overflow-hidden animate-pulse">
                          <div className="aspect-[16/9] bg-slate-100 w-full" />
                          <div className="p-5 space-y-3">
                            <div className="h-3 bg-slate-200 rounded w-1/4" />
                            <div className="h-5 bg-slate-200 rounded w-4/5" />
                            <div className="h-3.5 bg-slate-100 rounded w-full" />
                            <div className="h-7 bg-slate-100 rounded w-1/3 mt-3" />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {!isSimulatedError && !isCoursesLoading && paginatedCourses.length === 0 && (
                    <div className="bg-white rounded-2xl border border-[#EAECF0] p-12 text-center space-y-3">
                      <span className="material-symbols-outlined text-[#A8241D] text-5xl">manage_search</span>
                      <h3 className="text-lg font-bold text-[#101828]">Không tìm thấy khóa học phù hợp</h3>
                      <p className="text-sm text-[#667085] max-w-md mx-auto leading-relaxed">
                        Không có khóa học nào thuộc chuyên đề này hoặc khớp với từ khóa tìm kiếm.
                      </p>
                      <button
                        type="button"
                        onClick={handleResetFilters}
                        className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-[#9E2A32] hover:bg-[#821F26] text-white text-sm font-semibold transition-colors mt-2 cursor-pointer"
                      >
                        Xem tất cả khóa học
                      </button>
                    </div>
                  )}

                  {!isSimulatedError && !isCoursesLoading && paginatedCourses.length > 0 && (
                    <div id="courseGrid" className={isListView ? 'list grid gap-4' : 'grid sm:grid-cols-2 xl:grid-cols-3 gap-5'}>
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
                            data-testid="course-card"
                            onMouseEnter={() => prefetchRoute('/course-detail')}
                            onFocus={() => prefetchRoute('/course-detail')}
                            className="catalog-card group"
                          >
                            <div className="ph aspect-[16/9] relative overflow-hidden bg-slate-100">
                              <CourseCardMedia course={c} url={courseDetailUrl} state={courseLinkState} />
                              <span className="pointer-events-none absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white/95 text-[11px] font-semibold text-[#344054] shadow-2xs">
                                {DIFF_LABELS[c.d] || c.d}
                              </span>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  toggleFav(c.id);
                                }}
                                className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/95 shadow-2xs flex items-center justify-center hover:scale-105 transition-transform cursor-pointer"
                                aria-label="Yêu thích khóa học"
                              >
                                <span
                                  className={`material-symbols-outlined text-[18px] ${favs[c.id] ? 'text-[#A8241D]' : 'text-[#667085]'}`}
                                  style={{ fontVariationSettings: favs[c.id] ? "'FILL' 1" : "'FILL' 0" }}
                                >
                                  favorite
                                </span>
                              </button>
                            </div>

                            <div className="p-5 flex-1 flex flex-col">
                              <div className="text-[11px] font-bold text-[#A8241D] uppercase tracking-[0.06em] truncate">
                                {c.cl}
                              </div>

                              <h3 className="text-[15.5px] font-bold text-[#101828] leading-[1.35] tracking-[-0.015em] line-clamp-2 mt-1.5">
                                <Link
                                  to={courseDetailUrl}
                                  viewTransition
                                  state={courseLinkState}
                                  className="hover:text-[#A8241D] transition-colors"
                                >
                                  {c.title}
                                </Link>
                              </h3>

                              <p className="text-[13px] text-[#667085] line-clamp-2 leading-[1.5] mt-2">
                                {c.desc}
                              </p>

                              <div className="mt-auto pt-4">
                                <div className="text-[12.5px] font-semibold text-[#101828] truncate">
                                  {c.instructor}
                                </div>

                                <div className="flex items-center gap-3.5 text-[12px] text-[#667085] font-medium mt-1 tabular-nums">
                                  <span className="inline-flex items-center gap-1">
                                    <span className="material-symbols-outlined text-[15px] text-[#98A2B3]">schedule</span>
                                    {c.h} giờ
                                  </span>
                                  <span className="inline-flex items-center gap-1">
                                    <span
                                      className={`material-symbols-outlined text-[15px] ${c.rv > 0 ? 'text-[#D97706]' : 'text-[#D0D5DD]'}`}
                                      style={{ fontVariationSettings: "'FILL' 1" }}
                                    >
                                      star
                                    </span>
                                    {c.rv > 0 ? `${c.r?.toFixed(1)} (${c.rv?.toLocaleString()})` : 'Mới'}
                                  </span>
                                </div>

                                <div className="mt-3.5 pt-3.5 border-t border-[#F2F4F7] flex items-center justify-between gap-2">
                                  <span className={`text-[16px] font-extrabold tabular-nums ${c.p ? 'text-[#101828]' : 'text-[#067647]'}`}>
                                    {c.p ? `${c.p.toLocaleString('vi-VN')} đ` : 'Miễn phí'}
                                  </span>
                                  <Link
                                    to={courseDetailUrl}
                                    viewTransition
                                    state={courseLinkState}
                                    className="w-9 h-9 rounded-[10px] bg-[#FEF3F2] text-[#A8241D] hover:bg-[#9E2A32] hover:text-white flex items-center justify-center transition-colors shrink-0"
                                    title="Xem chi tiết khóa học"
                                    aria-label={`Xem chi tiết ${c.title}`}
                                  >
                                    <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                                  </Link>
                                </div>
                              </div>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  )}

                  {!isSimulatedError && !isCoursesLoading && paginatedCourses.length > 0 && (
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-[#F2F4F7]">
                      <div className="text-[12.5px] text-[#667085] tabular-nums">
                        Hiển thị {paginatedCourses.length} trên tổng số {totalCoursesCount || displayCourses.length} khóa học
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={currentPage === 1}
                          onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                          className="w-8 h-8 rounded-lg border border-[#E4E7EC] bg-white text-[#475467] flex items-center justify-center disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#F8FAFC] cursor-pointer transition-colors"
                          aria-label="Trang trước"
                        >
                          <span className="material-symbols-outlined text-[18px]">chevron_left</span>
                        </button>
                        {Array.from({ length: totalPages }).map((_, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setCurrentPage(idx + 1)}
                            className={`w-8 h-8 rounded-lg text-[12.5px] font-bold tabular-nums cursor-pointer transition-colors ${
                              currentPage === idx + 1
                                ? 'bg-[#9E2A32] text-white shadow-2xs'
                                : 'border border-[#E4E7EC] bg-white text-[#344054] hover:bg-[#F8FAFC]'
                            }`}
                          >
                            {idx + 1}
                          </button>
                        ))}
                        <button
                          type="button"
                          disabled={currentPage === totalPages}
                          onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
                          className="w-8 h-8 rounded-lg border border-[#E4E7EC] bg-white text-[#475467] flex items-center justify-center disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#F8FAFC] cursor-pointer transition-colors"
                          aria-label="Trang sau"
                        >
                          <span className="material-symbols-outlined text-[18px]">chevron_right</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
