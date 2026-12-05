"use client";

import {
  Cookie,
  Copy,
  Printer,
  Mail,
  FileText,
  Image as ImageIcon,
  Sticker,
  Camera,
  BookOpen,
  Layers,
  PenTool,
  CakeSlice,
  Flame,
  Package,
  Sparkles,
  type LucideIcon,
} from "lucide-react";

const icons: Record<string, LucideIcon> = {
  Cookie,
  Copy,
  Printer,
  Mail,
  FileText,
  Image: ImageIcon,
  Sticker,
  Camera,
  BookOpen,
  Layers,
  PenTool,
  CakeSlice,
  Flame,
  Package,
  Sparkles,
};

export function CategoryIcon({
  name,
  className,
}: {
  name: string;
  className?: string;
}) {
  const Icon = icons[name] ?? Package;
  return <Icon className={className} aria-hidden="true" />;
}
