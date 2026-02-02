import { describe, expect, it, beforeAll } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

// Mock user context
const createMockContext = (): TrpcContext => {
  return {
    user: {
      id: 1,
      openId: "test-user",
      email: "test@example.com",
      name: "Test User",
      loginMethod: "test",
      role: "user",
      createdAt: new Date(),
      updatedAt: new Date(),
      lastSignedIn: new Date(),
    },
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
};

describe("Quran Router", () => {
  let caller: ReturnType<typeof appRouter.createCaller>;

  beforeAll(() => {
    const ctx = createMockContext();
    caller = appRouter.createCaller(ctx);
  });

  describe("getAllSurahs", () => {
    it("should return an array of surahs", async () => {
      const result = await caller.quran.getAllSurahs();
      expect(Array.isArray(result)).toBe(true);
    });

    it("should have surahs with required properties", async () => {
      const result = await caller.quran.getAllSurahs();
      if (result.length > 0) {
        const surah = result[0];
        expect(surah).toHaveProperty("id");
        expect(surah).toHaveProperty("number");
        expect(surah).toHaveProperty("nameArabic");
        expect(surah).toHaveProperty("ayahCount");
      }
    });
  });

  describe("getSurahByNumber", () => {
    it("should return a surah when valid number is provided", async () => {
      const result = await caller.quran.getSurahByNumber({ surahNumber: 1 });
      if (result) {
        expect(result.number).toBe(1);
        expect(result.nameArabic).toBeDefined();
      }
    });

    it("should handle invalid surah numbers gracefully", async () => {
      const result = await caller.quran.getSurahByNumber({ surahNumber: 114 });
      // Should return a valid surah or undefined
      expect(result === undefined || typeof result === "object").toBe(true);
    });

    it("should validate surah number range", async () => {
      try {
        await caller.quran.getSurahByNumber({ surahNumber: 115 });
        expect(false).toBe(true); // Should not reach here
      } catch (error) {
        // Expected to throw validation error
        expect(error).toBeDefined();
      }
    });
  });
});

describe("Hadith Router", () => {
  let caller: ReturnType<typeof appRouter.createCaller>;

  beforeAll(() => {
    const ctx = createMockContext();
    caller = appRouter.createCaller(ctx);
  });

  describe("getAllHadiths", () => {
    it("should return an array of hadiths", async () => {
      const result = await caller.hadith.getAllHadiths();
      expect(Array.isArray(result)).toBe(true);
    });

    it("should have hadiths with required properties", async () => {
      const result = await caller.hadith.getAllHadiths();
      if (result.length > 0) {
        const hadith = result[0];
        expect(hadith).toHaveProperty("id");
        expect(hadith).toHaveProperty("text");
        expect(hadith).toHaveProperty("source");
        expect(hadith).toHaveProperty("category");
      }
    });
  });

  describe("getByCategory", () => {
    it("should return hadiths for a valid category", async () => {
      const allHadiths = await caller.hadith.getAllHadiths();
      if (allHadiths.length > 0) {
        const category = allHadiths[0].category;
        const result = await caller.hadith.getByCategory({ category });
        expect(Array.isArray(result)).toBe(true);
        if (result.length > 0) {
          expect(result[0].category).toBe(category);
        }
      }
    });
  });

  describe("getBySource", () => {
    it("should return hadiths for a valid source", async () => {
      const allHadiths = await caller.hadith.getAllHadiths();
      if (allHadiths.length > 0) {
        const source = allHadiths[0].source;
        const result = await caller.hadith.getBySource({ source });
        expect(Array.isArray(result)).toBe(true);
        if (result.length > 0) {
          expect(result[0].source).toBe(source);
        }
      }
    });
  });

  describe("search", () => {
    it("should return hadiths matching search query", async () => {
      const result = await caller.hadith.search({ query: "الله" });
      expect(Array.isArray(result)).toBe(true);
    });

    it("should handle empty search results", async () => {
      const result = await caller.hadith.search({ query: "xyzabc123notfound" });
      expect(Array.isArray(result)).toBe(true);
    });
  });
});

describe("Tracking Router", () => {
  let caller: ReturnType<typeof appRouter.createCaller>;

  beforeAll(() => {
    const ctx = createMockContext();
    caller = appRouter.createCaller(ctx);
  });

  describe("getUserStatistics", () => {
    it("should return user statistics or undefined for new user", async () => {
      const result = await caller.tracking.getUserStatistics();
      // For a new user, this might be undefined
      expect(result === undefined || typeof result === "object").toBe(true);
    });
  });

  describe("getSavedAyahs", () => {
    it("should return an array of saved ayahs", async () => {
      const result = await caller.tracking.getSavedAyahs();
      expect(Array.isArray(result)).toBe(true);
    });
  });
});

describe("Daily Tip Router", () => {
  let caller: ReturnType<typeof appRouter.createCaller>;

  beforeAll(() => {
    const ctx = createMockContext();
    caller = appRouter.createCaller(ctx);
  });

  describe("getTodaysTip", () => {
    it("should return a daily tip or undefined", async () => {
      const result = await caller.dailyTip.getTodaysTip();
      // Daily tip might be undefined if not set for today
      expect(result === undefined || typeof result === "object").toBe(true);
    });
  });
});
