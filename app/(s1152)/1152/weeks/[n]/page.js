// /1152/weeks/1/ … /1152/weeks/17/
import { Week, weekMeta } from '@/lib/s1152/route';
import { courses } from '@/lib/s1152/data';

export const dynamicParams = false;
export const generateStaticParams = () => courses[0].weeks.map((w) => ({ n: String(w.n) }));
export const generateMetadata = async ({ params }) => weekMeta(Number((await params).n));
export default async function Page({ params }) {
  return <Week n={Number((await params).n)} />;
}
