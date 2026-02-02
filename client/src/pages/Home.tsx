import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { BookOpen, MessageCircle, Lightbulb, BarChart3, LogOut, Sun, Moon } from "lucide-react";
import { useTheme } from "@/contexts/ThemeContext";
import { getLoginUrl } from "@/const";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";

export default function Home() {
  const { user, loading, isAuthenticated, logout } = useAuth();
  const [, navigate] = useLocation();
  

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/10">
      {/* Header */}
      <header className="border-b border-border bg-card shadow-sm">
        <div className="container flex items-center justify-between py-4">
          <div className="flex items-center gap-3">
            {/* Logo area: put your custom photo into client/public/photo_2026-02-02_14-21-10.jpg
                A fallback SVG (`/logo.svg`) is provided and will be shown if the photo is missing. */}
            <div className="overflow-hidden rounded-lg bg-white p-1 shadow-2xl ring-1 ring-primary/10 dark:ring-primary/30" style={{ width: 96, height: 96, position: 'relative' }}>
              <img
                src="/photo_2026-02-02_14-21-10.jpg"
                alt="منصة نصائح الدينية"
                className="h-full w-full object-cover"
                style={{ position: 'absolute', inset: 0 }}
                onError={(e) => {
                  // hide missing photo and reveal fallback SVG
                  const img = e.currentTarget as HTMLImageElement;
                  img.style.display = "none";
                  const svg = img.parentElement?.querySelector('#svgLogo') as HTMLImageElement | null;
                  if (svg) svg.style.display = 'block';
                }}
              />
              <img
                id="svgLogo"
                src="/logo.svg"
                alt="نصائح الدينية - شعار"
                className="h-full w-full object-cover"
                style={{ display: 'none', position: 'absolute', inset: 0 }}
              />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-foreground">نصائح الدينية</h1>
              <p className="text-sm text-muted-foreground">منصة تعليمية دينية</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {/* Dark mode toggle + auth area */}
            <HeaderThemeToggle />
            {isAuthenticated && user ? (
              <div className="flex items-center gap-3">
                <span className="text-sm font-medium text-foreground">{user.name}</span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleLogout}
                  className="flex items-center gap-2"
                >
                  <LogOut className="h-4 w-4" />
                  تسجيل الخروج
                </Button>
              </div>
            ) : (
              <Button
                onClick={() => (window.location.href = getLoginUrl())}
                className="bg-primary text-primary-foreground hover:bg-primary/90 flex items-center gap-2"
              >
                تسجيل الدخول
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container py-12">
        {/* Welcome Section */}
        <div className="mb-12 text-center">
          <h2 className="mb-4 text-4xl font-bold text-foreground">
            أهلاً وسهلاً في منصة نصائح الدينية
          </h2>
          <p className="mx-auto max-w-2xl text-lg text-muted-foreground">
            منصة تعليمية شاملة لقراءة القرآن الكريم والأحاديث النبوية الشريفة مع التفسير والشرح المبسط
          </p>
        </div>

        {/* Activities Grid */}
        <div className="mb-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {/* Read Quran */}
          <Card className="group cursor-pointer transition-all hover:shadow-lg hover:border-primary">
            <div className="flex flex-col items-center gap-4 p-6 text-center">
              <div className="rounded-lg bg-primary/10 p-4 transition-colors group-hover:bg-primary/20">
                <BookOpen className="h-8 w-8 text-primary" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-foreground">قراءة القرآن</h3>
                <p className="mt-2 text-sm text-muted-foreground">
                  اقرأ القرآن الكريم بالكامل مع التفسير المبسط
                </p>
              </div>
              <Button
                onClick={() => navigate("/quran")}
                variant="outline"
                className="mt-4 w-full"
              >
                ابدأ الآن
              </Button>
            </div>
          </Card>

          {/* Hadiths */}
          <Card className="group cursor-pointer transition-all hover:shadow-lg hover:border-secondary">
            <div className="flex flex-col items-center gap-4 p-6 text-center">
              <div className="rounded-lg bg-secondary/10 p-4 transition-colors group-hover:bg-secondary/20">
                <MessageCircle className="h-8 w-8 text-secondary" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-foreground">الأحاديث النبوية</h3>
                <p className="mt-2 text-sm text-muted-foreground">
                  اطلع على الأحاديث الصحيحة من أمهات الكتب
                </p>
              </div>
              <Button
                onClick={() => navigate("/hadiths")}
                variant="outline"
                className="mt-4 w-full"
              >
                استكشف
              </Button>
            </div>
          </Card>

          {/* Daily Tips */}
          <Card className="group cursor-pointer transition-all hover:shadow-lg hover:border-accent">
            <div className="flex flex-col items-center gap-4 p-6 text-center">
              <div className="rounded-lg bg-accent/10 p-4 transition-colors group-hover:bg-accent/20">
                <Lightbulb className="h-8 w-8 text-accent" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-foreground">نصائح يومية</h3>
                <p className="mt-2 text-sm text-muted-foreground">
                  اكتشف نصيحة دينية جديدة كل يوم
                </p>
              </div>
              <Button
                onClick={() => navigate("/daily-tips")}
                variant="outline"
                className="mt-4 w-full"
              >
                شاهد اليوم
              </Button>
            </div>
          </Card>

          {/* Statistics */}
          {isAuthenticated && (
            <Card className="group cursor-pointer transition-all hover:shadow-lg hover:border-primary">
              <div className="flex flex-col items-center gap-4 p-6 text-center">
                <div className="rounded-lg bg-primary/10 p-4 transition-colors group-hover:bg-primary/20">
                  <BarChart3 className="h-8 w-8 text-primary" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-foreground">إحصائياتي</h3>
                  <p className="mt-2 text-sm text-muted-foreground">
                    تابع تقدمك وإحصائيات قراءتك
                  </p>
                </div>
                <Button
                  onClick={() => navigate("/statistics")}
                  variant="outline"
                  className="mt-4 w-full"
                >
                  عرض التقدم
                </Button>
              </div>
            </Card>
          )}
        </div>

        {/* Features Section */}
        <div className="mb-12 rounded-lg bg-card p-8 shadow-sm">
          <h3 className="mb-6 text-2xl font-bold text-foreground">المميزات الرئيسية</h3>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <div className="flex gap-3">
              <div className="flex-shrink-0">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
                  <span className="text-sm font-bold text-primary">✓</span>
                </div>
              </div>
              <div>
                <h4 className="font-semibold text-foreground">القرآن الكريم الكامل</h4>
                <p className="text-sm text-muted-foreground">
                  جميع السور مع التفسير المبسط
                </p>
              </div>
            </div>

            <div className="flex gap-3">
              <div className="flex-shrink-0">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-secondary/10">
                  <span className="text-sm font-bold text-secondary">✓</span>
                </div>
              </div>
              <div>
                <h4 className="font-semibold text-foreground">أحاديث موثوقة</h4>
                <p className="text-sm text-muted-foreground">
                  من أصح مصادر السنة النبوية
                </p>
              </div>
            </div>

            <div className="flex gap-3">
              <div className="flex-shrink-0">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent/10">
                  <span className="text-sm font-bold text-accent">✓</span>
                </div>
              </div>
              <div>
                <h4 className="font-semibold text-foreground">بحث متقدم</h4>
                <p className="text-sm text-muted-foreground">
                  ابحث بسهولة عن أي آية أو حديث
                </p>
              </div>
            </div>

            <div className="flex gap-3">
              <div className="flex-shrink-0">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
                  <span className="text-sm font-bold text-primary">✓</span>
                </div>
              </div>
              <div>
                <h4 className="font-semibold text-foreground">تتبع التقدم</h4>
                <p className="text-sm text-muted-foreground">
                  احفظ موضع القراءة وتابع تقدمك
                </p>
              </div>
            </div>

            <div className="flex gap-3">
              <div className="flex-shrink-0">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-secondary/10">
                  <span className="text-sm font-bold text-secondary">✓</span>
                </div>
              </div>
              <div>
                <h4 className="font-semibold text-foreground">نصائح يومية</h4>
                <p className="text-sm text-muted-foreground">
                  تلقَّ نصيحة دينية مختارة يومياً
                </p>
              </div>
            </div>

            <div className="flex gap-3">
              <div className="flex-shrink-0">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent/10">
                  <span className="text-sm font-bold text-accent">✓</span>
                </div>
              </div>
              <div>
                <h4 className="font-semibold text-foreground">واجهة سهلة</h4>
                <p className="text-sm text-muted-foreground">
                  تصميم احترافي وسهل الاستخدام
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-border bg-card py-8">
        <div className="container text-center">
          <p className="text-sm text-muted-foreground">
            تم التصميم بواسطة <span className="font-semibold text-foreground">أسامة أحمد عبد الله</span>
          </p>
          <div className="mt-2 flex items-center justify-center gap-3 text-sm text-muted-foreground">
              <img
                src="/photo_2026-02-02_14-21-10.jpg"
                alt="بيوت شباب سوكنه"
                className="h-20 w-20 md:h-24 md:w-24 rounded shadow-2xl ring-1 ring-primary/10"
                style={{ objectFit: 'cover' }}
              />
            <p>
              © 2026 منصة نصائح الدينية. جميع الحقوق لصالح <span className="font-semibold">بيوت شباب سوكنه</span>.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}

function HeaderThemeToggle() {
  // lazy-import hook to avoid top-level hook usage issues inside file-scope helper
  // use the ThemeContext hook
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const { theme, toggleTheme, switchable } = useTheme();

  if (!switchable || !toggleTheme) return null;

  const isDark = theme === "dark";

  return (
    <button
      aria-label="تبديل الوضع الداكن"
      className="inline-flex items-center justify-center rounded-full p-2 hover:shadow-lg transition-shadow shadow-lg"
      onClick={() => toggleTheme()}
      title={isDark ? "الوضع الفاتح" : "الوضع الداكن"}
    >
      {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
    </button>
  );
}
