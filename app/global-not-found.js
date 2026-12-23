// app/global-not-found.js — 全站 404（輸出成根目錄 404.html）。
// 站上有兩套外框（115-1 的 (v1)、115-2 的 (s1152)），404 用 (v1) 那一套，內容在 (v1)/not-found.js。
import Layout, { metadata as base, viewport as v1Viewport } from './(v1)/layout';
import NotFound, { metadata as page } from './(v1)/not-found';
import { getSite } from '@/lib/content';

export const viewport = v1Viewport;
export const metadata = { ...base, ...page, title: `${page.title}｜${getSite().brand.name}` };

export default function GlobalNotFound() {
  return (
    <Layout>
      <NotFound />
    </Layout>
  );
}
