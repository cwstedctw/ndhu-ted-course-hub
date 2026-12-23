// /1151/ — 115-1 的首頁。換學期之後「/」改成新學期，這裡讓 115-1 的入口一直都在。
import HomePage, { generateMetadata as homeMetadata } from '../page';
import { getSite } from '@/lib/content';

export async function generateMetadata() {
  return { ...(await homeMetadata()), alternates: { canonical: `${getSite().baseUrl || ''}/` } };
}
export default HomePage;
