import React from 'react';
import LatencyStreamChart from '../charts/LatencyStreamChart';
import { SERVICES_DATA } from '../adminMockData';

export default function AdminServicesTab({
  setServiceDetailData,
  handleRefreshServices,
  actuatorHealth = { status: 'UNKNOWN', latencyMs: null, checkedAt: null }
}) {
  const isHealthy = String(actuatorHealth?.status || '').toUpperCase() === 'UP';
  const isDown = String(actuatorHealth?.status || '').toUpperCase() === 'DOWN';
  return (
      <section id="paneServices" className="space-y-6">
        {/* Heading */}
        <div>
          <h1 className="text-2xl font-bold text-[#101828] tracking-tight">Giám sát Microservices</h1>
          <p className="text-sm text-[#475467] mt-1">
            Giám sát độ trễ thời gian thực, tài nguyên máy chủ và tình trạng sẵn sàng của 6 dịch vụ cốt lõi.
          </p>
        </div>

        {/* Status Header Bar */}
        <div className="bg-white rounded-2xl border border-[#EAECF0] p-4 flex items-center justify-between gap-4 shadow-xs">
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`w-2.5 h-2.5 rounded-full ${isHealthy ? 'bg-emerald-500' : isDown ? 'bg-rose-500' : 'bg-amber-500'}`}></span>
            <span className="text-sm font-bold text-[#101828]">
              {isHealthy
                ? 'API Gateway Actuator Đang Hoạt Động'
                : isDown
                ? 'Không Thể Kết Nối API Gateway (/actuator/health)'
                : 'Trạng Thái Cụm Microservices'}
            </span>
            <span className={`badge font-mono text-xs font-bold px-2 py-0.5 ${isHealthy ? 'badge-green' : isDown ? 'badge-red' : 'badge-amber'}`}>
              {actuatorHealth?.status || 'UNKNOWN'}
            </span>
            <span className="text-xs text-[#475467] hidden sm:inline">
              • Giám sát độ trễ viễn trắc qua Spring Boot Actuator{actuatorHealth?.latencyMs !== null ? ` (${actuatorHealth.latencyMs}ms${actuatorHealth?.checkedAt ? ` lúc ${actuatorHealth.checkedAt}` : ''})` : ''}
            </span>
          </div>
          <button
            onClick={handleRefreshServices}
            className="tactile-btn px-4 py-2 rounded-xl border border-[#EAECF0] bg-white hover:bg-[#F7F7F9] text-xs font-semibold flex items-center gap-1.5 shadow-2xs cursor-pointer"
          >
            <span className="material-symbols-outlined text-sm text-[#D92D20]">refresh</span>
            <span>Làm mới dữ liệu</span>
          </button>
        </div>

        {/* Real-time Latency Stream Chart */}
        <div className="bg-white rounded-2xl border border-[#EAECF0] p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <span className={`w-2.5 h-2.5 rounded-full ${isHealthy ? 'bg-emerald-500' : isDown ? 'bg-rose-500' : 'bg-amber-500'}`}></span>
                <h3 className="font-bold text-base text-[#101828]">Dòng Dữ Liệu Độ Trễ Thời Gian Thực (Latency Stream - ms)</h3>
              </div>
              <p className="text-xs text-[#475467] mt-0.5">Giám sát độ trễ phản hồi P99 theo thời gian thực (cập nhật chu kỳ 2 giây) của 4 dịch vụ trọng yếu.</p>
            </div>
            <span className="font-mono text-xs text-emerald-600 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg font-bold">
              STREAM: CONNECTED
            </span>
          </div>

          <div className="h-64 sm:h-72 relative w-full">
            <LatencyStreamChart />
          </div>

          <div className="flex items-center justify-center gap-6 pt-2 text-xs text-[#475467] border-t border-[#F2F4F7] flex-wrap">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-[#D92D20]"></span>
              <span>Auth Service</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-blue-500"></span>
              <span>Course Service</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-emerald-500"></span>
              <span>Enrollment Service</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-amber-500"></span>
              <span>Notification Service</span>
            </div>
          </div>
        </div>

        {/* 6 Microservices Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {SERVICES_DATA.map((srv, idx) => (
            <div
              key={idx}
              onClick={() => setServiceDetailData(srv)}
              className="bg-white rounded-2xl border border-[#EAECF0] p-5 shadow-xs space-y-3 cursor-pointer hover:border-[#D0D5DD] hover:shadow-sm transition-all"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                  <span className="font-bold text-sm text-[#101828]">{srv.name}</span>
                </div>
                <span className="badge badge-green font-mono text-[10px]">{srv.status}</span>
              </div>
              <p className="text-xs text-[#475467] font-mono">{srv.serviceKey} {srv.port}</p>
              <div className="grid grid-cols-2 gap-2 text-xs font-mono pt-2 border-t border-[#F2F4F7]">
                <div>
                  <span className="text-[#98A2B3] text-[10px] font-sans">ĐỘ TRỄ P99</span>
                  <div className="font-bold text-emerald-600">{srv.latency}</div>
                </div>
                <div>
                  <span className="text-[#98A2B3] text-[10px] font-sans">TẦNG SUẤT</span>
                  <div className="font-bold text-[#101828]">{srv.reqCount}</div>
                </div>
                <div>
                  <span className="text-[#98A2B3] text-[10px] font-sans">CPU / RAM</span>
                  <div className="font-bold text-[#101828]">{srv.resources}</div>
                </div>
                <div>
                  <span className="text-[#98A2B3] text-[10px] font-sans">THREAD POOL</span>
                  <div className="font-bold text-blue-600">{srv.threadPool}</div>
                </div>
              </div>
              <div className="pt-2 text-xs text-[#D92D20] font-medium flex items-center gap-1 hover:underline">
                <span>Xem chi tiết Actuator &amp; Logs</span>
                <span className="material-symbols-outlined text-xs">arrow_forward</span>
              </div>
            </div>
          ))}
        </div>
      </section>
  );
}
