import React, { useState, useMemo } from 'react';

export default function ServiceDetailModal({ isOpen, service, onClose, onRestart, onClearCache }) {
  const [activeTab, setActiveTab] = useState('telemetry'); // 'telemetry' | 'logs' | 'env'
  const [logFilter, setLogFilter] = useState('ALL'); // 'ALL' | 'INFO' | 'WARN' | 'ERROR'
  const [isRestarting, setIsRestarting] = useState(false);
  const [cacheCleared, setCacheCleared] = useState(false);
  const [copiedLog, setCopiedLog] = useState(false);

  const isUp = String(service?.status || '').toUpperCase() === 'UP';
  const healthProbePath = service?.serviceKey === 'recommendation-service' ? '/health' : '/actuator/health';

  const logsData = useMemo(() => {
    if (!service) return [];
    const nowTime = new Date().toLocaleTimeString('vi-VN', { hour12: false });
    const rows = [
      {
        id: 1,
        time: nowTime,
        level: isUp ? 'INFO' : 'ERROR',
        logger: 'GatewayServicesSummaryController',
        message: `HTTP GET http://localhost:${service.port || '8080'}${healthProbePath} -> status=${service.status || 'DOWN'} (latency=${service.latencyMs ?? 0}ms)`
      },
      {
        id: 2,
        time: nowTime,
        level: 'INFO',
        logger: 'ServiceMetadata',
        message: `serviceKey=${service.serviceKey || 'unknown'}, role=${service.optional ? 'optional-ai' : 'core'}, stack=${service.stack || 'N/A'}`
      }
    ];
    if (service.error) {
      rows.push({
        id: 3,
        time: nowTime,
        level: 'WARN',
        logger: 'ProbeDiagnostics',
        message: String(service.error)
      });
    }
    return rows;
  }, [service, isUp, healthProbePath]);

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
                <span className={`badge text-[10px] ${isUp ? 'badge-green' : 'badge-red'}`}>
                  {isUp ? 'UP (ONLINE)' : `${service.status || 'DOWN'}`}
                </span>
                <span className="text-xs text-[#667085] font-mono">
                  {service.serviceKey || 'srv-node'} • :{service.port || '8080'}
                </span>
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
              <div className={`p-3.5 rounded-xl border flex items-center justify-between ${
                isUp ? 'bg-emerald-50/70 border-emerald-200' : 'bg-rose-50/70 border-rose-200'
              }`}>
                <div className="flex items-center gap-2.5">
                  <span className={`w-3 h-3 rounded-full ${isUp ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`}></span>
                  <div>
                    <span className={`font-bold text-xs block ${isUp ? 'text-emerald-900' : 'text-rose-900'}`}>
                      Trạng thái Probe: {service.status || 'DOWN'}
                    </span>
                    <span className={`text-[11px] ${isUp ? 'text-emerald-700' : 'text-rose-700'}`}>
                      {isUp
                        ? `Endpoint ${healthProbePath} phản hồi hợp lệ qua API Gateway.`
                        : `Dịch vụ chưa sẵn sàng hoặc không thể kết nối tới cổng ${service.port || '--'}.`}
                    </span>
                  </div>
                </div>
                <span className={`text-[11px] font-mono font-semibold px-2 py-0.5 rounded ${
                  isUp ? 'text-emerald-800 bg-emerald-100/80' : 'text-rose-800 bg-rose-100/80'
                }`}>
                  {service.latencyMs ?? 0}ms
                </span>
              </div>

              {/* Real Probe Metric Cards */}
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl border border-[#EAECF0] bg-slate-50/50 space-y-1">
                  <div className="text-[11px] text-[#667085] flex items-center justify-between">
                    <span>Độ trễ HTTP Probe</span>
                    <span className="material-symbols-outlined text-sm text-emerald-600">timer</span>
                  </div>
                  <strong className={`font-bold font-mono text-base block ${isUp ? 'text-emerald-700' : 'text-rose-600'}`}>
                    {service.latencyMs ?? 0}ms
                  </strong>
                  <p className="text-[10px] text-[#667085]">Đo từ Gateway tới localhost:{service.port || '--'}</p>
                </div>

                <div className="p-3.5 rounded-xl border border-[#EAECF0] bg-slate-50/50 space-y-1">
                  <div className="text-[11px] text-[#667085] flex items-center justify-between">
                    <span>Cổng lắng nghe (Port)</span>
                    <span className="material-symbols-outlined text-sm text-blue-600">lan</span>
                  </div>
                  <strong className="text-[#101828] font-bold font-mono text-base block">:{service.port || '--'}</strong>
                  <p className="text-[10px] text-[#667085]">Health check: {healthProbePath}</p>
                </div>
              </div>

              {/* Endpoint Probe Info Table */}
              <div className="space-y-2">
                <span className="font-bold text-xs text-[#101828] block">Thông tin Kiểm tra Sức khỏe</span>
                <div className="border border-[#EAECF0] rounded-xl overflow-hidden">
                  <table className="w-full text-left text-xs font-mono">
                    <thead className="bg-[#F8F9FC] border-b border-[#EAECF0] text-[#475467] font-medium font-sans">
                      <tr>
                        <th className="py-2 px-3">Endpoint</th>
                        <th className="py-2 px-3">Loại dịch vụ</th>
                        <th className="py-2 px-3">Trạng thái</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F2F4F7]">
                      <tr>
                        <td className="py-2 px-3 font-semibold text-blue-700">{healthProbePath}</td>
                        <td className="py-2 px-3 font-sans text-[#475467]">{service.optional ? 'Optional AI Service' : 'Core Microservice'}</td>
                        <td className="py-2 px-3">
                          <span className={`badge text-[10px] ${isUp ? 'badge-green' : 'badge-red'}`}>{service.status || 'DOWN'}</span>
                        </td>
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
                <span className="text-[11px] text-[#667085] font-medium block">Thông Tin Dịch Vụ (Local / Gateway)</span>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-[#98A2B3] text-[10px] block">Service Key:</span>
                    <strong className="text-[#101828] font-mono">{service.serviceKey || '--'}</strong>
                  </div>
                  <div>
                    <span className="text-[#98A2B3] text-[10px] block">Local Endpoint:</span>
                    <strong className="text-[#101828] font-mono">http://localhost:{service.port || '--'}</strong>
                  </div>
                </div>
              </div>

              <div className="p-3 rounded-xl border border-[#EAECF0] space-y-1">
                <span className="text-[11px] text-[#667085] font-medium block">Công nghệ &amp; Thư viện chính</span>
                <p className="text-xs text-[#344054] font-mono">
                  {service.stack || '--'}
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
