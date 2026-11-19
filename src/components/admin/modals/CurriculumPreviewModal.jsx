import React, { useState, useMemo, useEffect } from 'react';
import courseService from '../../../api/course-service';

export default function CurriculumPreviewModal({ isOpen, courseTitle, courseId, onClose }) {
  const [activeModule, setActiveModule] = useState(0);
  const [isPlayingDemo, setIsPlayingDemo] = useState(false);
  const [selectedVideo, setSelectedVideo] = useState('1.1');
  const [backendCurriculum, setBackendCurriculum] = useState(null);
  const [isLoadingCurriculum, setIsLoadingCurriculum] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setBackendCurriculum(null);
      setIsLoadingCurriculum(false);
      return;
    }

    if (courseId) {
      setIsLoadingCurriculum(true);
      courseService.getCurriculum(courseId)
        .then((res) => {
          const data = res?.data || res;
          const chapters = data?.chapters || data?.modules || (Array.isArray(data) ? data : null);
          if (Array.isArray(chapters) && chapters.length > 0) {
            setBackendCurriculum(chapters.map((chap, idx) => ({
              module: chap.title || `Phần ${idx + 1}: ${chap.name || 'Module'}`,
              duration: chap.durationText || `${chap.lessons?.length || 0} bài học`,
              lessons: (chap.lessons || []).map((les, lIdx) => ({
                id: les.id || `${idx + 1}.${lIdx + 1}`,
                title: les.title || `Bài ${idx + 1}.${lIdx + 1}`,
                duration: les.duration || '15:00',
                type: les.type || 'vod',
                status: 'verified'
              }))
            })));
          }
        })
        .catch((err) => {
          console.warn('[CurriculumPreviewModal] getCurriculum fallback:', err.message);
        })
        .finally(() => setIsLoadingCurriculum(false));
    }
  }, [isOpen, courseId]);

  const title = courseTitle || 'Đề cương chi tiết khóa học';

  // Dynamic modules tailored to the course subject
  const syllabusData = useMemo(() => {
    const lower = (courseTitle || '').toLowerCase();

    if (lower.includes('microservice') || lower.includes('kiến trúc')) {
      return [
        {
          module: 'Phần 1: Kiến trúc Domain-Driven Design & Monolith to Microservices',
          duration: '3 giờ 15 phút • 5 bài học VOD',
          lessons: [
            { id: '1.1', title: '1.1 Phân tích ranh giới nghiệp vụ (Bounded Contexts) & Aggregate Roots', duration: '28:15', type: 'vod', status: 'verified' },
            { id: '1.2', title: '1.2 Thiết lập Project Multi-module Gradle & Java 21 LTS', duration: '35:40', type: 'vod', status: 'verified' },
            { id: '1.3', title: '1.3 Chiến lược tách Database per Service & Chống Anti-Corruption Layer', duration: '42:10', type: 'vod', status: 'verified' },
            { id: '1.4', title: '1.4 Lab: Thiết kế Schema PostgreSQL và Flyway Migration', duration: '45:00', type: 'lab', status: 'verified' },
            { id: '1.5', title: '1.5 Quiz 01: Kiến thức nền tảng Bounded Context', duration: '15 phút', type: 'quiz', status: 'passed' }
          ]
        },
        {
          module: 'Phần 2: Event-Driven Architecture & Apache Kafka Event Streaming',
          duration: '4 giờ 30 phút • 6 bài học VOD',
          lessons: [
            { id: '2.1', title: '2.1 Kafka Broker, Topic, Partition & Replication Factor thực chiến', duration: '32:00', type: 'vod', status: 'verified' },
            { id: '2.2', title: '2.2 Triển khai Producer/Consumer với Spring Kafka & Avro Schema', duration: '48:30', type: 'vod', status: 'verified' },
            { id: '2.3', title: '2.3 Giải pháp Idempotency & Exactly-Once Processing Semantics', duration: '39:15', type: 'vod', status: 'verified' },
            { id: '2.4', title: '2.4 Triển khai Dead Letter Topic (DLT) xử lý tin nhắn lỗi', duration: '30:20', type: 'vod', status: 'verified' },
            { id: '2.5', title: '2.5 Lab: Tích hợp Confluent Schema Registry với Docker', duration: '55:00', type: 'lab', status: 'verified' },
            { id: '2.6', title: '2.6 Quiz 02: Streaming Data & Message Ordering trong Kafka', duration: '20 phút', type: 'quiz', status: 'passed' }
          ]
        },
        {
          module: 'Phần 3: Distributed Transactions, Saga Pattern & CQRS',
          duration: '4 giờ 10 phút • 5 bài học VOD',
          lessons: [
            { id: '3.1', title: '3.1 Hạn chế của 2-Phase Commit và Tại sao phải dùng Saga', duration: '25:40', type: 'vod', status: 'verified' },
            { id: '3.2', title: '3.2 Triển khai Saga Orchestration với State Machine', duration: '52:10', type: 'vod', status: 'verified' },
            { id: '3.3', title: '3.3 Transactional Outbox Pattern kết hợp Debezium CDC', duration: '46:00', type: 'vod', status: 'verified' },
            { id: '3.4', title: '3.4 Tách biệt Command & Query (CQRS) tối ưu hóa truy vấn Read', duration: '38:25', type: 'vod', status: 'verified' },
            { id: '3.5', title: '3.5 Lab: Thực hành Rollback giao dịch tài chính phân tán', duration: '60:00', type: 'lab', status: 'verified' }
          ]
        },
        {
          module: 'Phần 4: Bảo mật API Gateway & Triển khai Kubernetes Bare-Metal',
          duration: '3 giờ 45 phút • 5 bài học VOD',
          lessons: [
            { id: '4.1', title: '4.1 Spring Cloud Gateway: Dynamic Routing, Rate Limiting & Filter', duration: '40:15', type: 'vod', status: 'verified' },
            { id: '4.2', title: '4.2 Zero-Trust Security với OAuth2 / OpenID Connect & Keycloak', duration: '45:30', type: 'vod', status: 'verified' },
            { id: '4.3', title: '4.3 Cấu hình Circuit Breaker với Resilience4j', duration: '34:00', type: 'vod', status: 'verified' },
            { id: '4.4', title: '4.4 Dockerize các Service & Triển khai cụm K8s với Helm Chart', duration: '55:20', type: 'lab', status: 'verified' },
            { id: '4.5', title: '4.5 Thi cuối khóa & Đánh giá năng lực kiến trúc sư', duration: '45 phút', type: 'quiz', status: 'pending' }
          ]
        }
      ];
    } else if (lower.includes('devops') || lower.includes('docker') || lower.includes('cloud')) {
      return [
        {
          module: 'Phần 1: Linux Container Core, Dockerfile & Tối Ưu Image',
          duration: '3 giờ 00 phút • 4 bài học VOD',
          lessons: [
            { id: '1.1', title: '1.1 Kiến trúc Container Engine, Namespaces, Cgroups & UnionFS', duration: '30:00', type: 'vod', status: 'verified' },
            { id: '1.2', title: '1.2 Multi-stage Dockerfile: Giảm dung lượng Image từ 1.2GB về 60MB', duration: '42:15', type: 'vod', status: 'verified' },
            { id: '1.3', title: '1.3 Non-root user & Quét lỗ hổng bảo mật với Trivy', duration: '28:50', type: 'vod', status: 'verified' },
            { id: '1.4', title: '1.4 Lab: Tối ưu Dockerfile cho Node.js & Go binary', duration: '45:00', type: 'lab', status: 'verified' }
          ]
        },
        {
          module: 'Phần 2: Kubernetes Administration & Production Cluster',
          duration: '4 giờ 20 phút • 5 bài học VOD',
          lessons: [
            { id: '2.1', title: '2.1 K8s Core Components: API Server, Etcd, Controller, Kubelet', duration: '35:20', type: 'vod', status: 'verified' },
            { id: '2.2', title: '2.2 Pod Lifecycle, Deployment, StatefulSet, DaemonSet & Service Types', duration: '50:40', type: 'vod', status: 'verified' },
            { id: '2.3', title: '2.3 Ingress NGINX Controller & Tự động cấp phát chứng chỉ SSL Let\'s Encrypt', duration: '41:10', type: 'vod', status: 'verified' },
            { id: '2.4', title: '2.4 Horizontal Pod Autoscaler (HPA) theo Custom CPU/RAM metrics', duration: '38:00', type: 'vod', status: 'verified' },
            { id: '2.5', title: '2.5 Lab: Deploy hệ thống High Availability 3-Node Cluster', duration: '60:00', type: 'lab', status: 'verified' }
          ]
        },
        {
          module: 'Phần 3: CI/CD Pipeline Automation & GitOps với ArgoCD',
          duration: '3 giờ 50 phút • 4 bài học VOD',
          lessons: [
            { id: '3.1', title: '3.1 Xây dựng GitHub Actions Workflow tự động Test & Build Image', duration: '45:00', type: 'vod', status: 'verified' },
            { id: '3.2', title: '3.2 Đẩy Image lên Private Container Registry có ký số Cosign', duration: '32:15', type: 'vod', status: 'verified' },
            { id: '3.3', title: '3.3 GitOps Workflow: Quản lý manifest K8s tự động đồng bộ qua ArgoCD', duration: '48:30', type: 'vod', status: 'verified' },
            { id: '3.4', title: '3.4 Lab: Triển khai chiến lược Blue/Green và Canary Deployment', duration: '55:00', type: 'lab', status: 'verified' }
          ]
        }
      ];
    } else {
      return [
        {
          module: 'Phần 1: Giới Thiệu & Thiết Lập Môi Trường Thực Chiến',
          duration: '2 giờ 30 phút • 4 bài học VOD',
          lessons: [
            { id: '1.1', title: '1.1 Tổng quan lộ trình, cấu trúc thư mục & quy chuẩn Clean Code', duration: '22:10', type: 'vod', status: 'verified' },
            { id: '1.2', title: '1.2 Cài đặt các công cụ lập trình, SDK và môi trường container', duration: '34:40', type: 'vod', status: 'verified' },
            { id: '1.3', title: '1.3 Cấu trúc kiến trúc phân lớp (Layers Architecture)', duration: '29:15', type: 'vod', status: 'verified' },
            { id: '1.4', title: '1.4 Lab: Khởi tạo repository, git hook & linter formatting', duration: '35:00', type: 'lab', status: 'verified' }
          ]
        },
        {
          module: 'Phần 2: Xây Dựng Core Feature & Business Logic',
          duration: '4 giờ 15 phút • 5 bài học VOD',
          lessons: [
            { id: '2.1', title: '2.1 Thiết kế Data Entity & Quản lý quan hệ bảng chuẩn hóa', duration: '40:00', type: 'vod', status: 'verified' },
            { id: '2.2', title: '2.2 Xử lý Service Layer, DTO Transformation và Validation', duration: '45:30', type: 'vod', status: 'verified' },
            { id: '2.3', title: '2.3 Triển khai REST API chuẩn OpenAPI 3.0 với Swagger UI', duration: '38:20', type: 'vod', status: 'verified' },
            { id: '2.4', title: '2.4 Cơ chế xử lý ngoại lệ tập trung (Global Exception Handling)', duration: '32:00', type: 'vod', status: 'verified' },
            { id: '2.5', title: '2.5 Quiz thực hành 01: Kiểm tra tư duy thiết kế API', duration: '20 phút', type: 'quiz', status: 'passed' }
          ]
        },
        {
          module: 'Phần 3: Bảo Mật, Tối Ưu & Xuất Bản Lên Môi Trường Sản Xuất',
          duration: '3 giờ 45 phút • 4 bài học VOD',
          lessons: [
            { id: '3.1', title: '3.1 Xác thực người dùng bằng JWT, Refresh Token & Hash mật khẩu Argon2', duration: '44:15', type: 'vod', status: 'verified' },
            { id: '3.2', title: '3.2 Tối ưu hóa truy vấn CSDL, Indexing và In-Memory Cache (Redis)', duration: '41:00', type: 'vod', status: 'verified' },
            { id: '3.3', title: '3.3 Viết Unit Test và Integration Test đạt độ bao phủ coverage > 85%', duration: '50:30', type: 'vod', status: 'verified' },
            { id: '3.4', title: '3.4 Đóng gói container Docker và cấu hình Production Server', duration: '45:00', type: 'lab', status: 'verified' }
          ]
        }
      ];
    }
  }, [courseTitle]);

  if (!isOpen) return null;

  return (
    <div className="lms-modal fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-[#EAECF0] shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden animate-pop-in">
        
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-[#EAECF0] flex items-center justify-between bg-[#F8F9FC]">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-xl">menu_book</span>
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="badge badge-navy text-[10px]">ĐỀ CƯƠNG CHI TIẾT</span>
                <span className="badge badge-green text-[10px]">Đã nộp bài giảng VOD</span>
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
          
          {/* Quick Metrics Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-xl bg-slate-50 border border-[#EAECF0]">
              <span className="text-[11px] text-[#667085] block">Thời lượng khóa</span>
              <strong className="text-sm font-bold text-[#101828] mt-0.5 block">18 giờ 45 phút</strong>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-[#EAECF0]">
              <span className="text-[11px] text-[#667085] block">Số Module & Bài</span>
              <strong className="text-sm font-bold text-[#101828] mt-0.5 block">{syllabusData.length} Phần • 16 Bài</strong>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-[#EAECF0]">
              <span className="text-[11px] text-[#667085] block">Chất lượng Video</span>
              <strong className="text-sm font-bold text-emerald-700 mt-0.5 block">1080p 60fps VOD</strong>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-[#EAECF0]">
              <span className="text-[11px] text-[#667085] block">Tài liệu & Lab</span>
              <strong className="text-sm font-bold text-blue-700 mt-0.5 block">12 Git Repos</strong>
            </div>
          </div>

          {/* Interactive Video Preview Player */}
          <div className="rounded-xl border border-[#EAECF0] overflow-hidden bg-slate-900 text-white p-4 space-y-3 shadow-inner">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
                <span className="font-semibold text-slate-200">Trình Xem Thử Bài Giảng VOD (Demo Preview)</span>
              </div>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-slate-800 text-slate-300 border border-slate-700">
                HLS Stream • DRM Protected
              </span>
            </div>

            <div className="aspect-video w-full rounded-lg bg-slate-950 flex flex-col items-center justify-center relative overflow-hidden border border-slate-800 group">
              {isPlayingDemo ? (
                <div className="w-full h-full flex flex-col justify-between p-4 bg-gradient-to-t from-black/80 via-transparent to-black/40">
                  <div className="flex items-center justify-between text-xs text-white/90">
                    <span className="font-semibold">Đang phát bài: {selectedVideo}</span>
                    <span className="bg-red-600 text-[10px] px-2 py-0.5 rounded font-mono font-bold">1080p HD</span>
                  </div>
                  <div className="text-center space-y-2">
                    <div className="w-12 h-12 rounded-full bg-white/20 backdrop-blur text-white flex items-center justify-center mx-auto animate-pulse">
                      <span className="material-symbols-outlined text-2xl">graphic_eq</span>
                    </div>
                    <div className="text-sm font-medium text-slate-200">Âm thanh &amp; Hình ảnh đã qua kiểm duyệt chuẩn LMS</div>
                  </div>
                  <div className="space-y-1">
                    <div className="w-full bg-slate-700 h-1.5 rounded-full overflow-hidden">
                      <div className="bg-[#D92D20] h-full w-2/5 animate-pulse"></div>
                    </div>
                    <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                      <span>08:14</span>
                      <span>28:15</span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center p-6 space-y-3">
                  <div className="w-14 h-14 rounded-full bg-[#D92D20] text-white flex items-center justify-center mx-auto shadow-lg hover:scale-105 transition-transform cursor-pointer"
                    onClick={() => setIsPlayingDemo(true)}
                  >
                    <span className="material-symbols-outlined text-3xl ml-0.5">play_arrow</span>
                  </div>
                  <div>
                    <h5 className="font-semibold text-sm text-white">Xem Thử Trích Đoạn Video Bài Giảng Mẫu</h5>
                    <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                      Kiểm tra chất lượng video bài giảng, mic thu âm và bảng vẽ minh họa thực tế của giảng viên.
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
              <span>Đang chọn bài: <strong className="text-slate-200">{selectedVideo}</strong></span>
              <button
                onClick={() => setIsPlayingDemo(!isPlayingDemo)}
                className="text-xs text-[#EE7A73] hover:underline font-medium cursor-pointer"
              >
                {isPlayingDemo ? 'Dừng xem thử' : 'Bật phát video mẫu'}
              </button>
            </div>
          </div>

          {/* Syllabus Modules List */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-sm text-[#101828]">Chi Tiết Từng Phần Giảng Dạy</h4>
              {isLoadingCurriculum && (
                <span className="text-[11px] text-[#667085] flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-full border border-[#D92D20] border-t-transparent animate-spin"></span>
                  Đang đồng bộ đề cương từ backend...
                </span>
              )}
            </div>
            
            {(backendCurriculum && backendCurriculum.length > 0 ? backendCurriculum : syllabusData).map((sec, idx) => (
              <div
                key={idx}
                className="border border-[#EAECF0] rounded-xl overflow-hidden bg-white shadow-xs transition-all"
              >
                <div
                  onClick={() => setActiveModule(activeModule === idx ? -1 : idx)}
                  className="p-3.5 bg-slate-50/70 hover:bg-slate-100/70 transition-colors flex items-center justify-between cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="material-symbols-outlined text-base text-[#D92D20]">
                      {activeModule === idx ? 'folder_open' : 'folder'}
                    </span>
                    <span className="font-semibold text-xs text-[#101828] truncate">{sec.module}</span>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-[11px] text-[#667085] hidden sm:inline">{sec.duration}</span>
                    <span className="material-symbols-outlined text-base text-[#667085]">
                      {activeModule === idx ? 'expand_less' : 'expand_more'}
                    </span>
                  </div>
                </div>

                {activeModule === idx && (
                  <div className="divide-y divide-[#F2F4F7] p-2 bg-white">
                    {sec.lessons.map((les) => (
                      <div
                        key={les.id}
                        onClick={() => {
                          setSelectedVideo(les.id);
                          setIsPlayingDemo(true);
                        }}
                        className={`p-2.5 rounded-lg flex items-center justify-between gap-3 hover:bg-slate-50 transition-colors cursor-pointer ${
                          selectedVideo === les.id ? 'bg-red-50/60 text-[#D92D20]' : 'text-[#344054]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className={`material-symbols-outlined text-base ${
                            les.type === 'vod' ? 'text-blue-600' : les.type === 'lab' ? 'text-amber-600' : 'text-emerald-600'
                          }`}>
                            {les.type === 'vod' ? 'smart_display' : les.type === 'lab' ? 'terminal' : 'quiz'}
                          </span>
                          <span className="text-xs font-medium truncate">{les.title}</span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-[11px] text-[#667085] font-mono">{les.duration}</span>
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                            Đạt chuẩn
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

        </div>

        {/* Footer */}
        <div className="p-4 border-t border-[#EAECF0] bg-[#F8F9FC] flex items-center justify-between">
          <span className="text-xs text-[#667085]">
            Đề cương thẩm định chuẩn chất lượng giảng dạy BrainZone LMS.
          </span>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-[#D0D5DD] bg-white font-medium text-xs text-[#344054] hover:bg-slate-50 cursor-pointer transition-colors"
          >
            Đóng Đề Cương
          </button>
        </div>

      </div>
    </div>
  );
}
