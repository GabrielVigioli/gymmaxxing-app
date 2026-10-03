import * as Crypto from "expo-crypto";

// O Hermes não traz WebCrypto. Sem crypto.subtle.digest o supabase-js cai para
// o PKCE "plain" (sem SHA-256). Este polyfill expõe só o que ele usa.
// Precisa rodar antes de createClient
const g = globalThis as unknown as {
  crypto?: {
    subtle?: { digest: (algorithm: string, data: BufferSource) => Promise<ArrayBuffer> };
    getRandomValues?: typeof Crypto.getRandomValues;
  };
};

g.crypto ??= {};
g.crypto.getRandomValues ??= Crypto.getRandomValues;
g.crypto.subtle ??= {
  digest: (algorithm, data) =>
    Crypto.digest(algorithm as Crypto.CryptoDigestAlgorithm, data),
};
