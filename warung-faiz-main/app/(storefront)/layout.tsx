import { getStoreSettings } from "@/lib/data/catalog";
import { Header, MobileNav } from "@/components/storefront/header";
import { Footer } from "@/components/storefront/footer";
import { AppLaunchIntro } from "@/components/motion/app-intro";

export const dynamic = "force-dynamic";

export default async function StorefrontLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const settings = await getStoreSettings();

  return (
    <div className="flex min-h-dvh flex-col">
      <AppLaunchIntro />
      <Header
        whatsapp={settings.whatsapp}
        announcement={settings.announcement}
      />
      <div className="flex-1 pb-20 lg:pb-0">{children}</div>
      <Footer settings={settings} />
      <MobileNav />
    </div>
  );
}
