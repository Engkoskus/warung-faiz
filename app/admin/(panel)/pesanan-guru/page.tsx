import { SegmentOrderList } from "@/components/admin/segment-order-list";
export const dynamic = "force-dynamic";
export const metadata = { title: "Pesanan Guru" };
export default function TeacherOrdersPage() {
  return <SegmentOrderList segment="teacher" />;
}
