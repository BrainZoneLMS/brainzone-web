import React, { useState, useMemo } from 'react';

export default function ServiceDetailModal({ isOpen, service, onClose, onRestart, onClearCache }) {
  const [activeTab, setActiveTab] = useState('telemetry'); // 'telemetry' | 'logs' | 'env'
  const [logFilter, setLogFilter] = useState('ALL'); // 'ALL' | 'INFO' | 'WARN' | 'ERROR'
  const [isRestarting, setIsRestarting] = useState(false);
  const [cacheCleared, setCacheCleared] = useState(false);
  const [copiedLog, setCopiedLog] = useState(false);

  // Generate realistic logs based on service
  const logsData = useMemo(() => {
    const sName = service?.name || 'Microservice';
    const sPort = service?.port?.replace(':', '') || '8080';
    return [
      { id: 1, time: '11:28:40.102', level: 'INFO', logger: 'c.b.lms.ServiceApplication', message: `Spring Boot 3.2.4 started application on port ${sPort} (JVM running for 142.4h)` },
      { id: 2, time: '11:28:42.310', level: 'INFO', logger: 'o.s.b.w.e.t.TomcatWebServer', message: `Tomcat initialized with port(s): ${sPort} (http) [maxThreads: 200, minSpare: 20]` },
      { id: 3, time: '11:29:10.518', level: 'INFO', logger: 'c.z.h.HikariDataSource', message: `HikariPool-1 - Starting... Database PostgreSQL connection pool established [size: 30]` },
      { id: 4, time: '11:29:15.890', level: 'INFO', logger: 'o.a.k.c.c.ConsumerConfig', message: `Kafka consumer group 'lms-${sName.toLowerCase()}-v1' assigned partitions [0, 1, 2]` },
      { id: 5, time: '11:30:02.140', level: 'DEBUG', logger: 'c.b.security.JwtAuthFilter', message: `Token validation successful for user: u-4 [ROLE_ADMIN], cache hit: Redis` },
      { id: 6, time: '11:31:45.620', level: 'INFO', logger: 'c.b.metrics.ActuatorEndpoint', message: `Health check probe executed from K8s kubelet: status=UP, diskSpace=142GB free` },
      { id: 7, time: '11:32:18.405', level: 'WARN', logger: 'o.s.w.s.m.m.a.ExceptionHandler', message: `Slow query alert: SELECT * FROM courses WHERE status = 'PUBLISHED' completed in 42ms (threshold: 30ms)` },
      { id: 8, time: '11:33:04.912', level: 'INFO', logger: 'c.b.events.EventPublisher', message: `Published domain event: 'CourseStatusChangedEvent' to topic 'brainzone.course.events'` },
      { id: 9, time: '11:34:21.050', level: 'DEBUG', logger: 'io.lettuce.core.RedisClient', message: `Redis connection keep-alive heartbeat: ping-pong latency 1.1ms` },
      { id: 10, time: '11:35:00.001', level: 'INFO', logger: 'c.b.scheduler.CleanupJob', message: `Scheduled ephemeral cache eviction completed: 0 expired keys purged` }
    ];
  }, [service]);

  if (!isOpen || !service) return null;

  const filteredLogs = logsData.filter((l) => {
    if (logFilter === 'ALL') return true;
    return l.level === logFilter;
  });

  const handleRestart = () => {
    setIsRestarting(true);
    if (onRestart) onRestart(service.name);
    setTimeout(() => {
      setIsRestarting(false);
    }, 2000);
  };

  const handleClear = () => {
    setCacheCleared(true);
    if (onClearCache) onClearCache(service.name);
    setTimeout(() => {
      setCacheCleared(false);
    }, 3000);
  };

  const handleCopyLogs = () => {
    const text = filteredLogs.map(l => `[${l.time}] [${l.level}] [${l.logger}] ${l.message}`).join('\n');
    navigator.clipboard?.writeText(text);
    setCopiedLog(true);
    setTimeout(() => setCopiedLog(false), 2000);
  };

  return (
    <div className="lms-modal fixed inset-0 z-[100] modal-backdrop flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-[#EAECF0] shadow-2xl w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden animate-pop-in">
        
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-[#EAECF0] flex items-center justify-between bg-[#F8F9FC]">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-xl">dns</span>
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="badge badge-green text-[10px]">UP (100% HEALTHY)</span>
                <span className="text-xs text-[#667085] font-mono">{service.serviceKey || 'srv-node'} • {service.port || ':8080'}</span>
              </div>
              <h3 className="font-bold text-base text-[#101828] truncate mt-0.5">{service.name}</h3>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-[#667085] hover:text-[#101828] p-1.5 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-xl">close</span>
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center gap-1 px-4 sm:px-6 pt-3 border-b border-[#EAECF0] bg-white">
          <button
            onClick={() => setActiveTab('telemetry')}
            className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'telemetry'
                ? 'border-[#D92D20] text-[#D92D20]'
                : 'border-transparent text-[#667085] hover:text-[#101828]'
            }`}
          >
            <span className="material-symbols-outlined text-base">monitoring</span>
            <span>Chỉ Số Actuator</span>
          </button>
          <button
            onClick={() => setActiveTab('logs')}
            className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'logs'
                ? 'border-[#D92D20] text-[#D92D20]'
                : 'border-transparent text-[#667085] hover:text-[#101828]'
            }`}
          >
            <span className="material-symbols-outlined text-base">terminal</span>
            <span>Nhật Ký Terminal (Logs)</span>
          </button>
          <button
            onClick={() => setActiveTab('env')}
            className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'env'
                ? 'border-[#D92D20] text-[#D92D20]'
                : 'border-transparent text-[#667085] hover:text-[#101828]'
            }`}
          >
            <span className="material-symbols-outlined text-base">settings_ethernet</span>
            <span>Cấu Hình &amp; Hạ Tầng</span>
          </button>
        </div>

        {/* Body Content */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-4 text-xs flex-1">
          
          {activeTab === 'telemetry' && (
            <div className="space-y-4">
              {/* Quick Health Status */}
              <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="w-3 h-3 rounded-full bg-emerald-500 animate-pulse"></span>
                  <div>
                    <span className="font-bold text-xs text-emerald-900 block">Spring Boot Actuator: UP</span>
                    <span className="text-[11px] text-emerald-700">Tất cả sub-components (Database, Redis, DiskSpace, Liveness/Readiness) đều phản hồi 200 OK.</span>
                  </div>
                </div>
                <span className="text-[11px] font-mono font-semibold text-emerald-800 bg-emerald-100/80 px-2 py-0.5 rounded">
                  P99: {service.latency || '14ms'}
                </span>
              </div>

              {/* 4 Metric Cards */}
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl border border-[#EAECF0] bg-slate-50/50 space-y-1">
                  <div className="text-[11px] text-[#667085] flex items-center justify-between">
                    <span>Độ Trễ P99 / P95 / P50</span>
                    <span className="material-symbols-outlined text-sm text-emerald-600">timer</span>
                  </div>
                  <strong className="text-emerald-700 font-bold font-mono text-base block">{service.latency || '14ms'}</strong>
                  <p className="text-[10px] text-[#667085]">P95: 11ms • P50: 6ms</p>
                </div>

                <div className="p-3.5 rounded-xl border border-[#EAECF0] bg-slate-50/50 space-y-1">
                  <div className="text-[11px] text-[#667085] flex items-center justify-between">
                    <span>Bộ Nhớ JVM Heap / Non-Heap</span>
                    <span className="material-symbols-outlined text-sm text-blue-600">memory</span>
                  </div>
                  <strong className="text-[#101828] font-bold font-mono text-base block">{service.resources || '18% / 512MB'}</strong>
                  <p className="text-[10px] text-[#667085]">Max Heap Limit: 2,048MB (G1GC)</p>
                </div>

                <div className="p-3.5 rounded-xl border border-[#EAECF0] bg-slate-50/50 space-y-1">
                  <div className="text-[11px] text-[#667085] flex items-center justify-between">
                    <span>Tomcat Thread Pool</span>
                    <span className="material-symbols-outlined text-sm text-amber-600">account_tree</span>
                  </div>
                  <strong className="text-[#101828] font-bold font-mono text-base block">{service.threadPool || '24 / 200 luồng'}</strong>
                  <p className="text-[10px] text-[#667085]">Active: 24 • Idle: 176 • Queued: 0</p>
                </div>

                <div className="p-3.5 rounded-xl border border-[#EAECF0] bg-slate-50/50 space-y-1">
                  <div className="text-[11px] text-[#667085] flex items-center justify-between">
                    <span>HikariCP Database Pool</span>
                    <span className="material-symbols-outlined text-sm text-indigo-600">database</span>
                  </div>
                  <strong className="text-[#101828] font-bold font-mono text-base block">{service.dbPool || '12 / 30 kết nối'}</strong>
                  <p className="text-[10px] text-[#667085]">Active: 12 • Idle: 18 • Wait Time: 0.2ms</p>
                </div>
              </div>

              {/* Endpoint Telemetry Table */}
              <div className="space-y-2">
                <span className="font-bold text-xs text-[#101828] block">Actuator Endpoints Sẵn Sàng</span>
                <div className="border border-[#EAECF0] rounded-xl overflow-hidden">
                  <table className="w-full text-left text-xs font-mono">
                    <thead className="bg-[#F8F9FC] border-b border-[#EAECF0] text-[#475467] font-medium font-sans">
                      <tr>
                        <th className="py-2 px-3">Path</th>
                        <th className="py-2 px-3">Mô tả</th>
                        <th className="py-2 px-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F2F4F7]">
                      <tr>
                        <td className="py-2 px-3 font-semibold text-blue-700">/actuator/health</td>
                        <td className="py-2 px-3 font-sans text-[#475467]">Liveness &amp; Readiness Probes</td>
                        <td className="py-2 px-3"><span className="badge badge-green text-[10px]">UP 200</span></td>
                      </tr>
                      <tr>
                        <td className="py-2 px-3 font-semibold text-blue-700">/actuator/metrics</td>
                        <td className="py-2 px-3 font-sans text-[#475467]">Micrometer Prometheus Metrics</td>
                        <td className="py-2 px-3"><span className="badge badge-green text-[10px]">ACTIVE</span></td>
                      </tr>
                      <tr>
                        <td className="py-2 px-3 font-semibold text-blue-700">/actuator/prometheus</td>
                        <td className="py-2 px-3 font-sans text-[#475467]">Scrape target cho Prometheus Server</td>
                        <td className="py-2 px-3"><span className="badge badge-green text-[10px]">READY</span></td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'logs' && (
            <div className="space-y-3">
              {/* Filter and Toolbar */}
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-1.5">
                  {['ALL', 'INFO', 'WARN', 'ERROR'].map((lvl) => (
                    <button
                      key={lvl}
                      onClick={() => setLogFilter(lvl)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                        logFilter === lvl
                          ? 'bg-[#101828] text-white'
                          : 'bg-slate-100 text-[#475467] hover:bg-slate-200'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={handleCopyLogs}
                    className="px-2.5 py-1 rounded-md border border-[#D0D5DD] bg-white text-[#344054] text-[11px] font-medium hover:bg-slate-50 flex items-center gap-1 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-sm">content_copy</span>
                    <span>{copiedLog ? 'Đã sao chép' : 'Sao chép'}</span>
                  </button>
                  <span className="text-[11px] text-[#667085] font-mono">
                    {filteredLogs.length} dòng
                  </span>
                </div>
              </div>

              {/* Terminal Box */}
              <div className="bg-[#0E1424] text-slate-200 rounded-xl p-3.5 font-mono text-[11px] leading-relaxed max-h-72 overflow-y-auto space-y-1.5 border border-slate-800 shadow-inner">
                {filteredLogs.map((log) => (
                  <div key={log.id} className="flex items-start gap-2 hover:bg-white/5 p-0.5 rounded">
                    <span className="text-slate-500 shrink-0 select-none">[{log.time}]</span>
                    <span className={`shrink-0 font-bold px-1 rounded text-[10px] select-none ${
                      log.level === 'INFO' ? 'bg-emerald-950 text-emerald-400 border border-emerald-800' :
                      log.level === 'WARN' ? 'bg-amber-950 text-amber-400 border border-amber-800' :
                      log.level === 'ERROR' ? 'bg-rose-950 text-rose-400 border border-rose-800' :
                      'bg-slate-800 text-slate-300'
                    }`}>
                      {log.level}
                    </span>
                    <span className="text-sky-300 shrink-0 truncate max-w-[160px]" title={log.logger}>
                      {log.logger}:
                    </span>
                    <span className="text-slate-200 flex-1 break-all">
                      {log.message}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'env' && (
            <div className="space-y-3">
              <div className="p-3 rounded-xl border border-[#EAECF0] space-y-2">
                <span className="text-[11px] text-[#667085] font-medium block">Thông Tin Cụm Triển Khai</span>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-[#98A2B3] text-[10px] block">Cluster:</span>
                    <strong className="text-[#101828] font-mono">PROD-VN01 (Bare-Metal)</strong>
                  </div>
                  <div>
                    <span className="text-[#98A2B3] text-[10px] block">Namespace:</span>
                    <strong className="text-[#101828] font-mono">brainzone-production</strong>
                  </div>
                  <div>
                    <span className="text-[#98A2B3] text-[10px] block">K8s Pod IP:</span>
                    <strong className="text-[#101828] font-mono">10.244.3.18</strong>
                  </div>
                  <div>
                    <span className="text-[#98A2B3] text-[10px] block">Docker Image:</span>
                    <strong className="text-[#101828] font-mono">registry.brainzone.vn/{service.serviceKey || 'srv'}:v2.4.0</strong>
                  </div>
                </div>
              </div>

              <div className="p-3 rounded-xl border border-[#EAECF0] space-y-1">
                <span className="text-[11px] text-[#667085] font-medium block">Công nghệ &amp; Thư viện chính</span>
                <p className="text-xs text-[#344054] font-mono">
                  {service.stack || 'Spring Boot 3.2.4, Java 21 LTS, Spring Security, Redis JWT, PostgreSQL 16'}
                </p>
              </div>
            </div>
          )}

          {/* Quick Action Buttons */}
          <div className="pt-2 border-t border-[#EAECF0] flex flex-col sm:flex-row items-center gap-2.5">
            <button
              onClick={handleClear}
              className={`flex-1 w-full py-2.5 px-3 rounded-xl border font-medium text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                cacheCleared
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                  : 'border-[#D0D5DD] bg-white hover:bg-slate-50 text-[#344054]'
              }`}
            >
              <span className="material-symbols-outlined text-base">
                {cacheCleared ? 'check_circle' : 'cleaning_services'}
              </span>
              <span>{cacheCleared ? 'Đã xóa 100% Cache Redis' : 'Xóa bộ đệm Cache (Redis)'}</span>
            </button>

            <button
              onClick={handleRestart}
              disabled={isRestarting}
              className={`flex-1 w-full py-2.5 px-3 rounded-xl border font-medium text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                isRestarting
                  ? 'border-amber-300 bg-amber-50 text-amber-700'
                  : 'border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700'
              }`}
            >
              <span className={`material-symbols-outlined text-base ${isRestarting ? 'animate-spin' : ''}`}>
                restart_alt
              </span>
              <span>{isRestarting ? 'Đang khởi động lại Pod...' : 'Khởi động lại Pod (K8s)'}</span>
            </button>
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
