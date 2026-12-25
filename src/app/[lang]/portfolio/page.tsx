import { redirect } from 'next/navigation';

// 作品案例頁暫時隱藏，待累積更多實景案例後再恢復開放
export default async function PortfolioPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const resolvedParams = await params;
  redirect(`/${resolvedParams.lang}/scenes`);
}
