import { expect, test } from "vitest";
import { parseRecoveryHash } from "@/lib/recovery";

test("reads the tokens of a password recovery link", () => {
  expect(
    parseRecoveryHash(
      "#access_token=aaa&expires_in=3600&refresh_token=bbb&token_type=bearer&type=recovery",
    ),
  ).toEqual({ kind: "ok", access: "aaa", refresh: "bbb" });
});

test("an expired or used link becomes a plain message", () => {
  expect(
    parseRecoveryHash(
      "#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired",
    ),
  ).toEqual({ kind: "erro", expired: true });
});

test("other links and empty hashes are left alone", () => {
  expect(parseRecoveryHash("")).toBeNull();
  expect(parseRecoveryHash("#aviso")).toBeNull();
  expect(parseRecoveryHash("#access_token=a&refresh_token=b&type=signup")).toBeNull();
  expect(parseRecoveryHash("#access_token=a&type=recovery")).toBeNull();
});
