import { describe, expect, test } from "bun:test";
import { filter } from "../src/filter/filter";

// Helper function to normalize whitespace for easier string comparison
function normalizeWhitespace(str: string): string {
  return str.replace(/\s+/g, " ").trim();
}

describe("Meilisearch Filter Builder", () => {
  describe("Basic filtering", () => {
    test("should create a simple equals filter", () => {
      const result = filter()
        .for("tracks")
        .where("artist_id")
        .equals("123")
        .build();

      expect(result).toBe("artist_id = 123");
    });

    test("should create a not equals filter", () => {
      const result = filter()
        .for("tracks")
        .where("artist_id")
        .notEquals("123")
        .build();

      expect(result).toBe("artist_id != 123");
    });

    test("should create a filter with multiple conditions", () => {
      const result = filter()
        .for("tracks")
        .where("artist_id")
        .equals("123")
        .where("duration")
        .greaterThan(180)
        .build();

      expect(result).toBe("artist_id = 123 AND duration > 180");
    });

    test("should handle empty filters", () => {
      const result = filter().for("tracks").build();

      expect(result).toBe("");
    });
  });

  describe("Comparison operators", () => {
    test("should create a greater than filter", () => {
      const result = filter()
        .for("tracks")
        .where("duration")
        .greaterThan(180)
        .build();

      expect(result).toBe("duration > 180");
    });

    test("should create a greater than or equal filter", () => {
      const result = filter()
        .for("tracks")
        .where("duration")
        .greaterThanOrEqual(180)
        .build();

      expect(result).toBe("duration >= 180");
    });

    test("should create a less than filter", () => {
      const result = filter()
        .for("tracks")
        .where("duration")
        .lessThan(180)
        .build();

      expect(result).toBe("duration < 180");
    });

    test("should create a less than or equal filter", () => {
      const result = filter()
        .for("tracks")
        .where("duration")
        .lessThanOrEqual(180)
        .build();

      expect(result).toBe("duration <= 180");
    });

    test("should create a between (range) filter", () => {
      const result = filter()
        .for("tracks")
        .where("duration")
        .between(120, 180)
        .build();

      expect(result).toBe("duration 120 TO 180");
    });
  });

  describe("Existence operators", () => {
    test("should create an exists filter", () => {
      const result = filter()
        .for("tracks")
        .where("collaborators.name")
        .exists()
        .build();

      expect(result).toBe("collaborators.name EXISTS");
    });

    test("should create a not exists filter", () => {
      const result = filter()
        .for("tracks")
        .where("collaborators.handle")
        .notExists()
        .build();

      expect(result).toBe("collaborators.handle NOT EXISTS");
    });

    test("should create an is empty filter", () => {
      const result = filter()
        .for("tracks")
        .where("collaborators.id")
        .isEmpty()
        .build();

      expect(result).toBe("collaborators.id IS EMPTY");
    });

    test("should create an is not empty filter", () => {
      const result = filter()
        .for("tracks")
        .where("collaborators.name")
        .isNotEmpty()
        .build();

      expect(result).toBe("collaborators.name IS NOT EMPTY");
    });

    test("should create an is null filter", () => {
      const result = filter()
        .for("tracks")
        .where("payout_address")
        .isNull()
        .build();

      expect(result).toBe("payout_address IS NULL");
    });

    test("should create an is not null filter", () => {
      const result = filter()
        .for("tracks")
        .where("payout_address")
        .isNotNull()
        .build();

      expect(result).toBe("payout_address IS NOT NULL");
    });
  });

  describe("Array operators", () => {
    test("should create an in filter", () => {
      const result = filter()
        .for("tracks")
        .where("artist_id")
        .in(["123", "456", "789"])
        .build();

      expect(result).toBe("artist_id IN [123, 456, 789]");
    });

    test("should create a not in filter", () => {
      const result = filter()
        .for("tracks")
        .where("artist_id")
        .notIn(["123", "456", "789"])
        .build();

      expect(result).toBe("artist_id NOT IN [123, 456, 789]");
    });
  });

  describe("Text operators", () => {
    test("should create a contains filter", () => {
      const result = filter()
        .for("tracks")
        .where("artist.name")
        .contains("Smith")
        .build();

      expect(result).toBe("artist.name CONTAINS Smith");
    });

    test("should create a contains filter with spaced string", () => {
      const result = filter()
        .for("tracks")
        .where("artist.name")
        .contains("John Smith")
        .build();

      expect(result).toBe('artist.name CONTAINS "John Smith"');
    });

    test("should create a not contains filter", () => {
      const result = filter()
        .for("tracks")
        .where("artist.name")
        .notContains("Smith")
        .build();

      expect(result).toBe("artist.name NOT CONTAINS Smith");
    });

    test("should create a starts with filter", () => {
      const result = filter()
        .for("tracks")
        .where("artist.name")
        .startsWith("Smith")
        .build();

      expect(result).toBe("artist.name STARTS WITH Smith");
    });

    test("should create a not starts with filter", () => {
      const result = filter()
        .for("tracks")
        .where("artist.name")
        .notStartsWith("Smith")
        .build();

      expect(result).toBe("artist.name NOT STARTS WITH Smith");
    });
  });

  describe("Logical operators", () => {
    test("should create a filter with AND grouping", () => {
      const result = filter()
        .for("users")
        .where("isArtist")
        .equals(true)
        .and((f) =>
          f
            .where("created_at")
            .greaterThan("2023-01-01")
            .where("created_at")
            .lessThan("2023-12-31"),
        )
        .build();

      const expected =
        "isArtist = true AND (created_at > 2023-01-01 AND created_at < 2023-12-31)";
      expect(normalizeWhitespace(result)).toBe(normalizeWhitespace(expected));
    });

    test("should create a filter with OR grouping", () => {
      const result = filter()
        .for("tracks")
        .where("artist_id")
        .equals("123")
        .or((f) =>
          f
            .where("collaborators.id")
            .equals("123")
            .where("artist.name")
            .contains("Smith"),
        )
        .build();

      const expected =
        "artist_id = 123 OR (collaborators.id = 123 AND artist.name CONTAINS Smith)";
      expect(normalizeWhitespace(result)).toBe(normalizeWhitespace(expected));
    });

    test("should create a filter with nested AND/OR grouping", () => {
      const result = filter()
        .for("tracks")
        .where("price")
        .isNotNull()
        .and((f) =>
          f
            .where("price")
            .greaterThanOrEqual(5)
            .where("price")
            .lessThanOrEqual(20),
        )
        .or((f) =>
          f
            .where("artist.name")
            .contains("Smith")
            .and((inner) =>
              inner
                .where("tags.name")
                .in(["Pop", "Rock", "Jazz"])
                .where("duration")
                .greaterThan(180),
            ),
        )
        .build();

      const expected =
        "price IS NOT NULL AND (price >= 5 AND price <= 20) OR " +
        "(artist.name CONTAINS Smith AND (tags.name IN [Pop, Rock, Jazz] AND duration > 180))";
      expect(normalizeWhitespace(result)).toBe(normalizeWhitespace(expected));
    });

    test("should handle empty groups correctly", () => {
      const result = filter()
        .for("tracks")
        .where("artist_id")
        .equals("123")
        .and((f) => f) // Empty group
        .build();

      expect(result).toBe("artist_id = 123");
    });
  });

  describe("Value formatting", () => {
    test("should handle string values correctly", () => {
      const result = filter()
        .for("tracks")
        .where("artist.name")
        .equals("John Smith")
        .build();

      expect(result).toBe('artist.name = "John Smith"');
    });

    test("should handle number values correctly", () => {
      const result = filter()
        .for("tracks")
        .where("duration")
        .equals(180)
        .build();

      expect(result).toBe("duration = 180");
    });

    test("should handle boolean values correctly", () => {
      const result = filter()
        .for("tracks")
        .where("private")
        .equals(true)
        .build();

      expect(result).toBe("private = true");
    });

    test("should handle null values correctly", () => {
      const result = filter()
        .for("tracks")
        .where("payout_address")
        .equals(null)
        .build();

      expect(result).toBe("payout_address = null");
    });

    test("should handle array values correctly", () => {
      const result = filter()
        .for("tracks")
        .where("artist_id")
        .in(["123", "456", "789"])
        .build();

      expect(result).toBe("artist_id IN [123, 456, 789]");
    });

    test("should escape strings with double quotes", () => {
      const result = filter()
        .for("tracks")
        .where("title")
        .equals('This is a "quoted" string')
        .build();

      expect(result).toBe("title = 'This is a \"quoted\" string'");
    });

    test("should escape strings with single quotes", () => {
      const result = filter()
        .for("tracks")
        .where("title")
        .equals("This is a 'quoted' string")
        .build();

      expect(result).toBe("title = \"This is a 'quoted' string\"");
    });

    test("should escape strings with both quote types", () => {
      const result = filter()
        .for("tracks")
        .where("title")
        .equals("This has \"double\" and 'single' quotes")
        .build();

      // Should escape the double quotes
      expect(result).toBe(
        'title = "This has \\"double\\" and \'single\' quotes"',
      );
    });

    test("should quote reserved words in strings", () => {
      const result = filter()
        .for("tracks")
        .where("title")
        .equals("AND")
        .build();

      expect(result).toBe('title = "AND"');
    });
  });

  describe("User scenarios", () => {
    test("scenario: filtering by artist and duration", () => {
      const result = filter()
        .for("tracks")
        .where("artist_id")
        .equals("123")
        .where("duration")
        .greaterThan(180)
        .build();

      expect(result).toBe("artist_id = 123 AND duration > 180");
    });

    test("scenario: date range filtering", () => {
      const result = filter()
        .for("releases")
        .where("created_at")
        .between("2023-01-01", "2023-12-31")
        .build();

      expect(result).toBe("created_at 2023-01-01 TO 2023-12-31");
    });

    test("scenario: complex pricing filter", () => {
      const result = filter()
        .for("tracks")
        .where("price")
        .isNotNull()
        .and((f) =>
          f
            .where("price")
            .greaterThanOrEqual(5)
            .where("price")
            .lessThanOrEqual(20),
        )
        .or((f) => f.where("price").equals(0))
        .build();

      const expected =
        "price IS NOT NULL AND (price >= 5 AND price <= 20) OR price = 0";
      expect(normalizeWhitespace(result)).toBe(normalizeWhitespace(expected));
    });

    test("scenario: finding artists by multiple conditions", () => {
      const result = filter()
        .for("users")
        .where("isArtist")
        .equals(true)
        .and((f) =>
          f
            .where("created_at")
            .greaterThan("2023-01-01")
            .or((inner) =>
              inner
                .where("is_label")
                .equals(true)
                .and((nested) => nested.where("is_c2_artist").equals(true)),
            ),
        )
        .build();

      const expected =
        "isArtist = true AND (created_at > 2023-01-01 OR (is_label = true AND is_c2_artist = true))";
      expect(normalizeWhitespace(result)).toBe(normalizeWhitespace(expected));
    });
  });

  describe("Release date filtering", () => {
    test("should filter out future releases for tracks", () => {
      const currentTimestamp = new Date().toISOString();
      const result = filter()
        .for("tracks")
        .where("release_date")
        .lessThanOrEqual(currentTimestamp)
        .where("private")
        .equals(false)
        .where("is_hidden_by_catalog")
        .equals(false)
        .build();

      const expected = `release_date <= ${currentTimestamp} AND private = false AND is_hidden_by_catalog = false`;
      expect(normalizeWhitespace(result)).toBe(normalizeWhitespace(expected));
    });

    test("should filter out future releases for releases", () => {
      const currentTimestamp = new Date().toISOString();
      const result = filter()
        .for("releases")
        .where("release_date")
        .lessThanOrEqual(currentTimestamp)
        .where("is_hidden_by_catalog")
        .equals(false)
        .where("is_hidden_by_artist")
        .equals(false)
        .build();

      const expected = `release_date <= ${currentTimestamp} AND is_hidden_by_catalog = false AND is_hidden_by_artist = false`;
      expect(normalizeWhitespace(result)).toBe(normalizeWhitespace(expected));
    });

    test("should filter tracks by release date and privacy", () => {
      const result = filter()
        .for("tracks")
        .where("release_date")
        .lessThan("2024-01-01T00:00:00.000Z")
        .where("private")
        .equals(false)
        .build();

      const expected =
        "release_date < 2024-01-01T00:00:00.000Z AND private = false";
      expect(normalizeWhitespace(result)).toBe(normalizeWhitespace(expected));
    });

    test("should combine release date filter with other conditions", () => {
      const result = filter()
        .for("tracks")
        .where("artist_id")
        .equals("123")
        .where("release_date")
        .lessThanOrEqual("2024-12-19T15:30:00.000Z")
        .where("private")
        .equals(false)
        .build();

      const expected =
        "artist_id = 123 AND release_date <= 2024-12-19T15:30:00.000Z AND private = false";
      expect(normalizeWhitespace(result)).toBe(normalizeWhitespace(expected));
    });

    test("should handle complex filtering for public content only", () => {
      const result = filter()
        .for("releases")
        .where("release_date")
        .lessThanOrEqual("2024-12-19T15:30:00.000Z")
        .and((f) =>
          f
            .where("is_hidden_by_catalog")
            .equals(false)
            .where("is_hidden_by_artist")
            .equals(false),
        )
        .build();

      const expected =
        "release_date <= 2024-12-19T15:30:00.000Z AND (is_hidden_by_catalog = false AND is_hidden_by_artist = false)";
      expect(normalizeWhitespace(result)).toBe(normalizeWhitespace(expected));
    });
  });
});
