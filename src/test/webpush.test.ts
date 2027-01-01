import { expect, test } from "vitest";
import { encrypt, unb64u, b64u, vapidAuth, keyIsOurs } from "@/lib/webpush";
test("RFC 8291 example", async () => {
  const out = await encrypt(
    { p256dh: "BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4", auth: "BTBZMqHH6r4Tts7J_aSIgg" },
    new TextDecoder().decode(unb64u("V2hlbiBJIGdyb3cgdXAsIEkgd2FudCB0byBiZSBhIHdhdGVybWVsb24")),
    { pub: unb64u("BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8"), d: unb64u("yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw") },
    unb64u("DGv6ra1nlYgDCS1FRnbzlw"),
  );
  expect(b64u(out)).toBe("DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN");
});
test("vapid signature verifies", async () => {
  const pair = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign","verify"]) as CryptoKeyPair;
  const jwk = await crypto.subtle.exportKey("jwk", pair.privateKey);
  const h = await vapidAuth("https://web.push.apple.com/abc", jwk);
  const t = h.match(/t=([^,]+)/)![1]!;
  const [a,b,c] = t.split(".");
  const ok = await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, pair.publicKey, unb64u(c!), new TextEncoder().encode(`${a}.${b}`));
  expect(ok).toBe(true);
  expect(JSON.parse(new TextDecoder().decode(unb64u(b!))).aud).toBe("https://web.push.apple.com");
});

test("the push route only takes the Sítio's own key", async () => {
  const gen = async () => {
    const pair = (await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"])) as CryptoKeyPair;
    const jwk = await crypto.subtle.exportKey("jwk", pair.privateKey);
    const pub = b64u(new Uint8Array(await crypto.subtle.exportKey("raw", pair.publicKey)));
    return { jwk, pub };
  };
  const ours = await gen();
  const other = await gen();
  expect(await keyIsOurs(ours.jwk, ours.pub)).toBe(true);
  // someone else's key pair
  expect(await keyIsOurs(other.jwk, ours.pub)).toBe(false);
  // our public part with a private part that doesn't belong to it
  expect(await keyIsOurs({ ...ours.jwk, d: other.jwk.d! }, ours.pub)).toBe(false);
  expect(await keyIsOurs({ x: ours.jwk.x!, y: ours.jwk.y! }, ours.pub)).toBe(false);
  // the default is the real Sítio key: a made-up key is refused
  expect(await keyIsOurs(other.jwk)).toBe(false);
});
