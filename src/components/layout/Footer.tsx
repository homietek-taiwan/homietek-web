import Link from 'next/link';
import Image from 'next/image';
import OpenChatButton from '@/components/OpenChatButton';

export default function Footer({ dict, lang }: { dict: any; lang: string }) {
  const basePath = process.env.NEXT_PUBLIC_BASE_PATH || '';
  return (
    <footer className="bg-slate-900 py-16 border-t border-slate-800 text-white">
      <div className="max-w-7xl mx-auto px-4">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-12 mb-16">
          <div className="col-span-1 lg:col-span-2">
            <Link href={`/${lang}`} className="block mb-6">
              <Image
                src={`${basePath}/logo.png`}
                alt="HomieTek Logo"
                width={32}
                height={32}
                className="h-8 w-auto filter brightness-0 invert opacity-90"
              />
            </Link>

            <p className="text-slate-400 max-w-sm mb-8 leading-relaxed">
              {dict.footer.description}
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <a
                href="https://www.instagram.com/homietek/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-slate-800 hover:bg-rose-500 text-white text-xs font-bold transition-all"
              >
                <span className="material-symbols-outlined text-sm">photo_camera</span>
                <span>IG @homietek</span>
              </a>
              <OpenChatButton
                label="開啟 AI 客服"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-slate-800 hover:bg-primary text-white text-xs font-bold transition-all cursor-pointer"
              />
            </div>
          </div>
          <div>
            <h4 className="font-bold mb-6 text-white">{dict.footer.solutionsTitle}</h4>
            <ul className="space-y-4 text-slate-400 text-sm">
              {dict.footer.solutionsList.map((item: string, idx: number) => (
                <li key={idx}>
                  <Link href={`/${lang}/solutions`} className="hover:text-primary transition-colors">
                    {item}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="font-bold mb-6 text-white">{dict.footer.contactTitle}</h4>
            <ul className="space-y-4 text-slate-400 text-sm">
              <li className="flex items-center gap-2">
                <span className="material-symbols-outlined text-xs">photo_camera</span>
                <a
                  href="https://www.instagram.com/homietek/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-primary transition-colors"
                >
                  Instagram: @homietek
                </a>
              </li>
              <li className="flex items-center gap-2">
                <span className="material-symbols-outlined text-xs">smart_toy</span>
                <Link href={`/${lang}/booking`} className="hover:text-primary transition-colors">
                  24H AI 智能客服 / 立即預約
                </Link>
              </li>
              <li className="flex items-center gap-2">
                <span className="material-symbols-outlined text-xs">schedule</span> {dict.footer.hours}
              </li>
            </ul>
          </div>
        </div>
        <div className="pt-8 border-t border-slate-800 flex flex-col md:flex-row justify-between items-center gap-4 text-slate-400 text-xs">
          <p>{dict.footer.copyright}</p>
          <div className="flex gap-8">
            <a
              href="https://ig.homietek-ai.com/privacy"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-primary transition-colors"
            >
              {dict.footer.privacy}
            </a>
            <a
              href="https://ig.homietek-ai.com/data-deletion"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-primary transition-colors"
            >
              資料刪除說明
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
