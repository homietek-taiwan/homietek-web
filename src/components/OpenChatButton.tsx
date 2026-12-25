'use client';

export default function OpenChatButton({
  label = '立即開啟 AI 客服對話',
  className = '',
}: {
  label?: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event('homietek:open-chat'))}
      className={
        className ||
        'inline-flex items-center justify-center gap-2 bg-gradient-to-r from-primary to-secondary text-white font-bold px-8 py-4 rounded-xl shadow-lg shadow-primary/25 hover:opacity-95 hover:-translate-y-0.5 transition-all cursor-pointer'
      }
    >
      <span className="material-symbols-outlined text-xl">smart_toy</span>
      <span>{label}</span>
    </button>
  );
}
