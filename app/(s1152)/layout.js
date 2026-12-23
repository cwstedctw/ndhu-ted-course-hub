// 115-2 新版課程網的根版型。跟 (v1) 各自一套，樣式互不影響；頁首頁尾由 lib/s1152/pages.js 畫。
import './s1152.css';
import { getSite } from '@/lib/content';

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || '';
const site = getSite();

export const metadata = {
  ...(site.baseUrl ? { metadataBase: new URL(site.baseUrl) } : {}),
  icons: { icon: `${BASE_PATH}/logo.png` },
};

export const viewport = { themeColor: '#0b1e33' };

export default function Layout({ children }) {
  return (
    <html lang="zh-Hant-TW" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
