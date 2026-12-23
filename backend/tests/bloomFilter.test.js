const { BloomFilter } = require("../src/utils/bloomFilter");

describe("BloomFilter", () => {
  test("never produces false negatives for inserted emails", () => {
    const filter = new BloomFilter(1024, 5);
    const emails = [
      "alice@example.com",
      "bob@example.com",
      "shivam@tripsync.in",
    ];

    emails.forEach((email) => filter.add(email));

    emails.forEach((email) => {
      expect(filter.mightContain(email)).toBe(true);
      expect(filter.mightContain(email.toUpperCase())).toBe(true);
    });
  });

  test("returns false for clearly absent emails", () => {
    const filter = new BloomFilter(4096, 5);
    filter.add("existing@example.com");

    expect(filter.mightContain("brandnew.user.9999@example.com")).toBe(false);
    expect(filter.mightContain("")).toBe(false);
  });
});
