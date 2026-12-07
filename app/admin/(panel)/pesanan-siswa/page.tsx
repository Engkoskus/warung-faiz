import { SegmentOrderList } from "@/components/admin/segment-order-list";
export const dynamic = "force-dynamic";
export const metadata = { title: "Pesanan Siswa" };
export default function StudentOrdersPage() {
  return <SegmentOrderList segment="student" />;
}
