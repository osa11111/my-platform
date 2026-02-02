import React from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useLocation } from "wouter";

export default function Statistics() {
  const [, navigate] = useLocation();
  const { data: me } = trpc.auth.me.useQuery();

  const userId = me?.id ?? null;

  const { data: stats, isLoading } = trpc.misc.getUserStatistics.useQuery(
    { userId: userId ?? 0 },
    { enabled: !!userId }
  );

  const utils = trpc.useContext();

  const clearOld = trpc.misc.clearOldStatistics.useMutation({
    onSuccess: (res) => {
      if (res.matched === 0) {
        toast.info(`لا توجد سجلات أقدم من المدة المحددة ليتم حذفها.`);
      } else {
        toast.success(`تم حذف ${res.deleted ?? 0} من أصل ${res.matched ?? 0} سجلًا قديمًا`);
      }
      // invalidate queries
      utils.misc.getUserStatistics.invalidate();
      utils.quran.getMyProgress.invalidate();
    },
    onError: (err) => {
      toast.error(err?.message ?? 'فشل في حذف السجلات');
    }
  });

  return (
    <div className="container py-12">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">الإحصائيات</h1>
        <Button variant="outline" size="sm" onClick={() => navigate('/')}>العودة</Button>
      </div>

      {!userId ? (
        <div>
          <p>الرجاء تسجيل الدخول لعرض الإحصائيات.</p>
          <Button onClick={() => navigate('/login')} className="mt-4">تسجيل الدخول</Button>
        </div>
      ) : isLoading ? (
        <p>جاري التحميل...</p>
      ) : stats ? (
        <div className="rounded-lg border p-6 bg-card">
          <p>إجمالي الآيات المقروءة: {stats.totalReadAyahs ?? 0}</p>
          <p>إجمالي الآيات المحفوظة: {stats.totalSavedAyahs ?? 0}</p>
          <p>آخر قراءة: {stats.lastReadDate ? new Date(stats.lastReadDate).toLocaleString() : '—'}</p>
          <div className="mt-4 flex items-center gap-3">
            <Button variant="destructive" size="sm" onClick={() => {
              const ok = window.confirm('هل تريد حذف سجلات التقدم الأقدم من سنة واحدة؟ (يمكن اختيار أيام مختلفة لاحقًا)');
              if (!ok) return;
              clearOld.mutate({ days: 365 });
            }}>
              حذف الإحصائيات القديمة
            </Button>
            <Button variant="outline" size="sm" onClick={() => {
              // quick refresh
              utils.misc.getUserStatistics.invalidate();
              utils.quran.getMyProgress.invalidate();
            }}>تحديث</Button>
          </div>
        </div>
      ) : (
        <p>لا توجد إحصائيات مسجلة.</p>
      )}
    </div>
  );
}
