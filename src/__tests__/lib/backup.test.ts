import { describe, expect, it } from "vitest";
import { expired, nameFor, readSettings } from "../../../scripts/backup.mjs";

const HOUR = 3_600_000;
const now = Date.parse("2026-12-25T12:30:00Z");
const ago = (hours: number) => nameFor(new Date(now - hours * HOUR));

describe("which backups to delete", () => {
  it("keeps 48 hours, then one a day for 30 days", () => {
    const hourly = Array.from({ length: 24 * 40 }, (_, hours) => ago(hours));
    const gone = new Set(expired(hourly, now));
    const kept = hourly.filter((name) => !gone.has(name));
    expect(kept.slice(0, 49)).toEqual(hourly.slice(0, 49));
    const older = kept.slice(49);
    expect(new Set(older.map((name) => name.slice(0, 10))).size).toBe(older.length);
    expect(kept.at(-1)?.slice(0, 10)).toBe("2026-11-25");
  });

  it("never deletes the newest backup or files it did not make", () => {
    expect(expired([ago(24 * 90)], now)).toEqual([]);
    expect(expired(["notes.txt", ago(24 * 90), ago(1)], now)).toEqual([ago(24 * 90)]);
  });
});

describe("backup settings", () => {
  const env = {
    S3_ENDPOINT: "http://s3.test",
    S3_BUCKET: "media",
    S3_ACCESS_KEY_ID: "id",
    S3_SECRET_ACCESS_KEY: "key",
  };

  it("refuses the media bucket, which the website serves to anyone", () => {
    expect(readSettings({ ...env, BACKUP_S3_BUCKET: "media" })).toContain("public");
    expect(readSettings(env)).toContain("not set");
  });

  it("keeps each site's backups apart", () => {
    expect(
      readSettings({
        ...env,
        BACKUP_S3_BUCKET: "backups",
        SITE_URL: "https://new.sredsol.com",
      }),
    ).toMatchObject({ bucket: "backups", prefix: "new.sredsol.com/" });
  });
});
