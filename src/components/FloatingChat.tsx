'use client';

import { useState, useEffect, useRef } from 'react';
import { useParams } from 'next/navigation';

// ============================================================
// n8n Webhook URL（串接本地 PI Agent）
// ============================================================
// 在 n8n 建立 Workflow → Webhook 節點（POST）→ 傳給 PI Agent
// ============================================================

const N8N_WEBHOOK_URL = process.env.NEXT_PUBLIC_N8N_WEBHOOK_URL || 'https://chat.homietek-ai.com/webhook/homietek-chat';
const N8N_POLL_URL = process.env.NEXT_PUBLIC_N8N_POLL_URL || 'https://chat.homietek-ai.com/webhook/homietek-chat-poll';

// ============================================================
// 語系文本定義 (i18n)
// ============================================================
const CHAT_DICTS: Record<string, any> = {
  'zh-TW': {
    title: 'AI 智能客服',
    button: 'AI 智能客服',
    greetingTitle: '你好！我是合米科技 AI 客服',
    greetingSub: '有任何問題都可以問我喔～',
    placeholder: '輸入問題...',
    humanPlaceholder: '直接留言給專人客服...',
    error: '⚠️ 暫時無法連線到 AI 客服，請稍後再試。',
    defaultSender: '合米 AI 智能助理',
    requestHumanBtn: '等待真人回覆',
    humanModeBanner: '專人服務中・您可直接留言，專員回覆將即時顯示',
    humanRequestedAck:
      '已為您通知合米專人客服！專員將於有空時第一時間回覆您（服務時間：週一至週五 09:00–18:00）。等待期間您也可以繼續補充問題或留下聯絡方式喔 😊',
    humanAckSender: '合米科技客服 (已通知專人)',
  },
  'en': {
    title: 'AI Assistant',
    button: 'AI Assistant',
    greetingTitle: "Hello! I'm HomieTek's AI Assistant",
    greetingSub: 'Feel free to ask me anything about our solutions!',
    placeholder: 'Type a message...',
    humanPlaceholder: 'Leave a message for our specialist...',
    error: '⚠️ Unable to connect to AI Assistant. Please try again later.',
    defaultSender: 'HomieTek AI Assistant',
    requestHumanBtn: 'Talk to a Human',
    humanModeBanner: 'Human Support Active • Replies will appear here right away',
    humanRequestedAck:
      'We have notified a HomieTek specialist! Our team will reply as soon as possible (Business hours: Mon–Fri 09:00–18:00). Feel free to leave additional details or contact info while waiting.',
    humanAckSender: 'HomieTek Support (Human Requested)',
  },
  'ja': {
    title: 'AIアシスタント',
    button: 'AIアシスタント',
    greetingTitle: 'こんにちは！合米科技AIアシスタントです',
    greetingSub: 'スマートホームについて何でもご質問ください！',
    placeholder: 'メッセージを入力...',
    humanPlaceholder: '担当者へメッセージを入力...',
    error: '⚠️ 一時的にAIサポートに接続できません。後ほどお試しください。',
    defaultSender: '合米科技AIアシスタント',
    requestHumanBtn: 'スタッフに繋ぐ',
    humanModeBanner: 'スタッフ対応中・メッセージは担当者へ直接届きます',
    humanRequestedAck:
      '担当者へお繋ぎしました！確認次第すぐにご返信いたします（営業時間：月〜金 09:00–18:00）。お待ちの間に詳細やご連絡先を続けてご入力いただけます。',
    humanAckSender: '合米科技サポート (担当者呼出済)',
  },
};

// ============================================================
// 訪客身分與持久化記憶工具
// ============================================================
function getOrCreateVisitorId(): string {
  if (typeof window === 'undefined') return '#20260706-0000';
  const stored = localStorage.getItem('homietek_visitor_id');
  if (stored && stored !== '#20260706-0000') return stored;
  
  const now = new Date();
  const dateStr = now.getFullYear().toString() + 
    (now.getMonth() + 1).toString().padStart(2, '0') + 
    now.getDate().toString().padStart(2, '0');
  const randomNum = Math.floor(1000 + Math.random() * 9000);
  const newId = `#${dateStr}-${randomNum}`;
  localStorage.setItem('homietek_visitor_id', newId);
  return newId;
}

// ============================================================
// AI 客服聊天視窗
// ============================================================

interface ChatMessage {
  id?: string | number;
  role: 'user' | 'assistant';
  content: string;
  sender?: string;
}

function AIChatWindow({ isOpen, onClose, lang }: { isOpen: boolean; onClose: () => void; lang: string }) {
  const [visitorId, setVisitorId] = useState<string>('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [chatMode, setChatMode] = useState<'ai' | 'human'>('ai');
  const [requestingHuman, setRequestingHuman] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const t = CHAT_DICTS[lang] || CHAT_DICTS['zh-TW'];

  // 1. 初始化讀取訪客 ID 與本地對話紀錄
  useEffect(() => {
    const id = getOrCreateVisitorId();
    setVisitorId(id);
    if (typeof window !== 'undefined') {
      const lastActiveStr = localStorage.getItem('homietek_chat_last_active');
      const now = Date.now();
      const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
      
      if (lastActiveStr && (now - parseInt(lastActiveStr, 10)) > SEVEN_DAYS_MS) {
        localStorage.removeItem(`homietek_chat_history_${id}`);
        localStorage.setItem('homietek_chat_last_active', now.toString());
      } else {
        const savedMsg = localStorage.getItem(`homietek_chat_history_${id}`);
        if (savedMsg) {
          try { setMessages(JSON.parse(savedMsg)); } catch {}
        }
      }
    }
  }, []);

  // 1b. 接收「線上報修表單」制式提單事件：顯示於 AI 視窗、秒回制式確認並送進 n8n
  useEffect(() => {
    const handleSupportForm = async (evt: Event) => {
      const detail = (evt as CustomEvent).detail;
      if (!detail || !detail.formSummary || !detail.payload) return;
      const vid = visitorId || getOrCreateVisitorId();
      if (!visitorId) setVisitorId(vid);

      const ackMsg =
        lang === 'en'
          ? '✅ We have received your online repair ticket! Our specialist will contact you promptly during business hours (Mon–Fri 09:00–18:00). You can also send fault photos/videos via our official Instagram (@homietek).'
          : lang === 'ja'
            ? '✅ オンライン修理依頼を受け付けました！営業日（月〜金 09:00–18:00）に担当者より優先的にご連絡いたします。故障箇所の写真や動画は公式Instagram（@homietek）からもお送りいただけます。'
            : '✅ 已收到您的線上報修申請單！客服專員將於上班日（週一至週五 09:00–18:00）第一時間與您聯繫確認後續檢測與換修事宜。\n\n提醒：保固服務不含來回運費與到府收送；如需補充故障照片或影片，也可私訊官方 IG (@homietek) 並註明姓名與電話喔 😊';

      setMessages(prev => [
        ...prev,
        { id: `form_u_${Date.now()}`, role: 'user', content: detail.formSummary },
        { id: `form_ack_${Date.now()}`, role: 'assistant', content: ackMsg, sender: t.defaultSender },
      ]);

      try {
        await fetch(N8N_WEBHOOK_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json; charset=utf-8' },
          body: JSON.stringify({
            ...detail.payload,
            visitorId: vid,
            lang: lang || 'zh-TW',
          }),
        });
      } catch {
        // 若網路暫時中斷，稍後仍可由用戶在聊天室繼續對話
      }
    };

    window.addEventListener('homietek:submit-support-form', handleSupportForm);
    return () => window.removeEventListener('homietek:submit-support-form', handleSupportForm);
  }, [visitorId, lang, t.defaultSender]);

  // 2. 對話紀錄變更時自動保存 localStorage 且更新最後活動時間戳記
  useEffect(() => {
    if (visitorId && messages.length > 0 && typeof window !== 'undefined') {
      localStorage.setItem(`homietek_chat_history_${visitorId}`, JSON.stringify(messages));
      localStorage.setItem('homietek_chat_last_active', Date.now().toString());
    }
  }, [messages, visitorId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  // 3. 背景 3 秒輪詢（開啟視窗立即拉取一次）— 後端 D1 強一致讀取並依序消費
  useEffect(() => {
    if (!isOpen || !visitorId) return;
    let cancelled = false;
    const doPoll = async () => {
      try {
        const res = await fetch(N8N_POLL_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json; charset=utf-8' },
          cache: 'no-store',
          body: JSON.stringify({ visitorId, lang: lang || 'zh-TW' }),
        });
        if (!res.ok || cancelled) return;
        let data = await res.json();
        if (typeof data === 'string') {
          try { data = JSON.parse(data); } catch {}
        }
        if (!data || cancelled) return;

        if (data.mode === 'human' || data.mode === 'ai') {
          setChatMode(data.mode);
          if (data.mode === 'human') setLoading(false);
        }

        if (data.status === 'waiting' || data.status === 'received') return;

        // 後端已精確消費，每次回傳的都是新訊息，直接追加
        if (Array.isArray(data.replies) && data.replies.length > 0) {
          setMessages(prev => {
            let newMsgs = [...prev];
            data.replies.forEach((r: any) => {
              if (r && r.content && typeof r.content === 'string' && r.content.trim()) {
                // 以 id 排重防止極端情況下的重複（如網路重試）
                const exists = r.id && newMsgs.some(m => m.id === r.id);
                if (!exists) {
                  newMsgs.push({ 
                    id: r.id || `${Date.now()}_${Math.random()}`,
                    role: 'assistant', 
                    content: r.content, 
                    sender: r.sender || data.sender || t.defaultSender 
                  });
                }
              }
            });
            return newMsgs;
          });
          setLoading(false);
        }
      } catch {
        // 背景輪詢網路異常靜默處理
      }
    };
    doPoll();
    const pollInterval = setInterval(doPoll, 3000);
    return () => {
      cancelled = true;
      clearInterval(pollInterval);
    };
  }, [isOpen, visitorId, lang, t.defaultSender]);

  // 4. 防無限轉圈安全機制 (Timeout Safeguard)：僅在 AI 模式下 loading 超過 90 秒才提示
  useEffect(() => {
    if (!loading || chatMode === 'human') return;
    const timeout = setTimeout(() => {
      setLoading(false);
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: '⚠️ 【連線提示】AI 運算與通訊逾時未回應。建議您重新發送一次問題試試看喔！',
        sender: '系統提示',
      }]);
    }, 90000);
    return () => clearTimeout(timeout);
  }, [loading, chatMode]);

  const requestHumanSupport = async () => {
    if (requestingHuman || chatMode === 'human') return;
    const vid = visitorId || getOrCreateVisitorId();
    if (!visitorId) setVisitorId(vid);
    setRequestingHuman(true);
    setChatMode('human');
    setLoading(false);
    setMessages(prev => [
      ...prev,
      {
        id: `req_human_${Date.now()}`,
        role: 'assistant',
        content: t.humanRequestedAck,
        sender: t.humanAckSender,
      },
    ]);
    try {
      await fetch(N8N_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
        body: JSON.stringify({
          event: 'request_human',
          visitorId: vid,
          timestamp: new Date().toISOString(),
          lang: lang || 'zh-TW',
        }),
      });
    } catch {
      // 網路異常靜默處理，已切換為專人模式
    } finally {
      setRequestingHuman(false);
    }
  };

  const sendMessage = async () => {
    if (!input.trim() || (loading && chatMode !== 'human')) return;
    const userMsg = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMsg }]);
    if (chatMode !== 'human') {
      setLoading(true);
    }

    try {
      const res = await fetch(N8N_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
        body: JSON.stringify({
          event: 'ai_chat',
          visitorId,
          message: userMsg,
          timestamp: new Date().toISOString(),
          lang: lang || 'zh-TW',
        }),
      });
      const rawData = await res.json();
      let data = rawData;
      if (typeof rawData === 'string') {
        try { data = JSON.parse(rawData); } catch {}
      }

      // 真人接手模式：訊息已直達專人 Telegram，不顯示 AI 思考中動畫
      if (data?.status === 'human_mode' || data?.mode === 'human') {
        setChatMode('human');
        setLoading(false);
        return;
      }

      if (data?.mode === 'ai') {
        setChatMode('ai');
      }

      // 非同步秒回接收模式 (status: received) -> 保持 loading 轉圈，等輪詢自動更新結果
      if (
        data.status === 'received' || 
        data.status === 'waiting' || 
        (typeof rawData === 'string' && rawData.includes('status')) ||
        (typeof data === 'string' && data.includes('status')) ||
        data.output === '' || 
        !data.output
      ) {
        setLoading(true);
      } else {
        const reply = data.output || data.reply || data.message || data.text || JSON.stringify(data);
        if (typeof reply === 'string' && reply.includes('"status":"received"')) {
          setLoading(true);
          return;
        }
        const senderName = data.sender || t.defaultSender;
        setMessages(prev => [...prev, { role: 'assistant', content: reply, sender: senderName }]);
        setLoading(false);
      }
    } catch {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: t.error,
        sender: 'System Notice',
      }]);
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed bottom-24 right-6 z-50 w-[380px] max-w-[calc(100vw-2rem)]">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden flex flex-col" style={{ height: '480px' }}>
        {/* Header */}
        <div className="bg-gradient-to-r from-primary to-secondary p-4 flex items-center justify-between shadow-md">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-white text-lg">smart_toy</span>
            <div className="flex flex-col">
              <span className="text-white font-bold leading-tight">{t.title}</span>
              {visitorId && <span className="text-[10px] text-white/75 font-mono tracking-wider">ID: {visitorId}</span>}
            </div>
          </div>
          <button onClick={onClose} className="text-white/80 hover:text-white transition-colors">
            <span className="material-symbols-outlined text-lg">close</span>
          </button>
        </div>

        {/* 真人服務狀態提示條 */}
        {chatMode === 'human' && (
          <div className="bg-amber-50 dark:bg-amber-950/60 border-b border-amber-200 dark:border-amber-800 px-3.5 py-2 flex items-center gap-2 text-xs text-amber-900 dark:text-amber-100 font-medium">
            <span>🧑‍💼</span>
            <span>{t.humanModeBanner}</span>
          </div>
        )}

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50 dark:bg-slate-950">
          {messages.length === 0 && (
            <div className="text-center text-slate-400 text-sm mt-8">
              <span className="material-symbols-outlined text-4xl mb-2 block text-primary">chat</span>
              <p className="font-bold text-slate-600 dark:text-slate-300">{t.greetingTitle}</p>
              <p className="mt-1 text-xs">{t.greetingSub}</p>
            </div>
          )}
          {messages.map((msg, idx) => {
            const isHumanSender = Boolean(
              msg.sender &&
                (msg.sender.includes('專人') ||
                  msg.sender.includes('老闆') ||
                  msg.sender.includes('Human') ||
                  msg.sender.includes('Boss') ||
                  msg.sender.includes('真人') ||
                  msg.sender.includes('工程師') ||
                  msg.sender.includes('担当者'))
            );
            const isLatestAiReply =
              chatMode === 'ai' &&
              !loading &&
              msg.role === 'assistant' &&
              !isHumanSender &&
              idx === messages.length - 1;

            return (
              <div key={idx} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                {/* 顯示回答者標籤 (AI 助理 / 真人客服) */}
                {msg.role === 'assistant' && msg.sender && (
                  <div className="flex items-center gap-1.5 mb-1 px-1">
                    <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full shadow-sm flex items-center gap-1 ${
                      isHumanSender
                        ? 'bg-amber-100 text-amber-900 dark:bg-amber-900/80 dark:text-amber-100 border border-amber-300 dark:border-amber-700'
                        : 'bg-indigo-100 text-indigo-900 dark:bg-indigo-900/80 dark:text-indigo-100 border border-indigo-300 dark:border-indigo-700'
                    }`}>
                      <span>{isHumanSender ? '🧑‍💼' : '🤖'}</span>
                      <span>{msg.sender}</span>
                    </span>
                  </div>
                )}
                <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm shadow-sm leading-relaxed whitespace-pre-wrap ${
                  msg.role === 'user'
                    ? 'bg-primary text-white rounded-br-xs font-medium'
                    : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-bl-xs'
                }`}>
                  {msg.content}
                </div>
                {isLatestAiReply && (
                  <button
                    type="button"
                    onClick={requestHumanSupport}
                    disabled={requestingHuman}
                    className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/60 dark:hover:bg-amber-900/70 text-amber-900 dark:text-amber-100 border border-amber-300 dark:border-amber-700 shadow-xs transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <span>🧑‍💼</span>
                    <span>{t.requestHumanBtn}</span>
                  </button>
                )}
              </div>
            );
          })}
          {loading && chatMode !== 'human' && (
            <div className="flex flex-col items-start">
              <div className="flex items-center gap-1.5 mb-1 px-1">
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                  🤖 {t.title} 思考中...
                </span>
              </div>
              <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl rounded-bl-xs px-4 py-3 shadow-sm">
                <div className="flex gap-1.5">
                  <span className="w-2 h-2 bg-primary/60 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
                  <span className="w-2 h-2 bg-primary/60 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                  <span className="w-2 h-2 bg-primary/60 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div className="p-3 border-t border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
          <div className="flex gap-2">
            <input
              type="text"
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && sendMessage()}
              placeholder={chatMode === 'human' ? t.humanPlaceholder : t.placeholder}
              className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-4 py-2.5 text-sm outline-none focus:border-primary transition-colors text-slate-800 dark:text-slate-100"
            />
            <button
              onClick={sendMessage}
              disabled={(loading && chatMode !== 'human') || !input.trim()}
              className="bg-primary text-white rounded-xl px-4 py-2.5 hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center justify-center shadow-md"
            >
              <span className="material-symbols-outlined text-lg">send</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// 主元件
// ============================================================

export default function FloatingChat() {
  const [showAIChat, setShowAIChat] = useState(false);
  const params = useParams();
  const lang = (params?.lang as string) || 'zh-TW';
  const t = CHAT_DICTS[lang] || CHAT_DICTS['zh-TW'];

  useEffect(() => {
    const handleOpen = () => setShowAIChat(true);
    window.addEventListener('homietek:open-chat', handleOpen);
    window.addEventListener('homietek:submit-support-form', handleOpen);
    return () => {
      window.removeEventListener('homietek:open-chat', handleOpen);
      window.removeEventListener('homietek:submit-support-form', handleOpen);
    };
  }, []);

  return (
    <>
      {/* AI 客服聊天視窗 */}
      <AIChatWindow isOpen={showAIChat} onClose={() => setShowAIChat(false)} lang={lang} />

      {/* 網站唯一的專屬 AI 智能客服浮動按鈕 */}
      <button
        onClick={() => setShowAIChat(true)}
        className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 bg-gradient-to-r from-primary via-indigo-600 to-secondary text-white rounded-full px-5 py-3.5 shadow-2xl hover:scale-105 hover:shadow-primary/50 transition-all duration-300 border border-white/20 group"
        aria-label={t.button}
      >
        <span className="material-symbols-outlined text-xl animate-bounce">smart_toy</span>
        <span className="font-bold text-sm tracking-wider">{t.button}</span>
      </button>
    </>
  );
}
