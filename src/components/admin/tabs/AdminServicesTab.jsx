import React from 'react';
import LatencyStreamChart from '../charts/LatencyStreamChart';

export default function AdminServicesTab({
  setServiceDetailData,
  handleRefreshServices,
  actuatorHealth = { status: 'UNKNOWN', latencyMs: null, checkedAt: null },
  servicesSummary = null,
  servicesHistory = []
}) {
  const isHealthy = String(actuatorHealth?.status || '').toUpperCase() === 'UP';
  const isDown = String(actuatorHealth?.status || '').toUpperCase() === 'DOWN';
  const servicesList = Array.isArray(servicesSummary?.services) ? servicesSummary.services : [];
  const healthyCore = servicesSummary?.healthyCoreCount ?? 0;
  const totalCore = servicesSummary?.totalCoreServices ?? 0;

  return (
      <section id="paneServices" className="space-y-6">
        {/* Heading */}
        <div>
          <h1 className="text-2xl font-bold text-[#101828] tracking-tight">Giám sát Microservices</h1>
          <p className="text-sm text-[#475467] mt-1">
            Kiểm tra sức khỏe và độ trễ phản hồi trực tiếp của các dịch vụ thông qua API Gateway /actuator/services-summary.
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
                ? 'Không Thể Kết Nối API Gateway (/actuator/services-summary)'
                : 'Đang Kiểm Tra Cụm Microservices'}
            </span>
            <span className={`badge font-mono text-xs font-bold px-2 py-0.5 ${isHealthy ? 'badge-green' : isDown ? 'badge-red' : 'badge-amber'}`}>
              {servicesSummary ? `${healthyCore}/${totalCore} CORE UP` : (actuatorHealth?.status || 'UNKNOWN')}
            </span>
            <span className="text-xs text-[#475467] hidden sm:inline">
              • Probe trực tiếp qua Gateway{actuatorHealth?.latencyMs !== null ? ` (${actuatorHealth.latencyMs}ms${actuatorHealth?.checkedAt ? ` lúc ${actuatorHealth.checkedAt}` : ''})` : ''}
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
              <p className="text-xs text-[#475467] mt-0.5">Đo độ trễ phản hồi trực tiếp của toàn cụm microservices mỗi 5 giây khi mở tab giám sát.</p>
            </div>
            <span className={`font-mono text-xs border px-2.5 py-1 rounded-lg font-bold ${
              isDown
                ? 'text-rose-600 bg-rose-50 border-rose-200'
                : 'text-emerald-600 bg-emerald-50 border-emerald-200'
            }`}>
              {isDown ? 'STREAM: DISCONNECTED' : `SAMPLES: ${servicesHistory.length}`}
            </span>
          </div>

          <div className="h-64 sm:h-72 relative w-full">
            <LatencyStreamChart history={servicesHistory} />
          </div>
        </div>

        {/* Microservices Grid */}
        {servicesList.length === 0 ? (
          <div className="bg-white rounded-2xl border border-dashed border-[#D0D5DD] p-10 text-center space-y-2">
            <span className="material-symbols-outlined text-4xl text-[#98A2B3]">cloud_off</span>
            <h3 className="font-bold text-sm text-[#101828]">Chưa có dữ liệu giám sát dịch vụ</h3>
            <p className="text-xs text-[#667085] max-w-md mx-auto">
              Nhấn nút <strong>Làm mới dữ liệu</strong> ở phía trên hoặc kiểm tra lại trạng thái hoạt động của <code>lms-api-gateway</code>.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {servicesList.map((srv) => {
              const isUp = String(srv.status || '').toUpperCase() === 'UP';
              return (
                <div
                  key={srv.serviceKey || srv.name}
                  onClick={() => setServiceDetailData({
                    ...srv,
                    latency: `${srv.latencyMs ?? 0}ms`,
                    port: srv.port ? `:${srv.port}` : '--'
                  })}
                  className="bg-white rounded-2xl border border-[#EAECF0] p-5 shadow-xs space-y-3 cursor-pointer hover:border-[#D0D5DD] hover:shadow-sm transition-all"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${isUp ? 'bg-emerald-500' : 'bg-rose-500'}`}></span>
                      <span className="font-bold text-sm text-[#101828] truncate">{srv.name}</span>
                    </div>
                    <span className={`badge font-mono text-[10px] shrink-0 ${isUp ? 'badge-green' : 'badge-red'}`}>
                      {srv.status || 'DOWN'}
                    </span>
                  </div>
                  <p className="text-xs text-[#475467] font-mono">
                    {srv.serviceKey} • Cổng {srv.port || '--'}{srv.optional ? ' • Tùy chọn' : ''}
                  </p>
                  <div className="grid grid-cols-2 gap-2 text-xs font-mono pt-2 border-t border-[#F2F4F7]">
                    <div>
                      <span className="text-[#98A2B3] text-[10px] font-sans block">ĐỘ TRỄ PROBE</span>
                      <div className={`font-bold ${isUp ? 'text-emerald-600' : 'text-rose-600'}`}>
                        {srv.latencyMs ?? 0}ms
                      </div>
                    </div>
                    <div>
                      <span className="text-[#98A2B3] text-[10px] font-sans block">PHÂN LOẠI</span>
                      <div className="font-bold text-[#101828]">{srv.optional ? 'AI / Optional' : 'Core Service'}</div>
                    </div>
                    <div className="col-span-2">
                      <span className="text-[#98A2B3] text-[10px] font-sans block">CÔNG NGHỆ</span>
                      <div className="font-sans text-[11px] font-medium text-[#344054] truncate">{srv.stack || '--'}</div>
                    </div>
                  </div>
                  <div className="pt-2 text-xs text-[#D92D20] font-medium flex items-center gap-1 hover:underline">
                    <span>Xem chi tiết cấu hình &amp; probe</span>
                    <span className="material-symbols-outlined text-xs">arrow_forward</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
  );
}
