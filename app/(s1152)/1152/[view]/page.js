// /1152/grading/、/1152/prep/、/1152/projects/
import { View, viewMeta } from '@/lib/s1152/route';

export const dynamicParams = false;
export const generateStaticParams = () => ['grading', 'prep', 'projects'].map((view) => ({ view }));
export const generateMetadata = async ({ params }) => viewMeta((await params).view);
export default async function Page({ params }) {
  return <View page={(await params).view} />;
}
