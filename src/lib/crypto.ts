import crypto from "crypto";

const CROCKFORD_ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

export function normalizeVoterCode(rawCode: string): string {
  return rawCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export function hashVoterCode(rawCode: string): string {
  const normalized = normalizeVoterCode(rawCode);
  return crypto.createHash("sha256").update(normalized).digest("hex");
}

export function generateVoterCode(): { rawCode: string; codeHash: string; codePrefix: string } {
  const bytes = crypto.randomBytes(12);
  let chars = "";
  for (let i = 0; i < 12; i += 1) {
    chars += CROCKFORD_ALPHABET[bytes[i] % CROCKFORD_ALPHABET.length];
  }
  const rawCode = `VOTE-${chars.slice(0, 4)}-${chars.slice(4, 8)}-${chars.slice(8, 12)}`;
  const codePrefix = `VOTE-${chars.slice(0, 4)}-****`;
  const codeHash = hashVoterCode(rawCode);

  return { rawCode, codeHash, codePrefix };
}
