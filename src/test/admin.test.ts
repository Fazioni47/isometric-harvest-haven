import { describe, expect, it } from "vitest";
import { groupPlayers, type PlayerRow } from "@/lib/admin";

const row = (o: Partial<PlayerRow>): PlayerRow => ({
  user_id: "u1",
  email: "a@x.com",
  created_at: "2026-12-27T10:00:00Z",
  last_sign_in_at: "2026-12-27T11:00:00Z",
  game: null,
  level: null,
  money: null,
  fama: null,
  day: null,
  saved_at: null,
  ...o,
});

describe("groupPlayers", () => {
  it("puts both games of one account together and keeps players without saves", () => {
    const players = groupPlayers([
      row({
        game: "fazioni",
        level: 3,
        money: 500,
        fama: 2.5,
        day: 4,
        saved_at: "2026-12-27T15:00:00Z",
      }),
      row({ game: "sitio", level: 2, money: 120, saved_at: "2026-12-27T12:00:00Z" }),
      row({ user_id: "u2", email: "b@x.com", last_sign_in_at: "2026-12-26T09:00:00Z" }),
    ]);
    expect(players).toHaveLength(2);
    expect(players[0]?.email).toBe("a@x.com");
    expect(players[0]?.fazioni?.level).toBe(3);
    expect(players[0]?.sitio?.money).toBe(120);
    expect(players[0]?.lastSeen).toBe("2026-12-27T15:00:00Z");
    expect(players[1]?.fazioni).toBeNull();
    expect(players[1]?.sitio).toBeNull();
  });

  it("orders by the most recent activity", () => {
    const players = groupPlayers([
      row({ user_id: "old", last_sign_in_at: "2026-12-01T00:00:00Z" }),
      row({ user_id: "new", last_sign_in_at: "2026-12-27T00:00:00Z" }),
    ]);
    expect(players.map((p) => p.id)).toEqual(["new", "old"]);
  });
});

describe("groupPlayers with numbers sent as text", () => {
  it("turns numeric text from the database into numbers", () => {
    const [p] = groupPlayers([
      row({
        game: "fazioni",
        level: 2,
        money: "182" as unknown as number,
        fama: "2.31" as unknown as number,
      }),
    ]);
    expect(p?.fazioni?.money).toBe(182);
    expect(p?.fazioni?.fama).toBe(2.31);
  });
});
