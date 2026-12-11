import { describe, expect, it } from "vitest";
import { detectSiteLocale, localeForCountry } from "@/lib/i18n/detect";

describe("localeForCountry", () => {
  it("sends Romania to Romanian", () => {
    expect(localeForCountry("RO")).toBe("ro");
  });

  it.each(["DE", "AT", "CH", "LI"])("sends %s (DACH) to German", (c) => {
    expect(localeForCountry(c)).toBe("de");
  });

  it.each(["US", "IT", "GB", "FR", "MD", "HU"])("sends %s to English", (c) => {
    expect(localeForCountry(c)).toBe("en");
  });

  it("defaults to English when the country is unknown", () => {
    expect(localeForCountry(null)).toBe("en");
    expect(localeForCountry(undefined)).toBe("en");
    expect(localeForCountry("")).toBe("en");
  });

  it("is case- and whitespace-tolerant", () => {
    expect(localeForCountry(" ro ")).toBe("ro");
    expect(localeForCountry("at")).toBe("de");
  });
});

describe("detectSiteLocale", () => {
  it("uses the country when there is no explicit choice", () => {
    expect(detectSiteLocale({ country: "RO" })).toBe("ro");
    expect(detectSiteLocale({ country: "DE" })).toBe("de");
    expect(detectSiteLocale({ country: "US" })).toBe("en");
  });

  it("lets an explicit choice beat the country, in every direction", () => {
    expect(detectSiteLocale({ cookie: "en", country: "RO" })).toBe("en");
    expect(detectSiteLocale({ cookie: "en", country: "DE" })).toBe("en");
    expect(detectSiteLocale({ cookie: "de", country: "US" })).toBe("de");
    expect(detectSiteLocale({ cookie: "ro", country: "AT" })).toBe("ro");
  });

  it("ignores a cookie that isn't a supported locale", () => {
    expect(detectSiteLocale({ cookie: "fr", country: "RO" })).toBe("ro");
    expect(detectSiteLocale({ cookie: "", country: "US" })).toBe("en");
  });
});
