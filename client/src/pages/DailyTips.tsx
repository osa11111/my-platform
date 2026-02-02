import React from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { useLocation } from "wouter";

export default function DailyTips() {
  const [, navigate] = useLocation();
  const { data: tip, isLoading } = trpc.misc.getDailyTip.useQuery();

  return (
    <div className="container py-12">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">النصيحة اليومية</h1>
        <Button variant="outline" size="sm" onClick={() => navigate('/')}>العودة</Button>
      </div>

      {isLoading ? (
        <p>جاري التحميل...</p>
      ) : tip ? (
        <div className="rounded-lg border p-6 bg-card">
          <p className="text-lg text-foreground">{tip.text}</p>
          {tip.category && <p className="mt-3 text-sm text-muted-foreground">الفئة: {tip.category}</p>}
        </div>
      ) : (
        <p>لا توجد نصيحة لهذا اليوم.</p>
      )}
    </div>
  );
}
