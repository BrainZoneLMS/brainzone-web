import React from 'react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('[ErrorBoundary caught error]:', error, errorInfo);
    this.setState({ error, errorInfo });
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-[#101828]">
          <div className="bg-white rounded-2xl border border-rose-200 p-8 max-w-2xl w-full shadow-lg space-y-4">
            <div className="flex items-center gap-3 text-[#D92D20]">
              <span className="material-symbols-outlined text-3xl">error</span>
              <h2 className="text-xl font-bold">Đã xảy ra sự cố hiển thị</h2>
            </div>
            <p className="text-sm text-[#475467]">
              Trang web gặp lỗi trong quá trình kết xuất giao diện:
            </p>
            <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 font-mono text-xs text-rose-800 overflow-x-auto whitespace-pre-wrap max-h-60">
              {this.state.error?.toString()}
              {'\n\n'}
              {this.state.errorInfo?.componentStack}
            </div>
            <div className="flex gap-3 pt-2">
              <button
                onClick={() => {
                  this.setState({ hasError: false, error: null, errorInfo: null });
                  window.location.reload();
                }}
                className="px-4 py-2 bg-[#D92D20] text-white text-xs font-semibold rounded-lg hover:bg-[#B42318] cursor-pointer"
              >
                Tải lại trang
              </button>
              <button
                onClick={() => {
                  this.setState({ hasError: false, error: null, errorInfo: null });
                  window.location.href = '/';
                }}
                className="px-4 py-2 bg-slate-100 text-[#344054] text-xs font-semibold rounded-lg hover:bg-slate-200 cursor-pointer"
              >
                Về trang chủ
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
