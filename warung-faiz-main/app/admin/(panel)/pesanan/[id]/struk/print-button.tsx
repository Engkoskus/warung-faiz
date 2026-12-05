"use client";

import { Printer } from "lucide-react";

export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="btn btn-primary btn-sm flex items-center gap-1.5"
    >
      <Printer className="h-4 w-4" />
      Cetak Struk
    </button>
  );
}
