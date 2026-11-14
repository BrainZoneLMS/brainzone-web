import React, { useState, useMemo, useEffect } from 'react';

export default function CategoryDetailModal({ isOpen, category, onClose, onToggleHide, onOpenEdit }) {
  const [newTopic, setNewTopic] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const title = category?.name || category?.title || 'Chi Tiết Danh Mục';
  const isHidden = category?.status === 'HIDDEN';

  // Dynamic default topics based on category
  const defaultTopics = useMemo(() => {
    const lower = (title || '').toLowerCase();
    if (lower.includes('backend')) {
      return ['Spring Boot 3', 'Kafka Event Streaming', 'PostgreSQL', 'Microservices', 'Clean Architecture', 'Redis Caching'];
    }
    if (lower.includes('devops') || lower.includes('cloud')) {
      return ['Docker Container', 'Kubernetes Helm', 'CI/CD GitHub Actions', 'ArgoCD GitOps', 'Terraform IaC', 'Prometheus'];
    }
    if (lower.includes('di động') || lower.includes('mobile')) {
      return ['Flutter BLoC', 'Dart 3 OOP', 'React Native CLI', 'iOS Swift', 'Android Kotlin', 'Clean Architecture'];
    }
    if (lower.includes('ai') || lower.includes('trí tuệ') || lower.includes('data')) {
      return ['PyTorch 2.0', 'Large Language Models (LLM)', 'RAG Architecture', 'LangChain Agents', 'Vector Database'];
    }
    return ['Kiến trúc phần mềm', 'Phân tích thiết kế', 'Thực hành dự án', 'Clean Code', 'Performance Tuning'];
  }, [title]);

  const [topics, setTopics] = useState(defaultTopics);

  useEffect(() => {
    setTopics(defaultTopics);
  }, [defaultTopics]);

  // Dynamic sample courses based on category
  const courses = useMemo(() => {
    const lower = (title || '').toLowerCase();
    if (lower.includes('backend')) {
      return [
        { id: 1, name: 'Thiết Kế Kiến Trúc Microservices Chịu Tải Cao', instructor: 'TS. Nguyễn Nam', students: '1,420', status: 'PUBLISHED', rating: '4.9' },
        { id: 2, name: 'Lập Trình Web Backend Chuyên Sâu với Spring Boot 3 & Security', instructor: 'ThS. Trần Hoàng', students: '890', status: 'PUBLISHED', rating: '4.85' },
        { id: 3, name: 'Event-Driven Architecture & Transactional Outbox với Kafka', instructor: 'KS. Lê Tuấn', students: '620', status: 'PUBLISHED', rating: '4.95' },
        { id: 4, name: 'Tối Ưu Hóa Cơ Sở Dữ Liệu PostgreSQL Cho Hệ Thống Hàng Triệu Record', instructor: 'KS. Hoàng Minh', students: '540', status: 'PUBLISHED', rating: '4.8' }
      ];
    }
    if (lower.includes('devops') || lower.includes('cloud')) {
      return [
        { id: 1, name: 'Cloud-Native DevOps & CI/CD Pipeline với Docker', instructor: 'KS. Lê Minh Đức', students: '980', status: 'PUBLISHED', rating: '4.9' },
        { id: 2, name: 'Quản Trị Cụm Kubernetes Enterprise High-Availability Trên Bare-Metal', instructor: 'KS. Vũ Hoàng Long', students: '740', status: 'PUBLISHED', rating: '4.92' },
        { id: 3, name: 'Giám Sát Hạ Tầng & Cảnh Báo với Prometheus, Grafana & Alertmanager', instructor: 'ThS. Nguyễn Bách', students: '510', status: 'PUBLISHED', rating: '4.85' },
        { id: 4, name: 'Tự Động Hóa Hạ Tầng Cloud AWS với Terraform & GitOps ArgoCD', instructor: 'KS. Đỗ Quang', students: '430', status: 'PUBLISHED', rating: '4.78' }
      ];
    }
    if (lower.includes('di động') || lower.includes('mobile')) {
      return [
        { id: 1, name: 'Lập Trình Flutter & Dart Đa Nền Tảng Từ Cơ Bản Đến Nâng Cao', instructor: 'KS. Đặng Quốc Bảo', students: '1,120', status: 'PUBLISHED', rating: '4.9' },
        { id: 2, name: 'React Native Masterclass: Xây Dựng Ứng Dụng E-Commerce Thực Tế', instructor: 'ThS. Phạm Thuỳ Dung', students: '860', status: 'PUBLISHED', rating: '4.82' },
        { id: 3, name: 'Kiến Trúc Clean Architecture & BLoC Pattern Cho Ứng Dụng Flutter Lớn', instructor: 'KS. Hoàng Tuấn Anh', students: '430', status: 'PUBLISHED', rating: '4.88' }
      ];
    }
    if (lower.includes('ai') || lower.includes('trí tuệ') || lower.includes('data')) {
      return [
        { id: 1, name: 'Deep Learning & Huấn Luyện Large Language Model (LLM) Nâng Cao', instructor: 'TS. Lê Quang Huy', students: '1,650', status: 'PUBLISHED', rating: '4.95' },
        { id: 2, name: 'Xây Dựng Generative AI Agents & RAG System với LangChain & Gemini', instructor: 'ThS. Bùi Tiến Dũng', students: '1,230', status: 'PUBLISHED', rating: '4.9' },
        { id: 3, name: 'Computer Vision & Nhận Diện Hình Ảnh Thực Chiến với PyTorch', instructor: 'KS. Nguyễn Mai Lan', students: '790', status: 'PUBLISHED', rating: '4.85' }
      ];
    }
    return [
      { id: 1, name: `Lộ Trình Toàn Diện: ${title}`, instructor: 'Ban Giảng Viên BrainZone', students: '950', status: 'PUBLISHED', rating: '4.9' },
      { id: 2, name: `Kỹ Năng Nâng Cao Chuyên Sâu ${title}`, instructor: 'TS. Nguyễn Nam', students: '680', status: 'PUBLISHED', rating: '4.85' }
    ];
  }, [title]);

  if (!isOpen || !category) return null;

  const handleAddTopic = () => {
    if (!newTopic.trim()) return;
    if (!topics.includes(newTopic.trim())) {
      setTopics([...topics, newTopic.trim()]);
    }
    setNewTopic('');
  };

  const handleRemoveTopic = (index) => {
    setTopics(topics.filter((_, i) => i !== index));
  };

  const filteredCourses = courses.filter((c) =>
    c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.instructor.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="lms-modal fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-[#EAECF0] shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden animate-pop-in">
        
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-[#EAECF0] flex items-center justify-between bg-[#F8F9FC]">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-rose-50 text-[#D92D20] flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-xl">{category.icon || 'category'}</span>
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className={`badge ${isHidden ? 'badge-amber' : 'badge-green'} text-[10px]`}>
                  {isHidden ? 'Tạm ẩn' : 'Hiển thị công khai'}
                </span>
                <span className="text-xs text-[#667085] font-mono">slug: /{category.slug || 'danh-muc'}</span>
              </div>
              <h3 className="font-bold text-base text-[#101828] truncate mt-0.5">{title}</h3>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-[#667085] hover:text-[#101828] p-1.5 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-xl">close</span>
          </button>
        </div>

        {/* Body Content */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-5 text-xs">
          
          {/* Status & Quick Action Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 border border-[#EAECF0]">
            <div>
              <span className="font-semibold text-xs text-[#101828] block">Kiểm soát trạng thái xuất bản</span>
              <p className="text-[11px] text-[#667085] mt-0.5">
                {isHidden
                  ? 'Danh mục đang bị ẩn khỏi thanh điều hướng người học.'
                  : 'Danh mục đang được công khai và hiển thị trên trang chủ học viên.'}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => {
                  if (onToggleHide) onToggleHide(category.id);
                }}
                className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                  isHidden
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                    : 'border-[#D0D5DD] bg-white text-[#344054] hover:bg-slate-100'
                }`}
              >
                {isHidden ? 'Mở hiển thị công khai' : 'Tạm ẩn danh mục'}
              </button>
              <button
                onClick={() => {
                  if (onOpenEdit) onOpenEdit(category);
                }}
                className="px-3 py-1.5 rounded-lg bg-[#D92D20] hover:bg-[#B42318] text-white font-semibold text-xs shadow-xs cursor-pointer transition-colors"
              >
                Chỉnh sửa thông tin
              </button>
            </div>
          </div>

          {/* Subtopics Management */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="font-bold text-xs text-[#101828]">
                Chuyên đề con &amp; Từ khóa tìm kiếm ({topics.length})
              </span>
              <span className="text-[11px] text-[#667085]">Giúp gợi ý thuật toán cho học viên</span>
            </div>

            <div className="flex flex-wrap gap-2 mb-3">
              {topics.map((t, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 hover:bg-slate-200 text-[#344054] text-xs font-medium transition-colors"
                >
                  <span>{t}</span>
                  <button
                    onClick={() => handleRemoveTopic(idx)}
                    className="text-slate-400 hover:text-rose-600 cursor-pointer transition-colors"
                    title="Xóa chủ đề"
                  >
                    <span className="material-symbols-outlined text-xs">close</span>
                  </button>
                </span>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <input
                type="text"
                value={newTopic}
                onChange={(e) => setNewTopic(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddTopic();
                  }
                }}
                placeholder="Nhập từ khóa / chủ đề con mới rồi bấm Thêm..."
                className="flex-1 px-3 py-2 rounded-lg border border-[#EAECF0] text-xs bg-white text-[#101828] focus:border-[#D92D20] focus:ring-2 focus:ring-[#D92D20]/10 focus:outline-none placeholder-[#98A2B3]"
              />
              <button
                onClick={handleAddTopic}
                className="px-3.5 py-2 rounded-lg bg-[#101828] hover:bg-slate-800 text-white font-semibold text-xs cursor-pointer transition-colors"
              >
                Thêm chủ đề
              </button>
            </div>
          </div>

          {/* Courses List Table */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-3">
              <span className="font-bold text-xs text-[#101828]">
                Danh sách khóa học thuộc chuyên mục ({courses.length})
              </span>
              <div className="relative w-56">
                <span className="material-symbols-outlined absolute left-2.5 top-2 text-[#98A2B3] text-sm pointer-events-none">search</span>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Lọc khóa học..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-[#EAECF0] text-xs bg-white focus:outline-none focus:border-[#D92D20]"
                />
              </div>
            </div>

            <div className="border border-[#EAECF0] rounded-xl overflow-hidden shadow-xs">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F8F9FC] border-b border-[#EAECF0] text-[#475467] font-semibold">
                  <tr>
                    <th className="py-2.5 px-3">Tên Khóa Học</th>
                    <th className="py-2.5 px-3">Giảng Viên</th>
                    <th className="py-2.5 px-3">Học Viên</th>
                    <th className="py-2.5 px-3">Đánh Giá</th>
                    <th className="py-2.5 px-3 text-right">Trạng Thái</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F2F4F7] text-[#101828]">
                  {filteredCourses.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-4 text-center text-[#667085]">
                        Không tìm thấy khóa học nào phù hợp với từ khóa.
                      </td>
                    </tr>
                  ) : (
                    filteredCourses.map((c) => (
                      <tr key={c.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-2.5 px-3 font-semibold text-[#101828]">{c.name}</td>
                        <td className="py-2.5 px-3 text-[#475467]">{c.instructor}</td>
                        <td className="py-2.5 px-3 font-mono font-medium">{c.students}</td>
                        <td className="py-2.5 px-3 text-amber-600 font-semibold">{c.rating} ★</td>
                        <td className="py-2.5 px-3 text-right">
                          <span className="badge badge-green text-[10px]">Xuất bản</span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

        </div>

        {/* Footer */}
        <div className="p-4 border-t border-[#EAECF0] bg-[#F8F9FC] flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-[#D0D5DD] bg-white font-medium text-xs text-[#344054] hover:bg-slate-50 cursor-pointer transition-colors"
          >
            Đóng
          </button>
        </div>

      </div>
    </div>
  );
}
