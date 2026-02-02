import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Search, BookMarked } from "lucide-react";
import { useLocation } from "wouter";

export default function Hadiths() {
  const [, navigate] = useLocation();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedSource, setSelectedSource] = useState<string | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [pageIndex, setPageIndex] = useState(0);
  const pageSize = 10;

  type Hadith = {
    id: number;
    text: string;
    category?: string | null;
    source?: string | null;
    narrator?: string | null;
  };

  // جلب الأحاديث صفحة بخدة من السيرفر
  const pagedQuery = trpc.hadith.getPagedHadiths.useQuery({ page: pageIndex, pageSize });
  const pagedData = pagedQuery.data ?? { items: [], total: 0 };
  const hadithsLoading = pagedQuery.isLoading;

  // جلب الأحاديث حسب الفئة
  const categoryQuery = trpc.hadith.getByCategory.useQuery(
    { category: selectedCategory ?? "" },
    { enabled: selectedCategory !== null }
  );
  const categoryHadiths: Hadith[] = (categoryQuery.data ?? []) as Hadith[];
  const categoryLoading = categoryQuery.isLoading;

  // جلب الأحاديث حسب المصدر
  const sourceQuery = trpc.hadith.getBySource.useQuery(
    { source: selectedSource ?? "" },
    { enabled: selectedSource !== null }
  );
  const sourceHadiths: Hadith[] = (sourceQuery.data ?? []) as Hadith[];
  const sourceLoading = sourceQuery.isLoading;

  // البحث عن أحاديث
  const searchQueryObj = trpc.hadith.search.useQuery(
    { query: searchQuery, category: selectedCategory ?? undefined, source: selectedSource ?? undefined },
    { enabled: isSearching && searchQuery.trim().length > 0 }
  );
  const searchResults: Hadith[] = (searchQueryObj.data ?? []) as Hadith[];
  const searchLoading = searchQueryObj.isLoading;

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      setIsSearching(true);
    }
  };

  const handleClearSearch = () => {
    setSearchQuery("");
    setIsSearching(false);
  };

  // الحصول على الفئات والمصادر من السيرفر
  const categoriesQuery = trpc.hadith.getCategories.useQuery();
  const categories = (categoriesQuery.data ?? []) as string[];
  const sourcesQuery = trpc.hadith.getSources.useQuery();
  const sources = (sourcesQuery.data ?? []) as string[];

  // تحديد الأحاديث المراد عرضها (server-paged)
  // Note: search/category/source still use existing endpoints; prioritize those when active
  let displayHadiths: Hadith[] = pagedData.items as Hadith[];
  let total = pagedData.total;

  if (isSearching && searchQuery.trim()) {
    displayHadiths = searchResults;
    total = searchResults.length;
  } else if (selectedCategory) {
    displayHadiths = categoryHadiths;
    total = categoryHadiths.length;
  } else if (selectedSource) {
    displayHadiths = sourceHadiths;
    total = sourceHadiths.length;
  }

  // pagination values (based on `total` coming from server or local filters)
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const paged = displayHadiths;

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
              <h1 className="text-2xl font-bold text-foreground">الأحاديث النبوية الشريفة</h1>
            </div>
          </div>

          {/* Search Bar */}
          <form onSubmit={handleSearch} className="flex gap-2">
            <div className="flex-1 relative">
              <Input
                type="text"
                placeholder="ابحث عن حديث..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="search-input pl-10"
              />
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            </div>
            <Button type="submit" className="bg-secondary text-secondary-foreground hover:bg-secondary/90">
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
        <div className="grid gap-8 lg:grid-cols-4">
          {/* Sidebar - Categories and Sources */}
          <div className="lg:col-span-1">
            <Card className="p-4 sticky top-4">
              <h3 className="mb-4 text-lg font-semibold text-foreground">الفلترة</h3>

              {/* Categories */}
              <div className="mb-6">
                <h4 className="mb-2 font-semibold text-foreground">الفئات</h4>
                <div className="space-y-2">
                  <Button
                    variant={selectedCategory === null ? "default" : "outline"}
                    size="sm"
                    onClick={() => {
                      setSelectedCategory(null);
                      setSelectedSource(null);
                    }}
                    className="w-full justify-start"
                  >
                    الكل
                  </Button>
                    {categories.map((category) => (
                    <Button
                        key={category}
                      variant={selectedCategory === category ? "default" : "outline"}
                      size="sm"
                      onClick={() => {
                          setSelectedCategory(category);
                        setSelectedSource(null);
                      }}
                      className="w-full justify-start text-right"
                    >
                      {category}
                    </Button>
                  ))}
                </div>
              </div>

              {/* Sources */}
              <div>
                <h4 className="mb-2 font-semibold text-foreground">المصادر</h4>
                <div className="space-y-2">
                  <Button
                    variant={selectedSource === null ? "default" : "outline"}
                    size="sm"
                    onClick={() => {
                      setSelectedSource(null);
                      setSelectedCategory(null);
                    }}
                    className="w-full justify-start"
                  >
                    الكل
                  </Button>
                  {sourcesQuery.isLoading ? (
                    <div className="text-sm text-muted-foreground">جاري التحميل...</div>
                  ) : (
                    sources.map((source) => (
                      <Button
                        key={source}
                        variant={selectedSource === source ? "default" : "outline"}
                        size="sm"
                        onClick={() => {
                          setSelectedSource(source);
                          setSelectedCategory(null);
                        }}
                        className="w-full justify-start text-right"
                      >
                        {source}
                      </Button>
                    ))
                  )}
                </div>
              </div>
            </Card>
          </div>

          {/* Main Content */}
          <div className="lg:col-span-3">
            {hadithsLoading || categoryLoading || sourceLoading || searchLoading ? (
              <div className="text-center py-8">
                <p className="text-muted-foreground">جاري التحميل...</p>
              </div>
            ) : displayHadiths.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-muted-foreground">لم يتم العثور على أحاديث</p>
              </div>
            ) : (
              <div className="space-y-4">
                <h2 className="text-2xl font-bold text-foreground mb-6">
                  {isSearching && searchQuery.trim()
                    ? `نتائج البحث عن "${searchQuery}"`
                    : selectedCategory
                    ? `أحاديث ${selectedCategory}`
                    : selectedSource
                    ? `أحاديث ${selectedSource}`
                    : "جميع الأحاديث"}
                </h2>

                <div className="mb-2 text-sm text-muted-foreground">المجموع: {total} حديث — صفحة {pageIndex+1} من {totalPages}</div>

                {paged.map((hadith) => (
                  <Card key={hadith.id} className="hadith p-6">
                    <div className="space-y-3">
                      <p className="text-lg leading-relaxed text-foreground">
                        {hadith.text}
                      </p>
                      <div className="flex flex-wrap gap-2 pt-3 border-t border-border items-center">
                        <span className="hadith-source">{hadith.source}</span>
                        {hadith.category && (
                          <span className="inline-block rounded bg-accent/10 px-3 py-1 text-sm font-medium text-accent">
                            {hadith.category}
                          </span>
                        )}
                        {hadith.narrator && (
                          <span className="inline-block rounded bg-muted px-3 py-1 text-sm text-muted-foreground">
                            {hadith.narrator}
                          </span>
                        )}
                        {hadith.referenceUrl && (
                          <a href={hadith.referenceUrl} target="_blank" rel="noreferrer" className="ml-auto text-sm text-primary underline">مصدر/مرجع</a>
                        )}
                      </div>
                    </div>
                  </Card>
                ))}

                {/* Pagination controls */}
                <div className="flex items-center justify-between mt-4">
                  <div className="text-sm text-muted-foreground">صفحة {pageIndex+1} من {totalPages}</div>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => setPageIndex((p) => Math.max(0, p - 1))} disabled={pageIndex === 0}>السابق</Button>
                    <Button size="sm" onClick={() => setPageIndex((p) => Math.min(totalPages - 1, p + 1))} disabled={pageIndex >= totalPages - 1}>التالي</Button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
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
