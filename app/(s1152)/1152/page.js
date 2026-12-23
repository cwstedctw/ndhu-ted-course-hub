// /1152/ — 115-2 整學期（週次）
import { View, viewMeta } from '@/lib/s1152/route';

export const metadata = viewMeta('weeks', '/1152/');
export default function Page() {
  return <View page="weeks" />;
}
