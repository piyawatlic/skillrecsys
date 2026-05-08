"use client";

import { useEffect } from "react";
import { ArrowLeft, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

export function PrintActions() {
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("autoprint") === "1") {
      window.setTimeout(() => window.print(), 350);
    }
  }, []);

  return (
    <div className="no-print sticky top-0 z-20 border-b bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <Button variant="outline" onClick={() => window.close()}>
          <ArrowLeft className="h-4 w-4" />
          ปิดหน้ารายงาน
        </Button>
        <Button onClick={() => window.print()}>
          <Printer className="h-4 w-4" />
          พิมพ์ / บันทึกเป็น PDF
        </Button>
      </div>
    </div>
  );
}
