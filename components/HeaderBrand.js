'use client';
// 頁首字標＋學期。這套舊版外框裡，只有 115-2 的單場演講頁不是 115-1 的頁面：
// 學期與「回首頁」跟著網址上的課程走，海報 QR 掃進來才不會看到上學期。

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function HeaderBrand({ semester, home, children }) {
  const m = (usePathname() || '').match(/\/courses\/(\d{3})0(\d)-/);
  const sem = m ? `${m[1]}-${m[2]}` : semester;
  const other = sem !== semester; // 新學期的整學期頁固定在 /1152/ 這種網址，換學期前後都在
  return (
    <Link className="brand" href={other ? `/${sem.replace('-', '')}/` : home}>
      {children}
      <span className="sem">{sem}</span>
    </Link>
  );
}
