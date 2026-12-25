import { getDictionary } from '@/i18n/getDictionary';
import Image from 'next/image';
import OpenChatButton from '@/components/OpenChatButton';

export default async function BookingPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const resolvedParams = await params;
  const lang = resolvedParams.lang;
  const dict = await getDictionary(lang);
  const contact = dict.contact;

  const isEn = lang === 'en';
  const isJa = lang === 'ja';

  const igTitle = isEn ? 'Official Instagram (@homietek)' : isJa ? '公式 Instagram (@homietek)' : '官方 Instagram（@homietek）';
  const igDesc = isEn
    ? 'Scan the QR code or tap below to view real smart-home videos and DM us directly for a free evaluation.'
    : isJa
      ? 'QRコードをスキャンまたは下のボタンから公式IGへ。実例動画の閲覧やDM相談が可能です。'
      : '掃描 QR Code 或點擊下方按鈕前往官方 IG，看最新智慧家庭實拍影片，私訊立即有專人與 AI 助理為您服務！';
  const igBtn = isEn ? 'Open @homietek on Instagram' : isJa ? 'Instagram で @homietek を開く' : '前往 @homietek 官方 IG';

  const aiTitle = isEn ? '24/7 AI Smart Home Consultant' : isJa ? '24時間 AI スマートホーム相談' : '24H AI 智能客服顧問';
  const aiDesc = isEn
    ? 'Have questions about lighting, motorized curtains, retrofit wireless upgrades, or pricing? Chat with our AI assistant right now.'
    : isJa
      ? 'スマート照明・電動カーテン・無線リフォーム・お見積りのご相談は、右下のAIアシスタントへ今すぐどうぞ。'
      : '想了解智慧燈光、電動窗簾、已裝潢無線升級或預算評估？點下方按鈕立即開啟右下角 AI 客服即時對話！';
  const aiBtn = isEn ? 'Start AI Chat Now' : isJa ? 'AIチャットを開始する' : '立即開啟右下角 AI 客服';

  return (
    <main className="flex-1 bg-slate-50 dark:bg-slate-950">
      {/* Header */}
      <div className="bg-slate-900 py-24 text-center text-white px-4">
        <h1 className="text-4xl lg:text-6xl font-black mb-4">{contact.title}</h1>
        <p className="text-slate-300 text-lg max-w-2xl mx-auto font-light">
          {isEn
            ? 'Reach us instantly via Instagram or our 24/7 AI assistant.'
            : isJa
              ? '公式Instagramまたは24時間対応のAIアシスタントからお気軽にご相談ください。'
              : '透過官方 Instagram 或右下角 24H AI 智能客服，最快獲得智慧家庭規劃與免費評估！'}
        </p>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Card 1: Official Instagram QR Code */}
          <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] shadow-xl border border-slate-100 dark:border-slate-800 p-10 text-center flex flex-col items-center relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-pink-500 via-rose-500 to-amber-500"></div>
            <div className="w-14 h-14 rounded-2xl bg-rose-500/10 text-rose-500 flex items-center justify-center mb-5">
              <span className="material-symbols-outlined text-3xl">photo_camera</span>
            </div>
            <h2 className="text-2xl font-black text-slate-900 dark:text-white mb-3">{igTitle}</h2>
            <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed mb-8 max-w-sm">
              {igDesc}
            </p>
            <div className="p-4 bg-white rounded-2xl shadow-lg border border-slate-100 mb-6">
              <Image
                src="/ig-qr.png"
                alt="HomieTek Instagram QR Code"
                width={200}
                height={200}
                className="rounded-lg"
                unoptimized
              />
              <p className="font-bold text-center mt-3 text-slate-800">@homietek</p>
            </div>
            <a
              href="https://www.instagram.com/homietek/"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-auto inline-flex items-center justify-center gap-2 bg-gradient-to-r from-pink-500 via-rose-500 to-amber-500 text-white font-bold px-8 py-4 rounded-xl shadow-lg shadow-rose-500/20 hover:opacity-95 hover:-translate-y-0.5 transition-all"
            >
              <span>{igBtn}</span>
              <span className="material-symbols-outlined text-sm">open_in_new</span>
            </a>
          </div>

          {/* Card 2: Bottom-right AI Customer Service Bot */}
          <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] shadow-xl border border-slate-100 dark:border-slate-800 p-10 text-center flex flex-col items-center relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-primary to-secondary"></div>
            <div className="w-14 h-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mb-5">
              <span className="material-symbols-outlined text-3xl">smart_toy</span>
            </div>
            <h2 className="text-2xl font-black text-slate-900 dark:text-white mb-3">{aiTitle}</h2>
            <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed mb-8 max-w-sm">
              {aiDesc}
            </p>
            <div className="w-full max-w-xs bg-slate-50 dark:bg-slate-800/60 rounded-2xl p-6 border border-slate-100 dark:border-slate-700 text-left space-y-3 mb-8 text-sm text-slate-600 dark:text-slate-300">
              <div className="flex items-center gap-2.5">
                <span className="material-symbols-outlined text-primary text-lg">check_circle</span>
                <span>{isEn ? 'Instant smart-home & lighting advice' : isJa ? '照明・カーテンの即時提案' : '全屋燈光／電動窗簾方案即時解答'}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="material-symbols-outlined text-primary text-lg">check_circle</span>
                <span>{isEn ? 'Wireless upgrade for finished homes' : isJa ? '既存住宅の無線アップグレード対応' : '已裝潢空間免敲打無線升級評估'}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="material-symbols-outlined text-primary text-lg">check_circle</span>
                <span>{isEn ? 'Book a specialist on-site visit' : isJa ? '現地調査・お見積り予約' : '留下需求立即安排專人場勘與報價'}</span>
              </div>
            </div>
            <div className="mt-auto">
              <OpenChatButton label={aiBtn} />
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
