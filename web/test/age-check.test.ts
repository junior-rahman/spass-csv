// Age group check (Android, Play Age Signals): the promises in the texts must match the Kotlin code.
// The behaviour itself is tested in android/app/src/test (gradle -p android ageCheckTest).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { LICENSES_MD, PRIVACY_MD } from "../src/ui/legal";

const src = "android/app/src/main/java/com/jrrahman/passtocsv";
const code = (file: string) => readFileSync(`${src}/${file}`, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");

describe("age group check", () => {
  const check = code("AgeCheck.kt");
  const activity = code("MainActivity.kt");

  it("asks for the age only after Play says sharing is mandatory there", () => {
    expect(check).toMatch(/if \(ApplicableAgeFeature\.MANDATORY_SHARING in applicable\.features\(\)\) askAccess/);
    expect(check.match(/askAccess\(activity\)/g)).toHaveLength(1);
    expect(check.match(/requestAgeSignalsAccess/g)).toHaveLength(1);
  });
  it("reads the age group once, only to see that Play answered: never its value, upper bound, source or install id", () => {
    expect(check.match(/ageLower\(\)/g)).toHaveLength(1);
    expect(check).toMatch(/signals\.ageLower\(\) != null\) noteAnswered\(\)/);
    expect(check).not.toMatch(/ageUpper|ageRangeSource|installId|significantChange/);
  });
  it("the phone stores only that Play answered", () => {
    expect(activity).toMatch(/getSharedPreferences\("age-check", Context\.MODE_PRIVATE\)/);
    expect(activity.match(/\.put[A-Z]\w*\(/g)).toEqual([".putBoolean("]);
    expect(activity).toContain('putBoolean("answered", true)');
  });
  it("the answer goes nowhere: not to the page, a log or a server", () => {
    expect(check).not.toMatch(/Log\.|println|webView|postMessage|evaluateJavascript|URL\(|http/i);
    for (const file of ["app.ts", "platform.ts", "prefs.ts"]) {
      expect(readFileSync(`web/src/ui/${file}`, "utf8"), file).not.toMatch(/ageSignals|ageLower|age-check/i);
    }
  });
  it("closes or blocks nothing", () => {
    expect(check).not.toMatch(/finish\(\)|startActivity|Dialog|setContentView/);
  });
  it("the privacy policy says all of it", () => {
    const part = PRIVACY_MD.split("\n\n").find((p) => p.startsWith("**Age group check (Android).**"))!;
    expect(part).toMatch(/asks Google Play whether this applies to you\. Only if it does/);
    expect(part).toMatch(/does not store or show your age group, does not send it to us or anyone else, and does not use it for ads, profiles, or statistics/);
    expect(part).toMatch(/does not change what you can do in Spcc/);
    expect(part).toMatch(/gives no answer, Spcc works as usual/);
    expect(PRIVACY_MD).toMatch(/answered the age group check \(not the answer itself\)/);
  });
  it("the Google library is declared and listed", () => {
    expect(readFileSync("android/app/build.gradle.kts", "utf8")).toContain('implementation("com.google.android.play:age-signals:0.0.6")');
    expect(LICENSES_MD).toContain("com.google.android.play:age-signals");
  });
});
