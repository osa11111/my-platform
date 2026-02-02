import { useState, useEffect } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ChevronLeft, ChevronRight, Search, BookOpen } from "lucide-react";
import { useLocation } from "wouter";
import { toast } from "sonner";
import { Dialog, DialogTrigger, DialogContent, DialogTitle, DialogDescription, DialogHeader, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { useAuth } from "@/_core/hooks/useAuth";
import React from "react";

const PinMedallion: React.FC<{ className?: string; title?: string; onClick?: () => void }> = ({ className, title, onClick }) => (
  <span className={className} title={title} role={onClick ? 'button' : undefined} tabIndex={onClick ? 0 : -1} onClick={onClick} onKeyDown={(e) => { if (onClick && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onClick(); } }}>
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="24" height="24" role="img" aria-hidden>
      <defs>
        <linearGradient id="g1" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#fff7ea" />
          <stop offset="100%" stopColor="#ffd27a" />
        </linearGradient>
      </defs>
      <circle cx="32" cy="32" r="28" fill="url(#g1)" stroke="rgba(148,115,30,0.22)" strokeWidth="2" />
      <g transform="translate(32,28)">
        {/* pin needle */}
        <path d="M0 2 L2 12 L0 16 L-2 12 Z" fill="#5b2a00" transform="translate(0,2) rotate(0)" />
        {/* pin head */}
        <circle cx="0" cy="-4" r="4" fill="#5b2a00" />
      </g>
    </svg>
  </span>
);

  function UserStatisticsDisplay({ userId, onJump }: { userId: number; onJump?: (surahId: number, ayahNumber: number) => void }) {
  const statsQuery = trpc.misc.getUserStatistics.useQuery({ userId }, { enabled: !!userId });
  const progressQuery = trpc.quran.getMyProgress.useQuery(undefined, { enabled: !!userId });
  const { data: surahs = [] } = trpc.quran.getAllSurahs.useQuery();

  return (
    <div className="space-y-4">
      <div className="p-4 bg-card rounded-lg shadow-sm">
        <h4 className="font-semibold">ملخص الإحصائيات</h4>
        <div className="mt-2 text-sm text-muted-foreground">
          <div>إجمالي الآيات المقروءة: <strong className="text-foreground">{statsQuery.data?.totalReadAyahs ?? 0}</strong></div>
          <div>آخر قراءة: <strong className="text-foreground">{statsQuery.data?.lastReadDate ? new Date(statsQuery.data.lastReadDate).toLocaleString() : 'لم يتم'}</strong></div>
        </div>
      </div>

      <div className="p-4 bg-card rounded-lg shadow-sm">
        <h4 className="font-semibold">تقدمك حسب السور</h4>
        <div className="mt-3 space-y-3 max-h-64 overflow-auto">
          {progressQuery.data?.length ? (
            progressQuery.data.map((p: any) => {
              const surah = surahs.find((s: any) => s.id === p.surahId);
              const ayahCount = surah?.ayahCount ?? 1;
              const percent = Math.min(100, Math.round((p.lastReadAyah / ayahCount) * 100));
              return (
                <div key={p.id} className="flex items-center justify-between gap-3">
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <button className="text-left font-medium" onClick={() => onJump?.(p.surahId, p.lastReadAyah)}>
                        {surah?.nameArabic ?? `سورة ${p.surahId}`}
                      </button>
                      <div className="text-sm text-muted-foreground">آية {p.lastReadAyah}</div>
                    </div>
                    <div className="w-full bg-muted/20 h-2 rounded mt-2">
                      <div className="bg-primary h-2 rounded" style={{ width: `${percent}%` }} />
                    </div>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="text-sm text-muted-foreground">لا توجد بيانات محفوظة بعد.</div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function Quran() {
  const [, navigate] = useLocation();
  const [statsOpen, setStatsOpen] = React.useState(false);
  const [pinned, setPinned] = React.useState<{ surahId: number; ayahNumber: number } | null>(null);
  const pendingJumpRef = React.useRef<number | null>(null);
  const [selectedSurah, setSelectedSurah] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [currentPageIndex, setCurrentPageIndex] = useState(0);
  const [scriptMode, setScriptMode] = useState<'default' | 'uthmani'>('uthmani');
  const [riwaya, setRiwaya] = useState<'default' | 'قالون' | 'عقبه'>('قالون');
  const ayahsPerPage = 10; // عدد الآيات في الصفحة الواحدة (قابل للتعديل)

  // جلب جميع السور
  const { data: surahs = [], isLoading: surahsLoading } = trpc.quran.getAllSurahs.useQuery();

  // جلب آيات السورة المختارة
  const { data: ayahs = [], isLoading: ayahsLoading } = trpc.quran.getAyahsBySurah.useQuery(
    { surahId: selectedSurah ?? 0 },
    { enabled: selectedSurah !== null }
  );

  const auth = useAuth();

  const saveProgressMutation = trpc.quran.saveProgress.useMutation({
    onSuccess: (res) => {
      // show detailed toast with surah name and percent based on current pinned
      let percentText = '';
      try {
        if (pinned) {
          const s = surahs.find((x: any) => x.id === pinned.surahId);
          if (s && s.ayahCount) {
            const p = Math.min(100, Math.round((pinned.ayahNumber / s.ayahCount) * 100));
            percentText = ` — ${p}%`;
          }
          toast.success(`${res.message ?? 'تم حفظ التقدم'} — سورة ${s?.nameArabic ?? ''} آية ${pinned.ayahNumber}${percentText}`);
        } else {
          toast.success(res.message ?? 'تم حفظ التقدم');
        }
      } catch (e) {
        toast.success(res.message ?? 'تم حفظ التقدم');
      }
      // invalidate stats
      utils.misc.getUserStatistics.invalidate();
      // set pinned to the saved ayah (assume message contains ayah but better to set externally)
      // The mutate call sets pinned explicitly in caller; nothing extra here.
    },
    onError: (err: any) => {
      if (err?.data?.code === 'UNAUTHORIZED') {
        toast.error('يرجى تسجيل الدخول لحفظ التقدم');
        return;
      }
      toast.error(err?.message ?? 'فشل في حفظ التقدم');
    }
  });

  const utils = trpc.useUtils();

  // إعادة تعيين الصفحة الحالية عند تغيير السورة
  useEffect(() => {
    setCurrentPageIndex(0);
  }, [selectedSurah]);

  // fetch user's saved progress entries and keep pinned state in sync
  const myProgressQuery = trpc.quran.getMyProgress.useQuery(undefined, { enabled: auth.isAuthenticated });
  React.useEffect(() => {
    if (!myProgressQuery.data || myProgressQuery.data.length === 0) return;
    // pick the most recent readDate entry as the active pinned position
    const sorted = [...myProgressQuery.data].sort((a: any, b: any) => {
      const tA = a.readDate ? new Date(a.readDate).getTime() : 0;
      const tB = b.readDate ? new Date(b.readDate).getTime() : 0;
      return tB - tA;
    });
    const latest = sorted[0];
    if (latest) setPinned({ surahId: latest.surahId, ayahNumber: latest.lastReadAyah });
  }, [myProgressQuery.data]);

  // when ayahs load and we have a pending jump, scroll and set pinned
  useEffect(() => {
    if (!pendingJumpRef.current) return;
    const ayahNum = pendingJumpRef.current;
    pendingJumpRef.current = null;
    // wait a tick to ensure DOM rendered
    setTimeout(() => {
      const el = document.getElementById(`ayah-${ayahNum}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setPinned({ surahId: selectedSurah as number, ayahNumber: ayahNum });
      }
    }, 80);
  }, [ayahs]);

  // تجميع الآيات إلى صفحات (محلياً)
  const pages: any[] = [];
  for (let i = 0; i < ayahs.length; i += ayahsPerPage) {
    pages.push(ayahs.slice(i, i + ayahsPerPage));
  }
  const current = pages[currentPageIndex] ?? [];

  // تحويل الأرقام إلى الأرقام العربية الهندية لعرضها في الزخرفة
  const toArabicIndic = (n: number) => {
    const map = [
      "٠",
      "١",
      "٢",
      "٣",
      "٤",
      "٥",
      "٦",
      "٧",
      "٨",
      "٩",
    ];
    return String(n)
      .split("")
      .map((d) => (d >= "0" && d <= "9" ? map[Number(d)] : d))
      .join("");
  };

  // Helper to pick the text according to selected script/riwaya
  const pickAyahText = (ayah: any) => {
    if (scriptMode === 'uthmani' && ayah.textUthmani) return ayah.textUthmani;
    return ayah.text;
  };

  // البحث عن آيات
  const searchMutation = trpc.quran.searchAyahs.useQuery(
    { query: searchQuery },
    { enabled: false }
  );

  // suggestions query (disabled by default, we'll refetch on debounce)
  const suggestionsQuery = trpc.quran.suggestAyahs.useQuery(
    { query: searchQuery, limit: 10 },
    { enabled: false, retry: false }
  );

  // debounce searchQuery to request suggestions
  useEffect(() => {
    if (!searchQuery || searchQuery.trim().length === 0) {
      setSuggestions([]);
      setShowSuggestions(false);
      return;
    }
    const t = setTimeout(async () => {
      try {
        const res = await suggestionsQuery.refetch();
        setSuggestions(res.data ?? []);
        setShowSuggestions(true);
      } catch (e) {
        setSuggestions([]);
        setShowSuggestions(false);
      }
    }, 220);
    return () => clearTimeout(t);
  }, [searchQuery]);

  const performSearch = async () => {
    if (searchQuery.trim()) {
      const results = await searchMutation.refetch();
      if (results.data) {
        setSearchResults(results.data);
        setIsSearching(true);
      }
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    performSearch();
  };

  const handleClearSearch = () => {
    setSearchQuery("");
    setSearchResults([]);
    setIsSearching(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/10">
      {/* Header */}
      <header className="border-b border-border bg-card shadow-sm">
        <div className="container py-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate("/")}
              >
                ← العودة
              </Button>
              <Dialog open={statsOpen} onOpenChange={setStatsOpen}>
                <DialogTrigger asChild>
                  <Button variant="ghost" size="sm">إحصائتي</Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>لوحة الإحصائيات</DialogTitle>
                    <DialogDescription>عرض وتحديث تقدم القراءة الخاص بك</DialogDescription>
                  </DialogHeader>
                  <div className="py-2">
                    {/* fetch stats for current user */}
                    {auth.isAuthenticated ? (
                      <UserStatisticsDisplay userId={auth.user?.id as number} onJump={(surahId, ayahNum) => jumpTo(surahId, ayahNum)} />
                    ) : (
                      <p>يرجى تسجيل الدخول لعرض الإحصاءات</p>
                    )}
                  </div>
                  <DialogFooter>
                    <DialogClose>
                      <Button variant="outline">إغلاق</Button>
                    </DialogClose>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
              <h1 className="text-2xl font-bold text-foreground">القرآن الكريم</h1>
            </div>
          </div>

          {/* Search Bar */}
          <form onSubmit={handleSearch} className="flex gap-2">
            <div className="flex-1 relative">
              <Input
                type="text"
                placeholder="ابحث عن آية..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="search-input pl-10"
                onFocus={() => { if (suggestions.length) setShowSuggestions(true); }}
                onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
              />
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

              {/* Suggestions dropdown */}
              {showSuggestions && suggestions.length > 0 && (
                <div className="absolute left-0 right-0 mt-2 z-50 max-h-60 overflow-auto rounded-lg border bg-card shadow-xl">
                  {suggestions.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      className="w-full text-right px-4 py-2 hover:bg-muted/10"
                      onMouseDown={(e) => e.preventDefault()} /* prevent blur before click */
                      onClick={() => {
                        setSearchQuery(s.text);
                        setShowSuggestions(false);
                        // perform immediate search
                        setTimeout(() => performSearch(), 10);
                      }}
                    >
                      <div className="text-sm text-foreground line-clamp-2">{s.text}</div>
                      <div className="text-xs text-muted-foreground">آية {s.ayahNumber}</div>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <Button type="submit" className="bg-primary text-primary-foreground hover:bg-primary/90">
              بحث
            </Button>
            {isSearching && (
              <Button
                type="button"
                variant="outline"
                onClick={handleClearSearch}
              >
                إلغاء البحث
              </Button>
            )}
          </form>
        </div>
      </header>

      <main className="container py-8">
        {isSearching && searchResults.length > 0 ? (
          // نتائج البحث
          <div className="space-y-4">
            <h2 className="text-2xl font-bold text-foreground">
              نتائج البحث عن "{searchQuery}"
            </h2>
            <div className="space-y-4">
              {searchResults.map((ayah) => (
                <Card key={ayah.id} className="verse p-6">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <p className="text-lg leading-relaxed text-foreground mb-2">
                        {ayah.text}
                      </p>
                      {ayah.tafsir && (
                        <div className="mt-3 rounded-lg bg-muted/30 p-3">
                          <p className="text-sm text-muted-foreground">
                            <span className="font-semibold">التفسير:</span> {ayah.tafsir}
                          </p>
                        </div>
                      )}
                    </div>
                    <div className="flex-shrink-0">
                      <span className="verse-number">{ayah.ayahNumber}</span>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        ) : selectedSurah !== null ? (
          // عرض السورة المختارة
          <div>
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-3xl font-bold text-foreground">
                سورة {surahs.find((s) => s.id === selectedSurah)?.nameArabic}
              </h2>
              <div className="flex items-center gap-2">
                <select value={scriptMode} onChange={(e) => setScriptMode(e.target.value as any)} className="rounded border px-2 py-1">
                  <option value="uthmani">رسم عثماني (Uthmani)</option>
                  <option value="default">نص قياسي</option>
                </select>
                <select value={riwaya} onChange={(e) => setRiwaya(e.target.value as any)} className="rounded border px-2 py-1">
                  <option value="قالون">قالون</option>
                  <option value="عقبه">عقبه</option>
                  <option value="default">افتراضي</option>
                </select>
              </div>
              <Button
                variant="outline"
                onClick={() => setSelectedSurah(null)}
              >
                العودة إلى السور
              </Button>
            </div>

            {ayahsLoading ? (
              <div className="text-center py-8">
                <p className="text-muted-foreground">جاري التحميل...</p>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPageIndex((p) => Math.max(0, p - 1))}
                      disabled={currentPageIndex === 0}
                    >
                      <ChevronLeft />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPageIndex((p) => Math.min(pages.length - 1, p + 1))}
                      disabled={currentPageIndex >= pages.length - 1}
                    >
                      <ChevronRight />
                    </Button>
                    <span className="text-sm text-muted-foreground">صفحة {currentPageIndex + 1} من {pages.length || 1}</span>
                  </div>
                  <div>
                    <Button variant="ghost" onClick={() => { setCurrentPageIndex(0); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>
                      اذهب للبداية
                    </Button>
                  </div>
                </div>

                <div className={`mx-auto max-w-3xl bg-white p-8 rounded-2xl border-2 border-muted shadow-lg text-right font-serif mushaf-page ${scriptMode === 'uthmani' ? 'mushaf-font' : ''}`}>
                  <div className={`mushaf-surah-title ${pinned && pinned.surahId === selectedSurah ? 'mushaf-surah-pinned' : ''}`}>سورة {surahs.find((s) => s.id === selectedSurah)?.nameArabic}</div>
                  {current.map((ayah: any) => (
                    <div key={ayah.id} className="mb-6" id={`ayah-${ayah.ayahNumber}`}>
                      <div>
                        <p className="mushaf-ayah" dir="rtl">
                          {pickAyahText(ayah)}
                          {"\u2060" /* word-joiner to keep number attached to preceding text */}
                          {/* show interactive pin if this ayah is pinned */}
                          {pinned && pinned.surahId === (selectedSurah ?? ayah.surahId) && pinned.ayahNumber === ayah.ayahNumber && (
                            <PinMedallion className="mushaf-pin" title="محدد التقدم" onClick={() => {
                              // allow clicking the pin to re-center / re-animate
                              const el = document.getElementById(`ayah-${ayah.ayahNumber}`);
                              if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                            }} />
                          )}
                          <span
                            className="mushaf-verse-number-inline"
                            title={`آية ${ayah.ayahNumber}`}
                            onDoubleClick={async () => {
                              if (!auth.isAuthenticated) {
                                toast('يرجى تسجيل الدخول لحفظ التقدم');
                                return;
                              }
                              try {
                                await saveProgressMutation.mutateAsync({ surahId: ayah.surahId ?? selectedSurah ?? 0, ayahNumber: ayah.ayahNumber });
                                // set pinned to this ayah and ensure only one pin shows
                                setPinned({ surahId: ayah.surahId ?? selectedSurah ?? 0, ayahNumber: ayah.ayahNumber });
                              } catch (e) {
                                // handled in onError
                              }
                            }}
                          >
                            {`﴿${toArabicIndic(ayah.ayahNumber)}﴾`}
                          </span>
                        </p>
                      </div>
                      {ayah.tafsir && (
                        <div className="mt-3 rounded-lg bg-muted/10 p-3">
                          <p className="text-sm text-muted-foreground"><span className="font-semibold">التفسير:</span> {ayah.tafsir}</p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          // قائمة السور
          <div>
            <h2 className="mb-6 text-2xl font-bold text-foreground">السور القرآنية</h2>

            {surahsLoading ? (
              <div className="text-center py-8">
                <p className="text-muted-foreground">جاري التحميل...</p>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {surahs.map((surah) => (
                  <Card
                    key={surah.id}
                    className={`cursor-pointer transition-all hover:shadow-lg hover:border-primary ${pinned && pinned.surahId === surah.id ? 'ring-2 ring-red-300 shadow-xl' : ''}`}
                    onClick={() => setSelectedSurah(surah.id)}
                  >
                    <div className="flex items-center justify-between p-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <h3 className="text-lg font-semibold text-foreground">
                            {surah.nameArabic}
                          </h3>
                          {pinned && pinned.surahId === surah.id && (
                            <PinMedallion className="mushaf-pin" title="مثبت" onClick={(e) => { e.stopPropagation(); setSelectedSurah(surah.id); setTimeout(() => { const el = document.getElementById('ayah-1'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 80); }} />
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {surah.ayahCount} آية • {surah.revelationType}
                        </p>
                      </div>
                      <div className="flex-shrink-0">
                        <div className="rounded-lg bg-primary/10 p-2">
                          <BookOpen className="h-5 w-5 text-primary" />
                        </div>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-border bg-card py-8 mt-12">
        <div className="container text-center">
          <p className="text-sm text-muted-foreground">
            تم التصميم بواسطة <span className="font-semibold text-foreground">أسامة أحمد عبد الله</span>
          </p>
        </div>
      </footer>
    </div>
  );
}
