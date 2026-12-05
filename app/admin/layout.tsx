import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s | Admin WARUNG FAIZ" },
  robots: { index: false, follow: false },
  manifest: "/admin.webmanifest",
};

export default function AdminRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
