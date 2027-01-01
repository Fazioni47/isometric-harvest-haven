// Web Push sem biblioteca: só WebCrypto, que existe no servidor (Cloudflare) e nos testes.
// Cifra a mensagem como manda a RFC 8291 (aes128gcm) e assina o pedido com VAPID (RFC 8292),
// que é o que o iPhone (push.apple.com), o Chrome e o Firefox aceitam.

const subtle = () => globalThis.crypto.subtle;
const enc = new TextEncoder();
/** Bytes sobre ArrayBuffer comum, como o WebCrypto pede. */
type Bytes = Uint8Array<ArrayBuffer>;

export function b64u(bytes: Uint8Array): string {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function unb64u(text: string): Bytes {
  const s = atob(text.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((text.length + 3) % 4));
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
}

function concat(...parts: Uint8Array[]): Bytes {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

async function hmac(key: Bytes, data: Bytes): Promise<Bytes> {
  const k = await subtle().importKey("raw", key, { name: "HMAC", hash: "SHA-256" }, false, [
    "sign",
  ]);
  return new Uint8Array(await subtle().sign("HMAC", k, data));
}

/** Chave pública P-256 crua (65 bytes) e a privada (d) viram JWK. */
function jwkOf(pub: Uint8Array, d?: Uint8Array): JsonWebKey {
  return {
    kty: "EC",
    crv: "P-256",
    x: b64u(pub.slice(1, 33)),
    y: b64u(pub.slice(33, 65)),
    ...(d ? { d: b64u(d) } : {}),
    ext: true,
  };
}

export interface Subscription {
  endpoint: string;
  p256dh: string;
  auth: string;
}

/**
 * Cifra o texto para um aparelho. `sender` e `salt` só entram nos testes (exemplo da RFC);
 * de verdade cada mensagem ganha chave e sal novos.
 */
export async function encrypt(
  sub: Pick<Subscription, "p256dh" | "auth">,
  text: string,
  sender?: { pub: Bytes; d: Bytes },
  salt: Bytes = globalThis.crypto.getRandomValues(new Uint8Array(16)),
): Promise<Bytes> {
  const uaPublic = unb64u(sub.p256dh);
  const authSecret = unb64u(sub.auth);
  let asPublic: Bytes;
  let asPrivate: CryptoKey;
  if (sender) {
    asPublic = sender.pub;
    asPrivate = await subtle().importKey(
      "jwk",
      jwkOf(sender.pub, sender.d),
      { name: "ECDH", namedCurve: "P-256" },
      false,
      ["deriveBits"],
    );
  } else {
    const pair = (await subtle().generateKey({ name: "ECDH", namedCurve: "P-256" }, true, [
      "deriveBits",
    ])) as CryptoKeyPair;
    asPublic = new Uint8Array(await subtle().exportKey("raw", pair.publicKey));
    asPrivate = pair.privateKey;
  }
  const uaKey = await subtle().importKey(
    "raw",
    uaPublic,
    { name: "ECDH", namedCurve: "P-256" },
    false,
    [],
  );
  const shared = new Uint8Array(
    await subtle().deriveBits({ name: "ECDH", public: uaKey }, asPrivate, 256),
  );
  const prkKey = await hmac(authSecret, shared);
  const keyInfo = concat(enc.encode("WebPush: info\0"), uaPublic, asPublic, new Uint8Array([1]));
  const ikm = await hmac(prkKey, keyInfo);
  const prk = await hmac(salt, ikm);
  const cek = (await hmac(prk, enc.encode("Content-Encoding: aes128gcm\0\x01"))).slice(0, 16);
  const nonce = (await hmac(prk, enc.encode("Content-Encoding: nonce\0\x01"))).slice(0, 12);
  const aes = await subtle().importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const plain = concat(enc.encode(text), new Uint8Array([2]));
  const sealed = new Uint8Array(
    await subtle().encrypt({ name: "AES-GCM", iv: nonce }, aes, plain),
  );
  const header = new Uint8Array(21);
  header.set(salt, 0);
  new DataView(header.buffer).setUint32(16, 4096);
  header[20] = asPublic.length;
  return concat(header, asPublic, sealed);
}

/** Cabeçalho Authorization do VAPID: um JWT ES256 para a origem do endereço do aparelho. */
export async function vapidAuth(endpoint: string, key: JsonWebKey, now = Date.now()) {
  const head = b64u(enc.encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const body = b64u(
    enc.encode(
      JSON.stringify({
        aud: new URL(endpoint).origin,
        exp: Math.floor(now / 1000) + 12 * 3600,
        sub: "https://sitiopedevento.online",
      }),
    ),
  );
  const signer = await subtle().importKey(
    "jwk",
    { kty: "EC", crv: "P-256", x: key.x, y: key.y, d: key.d },
    { name: "ECDSA", namedCurve: "P-256" },
    false,
    ["sign"],
  );
  const sig = new Uint8Array(
    await subtle().sign({ name: "ECDSA", hash: "SHA-256" }, signer, enc.encode(`${head}.${body}`)),
  );
  const pub = concat(new Uint8Array([4]), unb64u(key.x!), unb64u(key.y!));
  return `vapid t=${head}.${body}.${b64u(sig)}, k=${b64u(pub)}`;
}

/** Chave pública VAPID do Sítio (a privada fica só no cofre do banco). */
export const VAPID_PUBLIC =
  "BHcCBYoaRBQkTgzlQCCc970rQnJ1GludXOpJDE1GWRQxSXwXbWKHG0liKecK4OlhKjM7GAqEMwnUVMCpQzM3UMg";

/**
 * A chave que chegou é a do Sítio? A parte pública tem de ser `VAPID_PUBLIC` e a privada tem de
 * assinar algo que a pública confere. Sem isso qualquer pessoa usaria a rota de avisos para
 * mandar pedidos aos serviços de push com a própria chave.
 */
export async function keyIsOurs(key: JsonWebKey, publicKey = VAPID_PUBLIC): Promise<boolean> {
  try {
    if (key.kty !== undefined && key.kty !== "EC") return false;
    if (!key.d || !key.x || !key.y) return false;
    const pub = unb64u(publicKey);
    if (pub.length !== 65 || pub[0] !== 4) return false;
    if (b64u(pub.slice(1, 33)) !== key.x || b64u(pub.slice(33, 65)) !== key.y) return false;
    const signer = await subtle().importKey(
      "jwk",
      { kty: "EC", crv: "P-256", x: key.x, y: key.y, d: key.d },
      { name: "ECDSA", namedCurve: "P-256" },
      false,
      ["sign"],
    );
    const checker = await subtle().importKey(
      "raw",
      pub,
      { name: "ECDSA", namedCurve: "P-256" },
      false,
      ["verify"],
    );
    const probe = enc.encode("sitio-avisos");
    const sig = await subtle().sign({ name: "ECDSA", hash: "SHA-256" }, signer, probe);
    return await subtle().verify({ name: "ECDSA", hash: "SHA-256" }, checker, sig, probe);
  } catch {
    return false;
  }
}

/** Só os serviços de push dos navegadores (evita o servidor virar mensageiro de qualquer endereço). */
export const PUSH_HOST =
  /^https:\/\/(fcm\.googleapis\.com|[a-z0-9.-]+\.push\.apple\.com|updates\.push\.services\.mozilla\.com|[a-z0-9.-]+\.notify\.windows\.com)\//;

/**
 * Manda uma mensagem. Devolve o código HTTP do serviço de push (201 = entregue) e, quando
 * falha, o motivo que ele deu (ex.: BadJwtToken), para aparecer na resposta ao banco.
 */
export async function sendPush(
  sub: Subscription,
  text: string,
  key: JsonWebKey,
): Promise<{ status: number; reason?: string }> {
  if (!PUSH_HOST.test(sub.endpoint)) return { status: 400, reason: "endereço" };
  const body = await encrypt(sub, text);
  const res = await fetch(sub.endpoint, {
    method: "POST",
    headers: {
      Authorization: await vapidAuth(sub.endpoint, key),
      "Content-Encoding": "aes128gcm",
      "Content-Type": "application/octet-stream",
      TTL: "86400",
      Urgency: "normal",
    },
    body,
  });
  if (res.ok) return { status: res.status };
  return { status: res.status, reason: (await res.text().catch(() => "")).slice(0, 120) };
}
