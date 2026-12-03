import type { Metadata, Viewport } from "next";
import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource-variable/fraunces";
import "./globals.css";
import { ToastProvider } from "@/components/ui/toast";
import { CartProvider } from "@/components/cart/cart-provider";
import { InstallPrompt, ServiceWorkerRegister } from "@/components/pwa";
import { MotionProvider } from "@/components/motion/motion-provider";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "WARUNG FAIZ — Pesan Mudah, Belanja Praktis",
    template: "%s | WARUNG FAIZ",
  },
  description:
    "Pesan layanan percetakan dan camilan di WARUNG FAIZ. Lihat katalog, masukkan keranjang, checkout, lalu konfirmasi lewat WhatsApp. Tanpa akun, tanpa aplikasi.",
  applicationName: "WARUNG FAIZ",
  manifest: "/manifest.webmanifest",
  keywords: [
    "warung faiz",
    "percetakan",
    "fotokopi",
    "camilan",
    "pesan online",
    "WhatsApp",
  ],
  authors: [{ name: "WARUNG FAIZ" }],
  openGraph: {
    title: "WARUNG FAIZ — Pesan Mudah, Belanja Praktis",
    description:
      "Percetakan rumahan dan camilan pilihan. Pesan online, konfirmasi lewat WhatsApp.",
    type: "website",
    locale: "id_ID",
    siteName: "WARUNG FAIZ",
    images: [{ url: "/images/hero-warung.svg", alt: "WARUNG FAIZ" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "WARUNG FAIZ — Pesan Mudah, Belanja Praktis",
    description:
      "Percetakan rumahan dan camilan pilihan. Pesan online, konfirmasi lewat WhatsApp.",
    images: ["/images/hero-warung.svg"],
  },
  icons: {
    icon: [{ url: "/favicon.png", sizes: "32x32", type: "image/png" }],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
  formatDetection: { telephone: false },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#f97316",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{if(sessionStorage.getItem("wf_intro_seen")==="1"||window.matchMedia("(prefers-reduced-motion: reduce)").matches){document.documentElement.classList.add("wf-intro-skip")}}catch(e){}})()`,
          }}
        />
      </head>
      <body>
        <MotionProvider>
          <ToastProvider>
            <CartProvider>
              {children}
              <InstallPrompt />
              <ServiceWorkerRegister />
            </CartProvider>
          </ToastProvider>
        </MotionProvider>
      </body>
    </html>
  );
}
