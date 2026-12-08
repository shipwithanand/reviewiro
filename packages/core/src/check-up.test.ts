import { describe, expect, it } from "vitest";
import {
  type CheckUpInput,
  scoreChecks,
  scoreLevel,
  type NeighborFacts,
  type ProfileFacts,
  gradeProfile,
  holidaysFor,
  holidaysWithin,
  industryForPlaceType,
  pointsIfFixed,
  summarize,
} from "./check-up";

const TODAY = "2026-12-07";

function profile(overrides: Partial<ProfileFacts> = {}): ProfileFacts {
  return {
    name: "Maple Street Bistro",
    address: "412 W Jefferson Ave, Naperville, IL 60540, USA",
    primaryType: "restaurant",
    primaryTypeLabel: "Restaurant",
    status: "OPERATIONAL",
    phone: "(630) 555-0100",
    website: "https://maplestreetbistro.com",
    openDays: 7,
    specialHourDates: [],
    rating: 4.6,
    reviewCount: 84,
    reviewDates: ["2026-11-20T10:00:00Z"],
    photoCount: 10,
    ...overrides,
  };
}

function neighbor(overrides: Partial<NeighborFacts> = {}): NeighborFacts {
  return {
    name: "Neighbor",
    primaryType: "restaurant",
    primaryTypeLabel: "Restaurant",
    rating: 4.7,
    reviewCount: 212,
    specialHourDates: [],
    photoCount: 10,
    ...overrides,
  };
}

function run(overrides: Partial<CheckUpInput> = {}, p: Partial<ProfileFacts> = {}) {
  return gradeProfile({
    profile: profile(p),
    neighbors: [neighbor(), neighbor(), neighbor()],
    searchPhrase: "brunch",
    website: "match",
    today: TODAY,
    ...overrides,
  });
}

const grade = (result: ReturnType<typeof run>, id: string) => result.checks.find((c) => c.id === id)?.grade;

describe("gradeProfile", () => {
  it("grades a healthy profile that trails on reviews", () => {
    const result = run();
    expect(grade(result, "review-count")).toBe("worth"); // 84 is under 212 but over a third of it
    expect(grade(result, "rating")).toBe("good");
    expect(grade(result, "category")).toBe("good");
    expect(grade(result, "hours")).toBe("good");
    expect(result.counts).toEqual({ fix: 0, worth: 1, good: 9 });
    expect(result.headline).toBe("Nothing urgent. 1 thing worth fixing.");
  });

  it("fixes review counts under a third of the neighbors'", () => {
    const result = run({}, { reviewCount: 60 });
    expect(grade(result, "review-count")).toBe("fix");
    expect(result.headline).toBe("1 thing to fix first.");
    expect(result.score).toBe(87); // review count is the only fix: 15 of 115 points
    expect(result.level).toBe("Strong profile");
  });

  it("orders fix first, then worth fixing, then looks good", () => {
    const result = run({}, { photoCount: 4, reviewCount: 150 });
    const grades = result.checks.map((c) => c.grade);
    expect(grades).toEqual([...grades].sort((a, b) => ["fix", "worth", "good"].indexOf(a) - ["fix", "worth", "good"].indexOf(b)));
  });

  describe("reviews", () => {
    it("fixes fewer than 20 reviews even with no neighbors", () => {
      expect(grade(run({ neighbors: [] }, { reviewCount: 12 }), "review-count")).toBe("fix");
    });
    it("is worth fixing when below the neighbors' average", () => {
      expect(grade(run({}, { reviewCount: 150 }), "review-count")).toBe("worth");
    });
    it("is good when level with neighbors", () => {
      expect(grade(run({}, { reviewCount: 220 }), "review-count")).toBe("good");
    });
    it("fixes no reviews and skips rating and recency", () => {
      const result = run({}, { reviewCount: 0, rating: null, reviewDates: [] });
      expect(grade(result, "review-count")).toBe("fix");
      expect(grade(result, "rating")).toBeUndefined();
      expect(grade(result, "recent-reviews")).toBeUndefined();
    });
  });

  describe("rating", () => {
    it("fixes a rating under 4.0", () => {
      expect(grade(run({}, { rating: 3.8 }), "rating")).toBe("fix");
    });
    it("is worth fixing when clearly below neighbors", () => {
      expect(grade(run({ neighbors: [neighbor({ rating: 4.9 })] }, { rating: 4.5, reviewCount: 300 }), "rating")).toBe("worth");
    });
  });

  describe("recent reviews", () => {
    it("never says fix first, and explains what we can't see", () => {
      const check = run({}, { reviewDates: ["2026-01-02T00:00:00Z"] }).checks.find((c) => c.id === "recent-reviews")!;
      expect(check.grade).toBe("worth");
      expect(check.caveat).toMatch(/only shows us 5/);
    });
  });

  describe("category", () => {
    it("fixes a generic category", () => {
      expect(grade(run({}, { primaryType: "establishment", primaryTypeLabel: "Establishment" }), "category")).toBe("fix");
    });
    it("fixes a missing category", () => {
      expect(grade(run({}, { primaryType: null, primaryTypeLabel: null }), "category")).toBe("fix");
    });
    it("is worth fixing when the top businesses all use a different one", () => {
      const others = [1, 2, 3].map(() => neighbor({ primaryType: "brunch_restaurant", primaryTypeLabel: "Brunch restaurant" }));
      const check = run({ neighbors: others }).checks.find((c) => c.id === "category")!;
      expect(check.grade).toBe("worth");
      expect(check.title).toContain("Brunch restaurant");
    });
  });

  describe("hours", () => {
    it("fixes missing hours", () => {
      expect(grade(run({}, { openDays: null }), "hours")).toBe("fix");
    });
    it("fixes a holiday in the next week without special hours", () => {
      const check = run({ today: "2026-12-20" }).checks.find((c) => c.id === "hours")!;
      expect(check.grade).toBe("fix");
      expect(check.title).toBe("Your Christmas Eve and Christmas Day hours aren't set");
    });
    it("is good when the holidays this week have special hours", () => {
      const result = run({ today: "2026-12-20" }, { specialHourDates: ["2026-12-24", "2026-12-25"] });
      expect(grade(result, "hours")).toBe("good");
    });
    it("doesn't judge holidays more than a week away", () => {
      expect(grade(run({ today: "2026-12-07" }), "hours")).toBe("good");
    });
  });

  describe("contact", () => {
    it("fixes a business marked closed", () => {
      expect(grade(run({}, { status: "CLOSED_TEMPORARILY" }), "contact")).toBe("fix");
    });
    it("fixes a missing phone", () => {
      expect(grade(run({}, { phone: null }), "contact")).toBe("fix");
    });
    it("is worth fixing with no website", () => {
      expect(grade(run({ website: "none" }, { website: null }), "contact")).toBe("worth");
    });
  });

  describe("photos and website", () => {
    it("grades photos by what Google shows (at most 10)", () => {
      expect(grade(run({}, { photoCount: 0 }), "photos")).toBe("fix");
      expect(grade(run({}, { photoCount: 6 }), "photos")).toBe("worth");
      expect(grade(run({}, { photoCount: 10 }), "photos")).toBe("good");
    });
    it("skips the website check when we couldn't read it", () => {
      expect(grade(run({ website: "unreadable" }), "website")).toBeUndefined();
      expect(grade(run({ website: "mismatch" }), "website")).toBe("worth");
    });
  });
});

describe("comparison", () => {
  it("says plainly when they have more reviews", () => {
    const { comparison } = run();
    expect(comparison.summary).toBe("Your rating is about the same, but they have 2.5 times more reviews.");
    expect(comparison.neighbors).toMatchObject({ reviewCount: 212, rating: 4.7 });
  });
  it("says when you're ahead", () => {
    const { comparison } = run({}, { reviewCount: 400, rating: 4.9 });
    expect(comparison.summary).toBe("Your rating is higher, and you have more reviews. You're ahead of the top businesses for this search.");
  });
  it("handles no neighbors", () => {
    expect(run({ neighbors: [] }).comparison.summary).toMatch(/couldn't find/);
  });
  it("only reports holiday hours when a holiday is this week", () => {
    expect(run().comparison.you.holidayHours).toBeNull();
    const week = run({ today: "2026-12-20", neighbors: [neighbor({ specialHourDates: ["2026-12-24", "2026-12-25"] }), neighbor()] });
    expect(week.comparison.you.holidayHours).toBe(false);
    expect(week.comparison.neighbors.holidayHours).toBe("1 of 2");
  });
});

describe("summarize", () => {
  it("names the level and the next step", () => {
    expect(summarize({ fix: 3, worth: 1, good: 4 })).toEqual({ level: "Needs attention", headline: "3 things to fix first." });
    expect(summarize({ fix: 0, worth: 2, good: 6 })).toEqual({ level: "Looking good", headline: "Nothing urgent. 2 things worth fixing." });
    expect(summarize({ fix: 0, worth: 0, good: 8 })).toEqual({ level: "In great shape", headline: "Everything we can see looks good." });
  });
});

describe("holidays", () => {
  it("finds the moving holidays", () => {
    const h = Object.fromEntries(holidaysFor(2026).map((x) => [x.name, x.date]));
    expect(h["Thanksgiving"]).toBe("2026-11-26");
    expect(h["Memorial Day"]).toBe("2026-05-25");
    expect(h["Labor Day"]).toBe("2026-09-07");
  });
  it("looks across the new year", () => {
    expect(holidaysWithin("2026-12-28", 7).map((h) => h.name)).toEqual(["New Year's Eve", "New Year's Day"]);
  });
});

describe("industryForPlaceType", () => {
  it("guesses the rule pack", () => {
    expect(industryForPlaceType("dentist")).toBe("dental");
    expect(industryForPlaceType("brunch_restaurant")).toBe("restaurant");
    expect(industryForPlaceType("hardware_store")).toBe("retail");
    expect(industryForPlaceType("plumber")).toBe("home_services");
    expect(industryForPlaceType("lawyer")).toBe("law");
    expect(industryForPlaceType("hair_salon")).toBe("other");
    expect(industryForPlaceType(null)).toBe("other");
  });
});

describe("scoreChecks", () => {
  it("weights checks and gives half points for worth fixing", () => {
    expect(scoreChecks([{ id: "category", grade: "good" }, { id: "website", grade: "fix" }])).toBe(80);
    expect(scoreChecks([{ id: "hours", grade: "worth" }])).toBe(50);
  });
  it("leaves out checks we couldn't run instead of counting them as zero", () => {
    const all = run({ website: "unreadable" });
    expect(all.checks.some((c) => c.id === "website")).toBe(false);
    expect(all.score).toBe(scoreChecks(all.checks));
  });
  it("is 100 when everything we can see looks good", () => {
    expect(run({}, { reviewCount: 300, rating: 4.8 }).score).toBe(100);
  });
  it("names the bands", () => {
    expect(scoreLevel(90)).toBe("Strong profile");
    expect(scoreLevel(70)).toBe("Good, with room to grow");
    expect(scoreLevel(50)).toBe("Needs some work");
    expect(scoreLevel(20)).toBe("Needs attention");
  });
});

describe("name check", () => {
  const name = (n: string) => run({}, { name: n }).checks.find((c) => c.id === "name")!;
  it("passes a plain name", () => expect(name("Maple Street Bistro").grade).toBe("good"));
  it("flags ad words as fix first", () => {
    expect(name("Best Brunch Naperville Near Me").grade).toBe("fix");
    expect(name("Maple Street Bistro 630-555-0100").grade).toBe("fix");
  });
  it("gently flags extra words after a dash or bar", () => {
    const check = name("Madras Idli Kadai - Fremont");
    expect(check.grade).toBe("worth");
    expect(check.title).toContain("Fremont");
    expect(name("Joe's Plumbing | Drain Cleaning").grade).toBe("worth");
  });
  it("gently flags all capitals", () => expect(name("MAPLE STREET BISTRO").grade).toBe("worth"));
  it("doesn't flag a hyphenated word", () => expect(name("Mother-in-Law's Kimchi").grade).toBe("good"));
});

describe("address check", () => {
  const address = (p: Partial<ProfileFacts>) => run({}, p).checks.find((c) => c.id === "address")!;
  it("passes a full street address", () => expect(address({}).grade).toBe("good"));
  it("passes a service-area business with no address", () => expect(address({ address: null, serviceArea: true }).grade).toBe("good"));
  it("flags a missing address as fix first", () => expect(address({ address: null }).grade).toBe("fix"));
  it("flags a partial address", () => expect(address({ address: "Naperville, IL, USA" }).grade).toBe("worth"));
});

describe("points if fixed", () => {
  it("gives each fix the points it would add, and 0 to good checks", () => {
    const result = run({}, { reviewCount: 5 });
    const reviews = result.checks.find((c) => c.id === "review-count")!;
    expect(reviews.grade).toBe("fix");
    expect(reviews.gain).toBe(13); // 15 of 115 possible points
    expect(result.checks.filter((c) => c.grade === "good").every((c) => c.gain === 0)).toBe(true);
  });
  it("gives half the points for worth fixing", () => {
    const all = [{ id: "category" as const, grade: "worth" as const }, { id: "website" as const, grade: "good" as const }];
    expect(pointsIfFixed(all[0]!, all)).toBe(40); // 10 of 25
  });
});
