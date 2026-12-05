const NAME_SIMILARITY_THRESHOLD = 0.6;

type Comparable = {
  name: string;
  serialNumber?: string | null;
};

function normalizeText(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function normalizeSerial(serial: string): string {
  return serial.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function tokensOf(name: string): Set<string> {
  return new Set(normalizeText(name).split(" ").filter(Boolean));
}

function nameSimilarity(a: string, b: string): number {
  const tokensA = tokensOf(a);
  const tokensB = tokensOf(b);
  if (tokensA.size === 0 || tokensB.size === 0) return 0;

  const shared = [...tokensA].filter((token) => tokensB.has(token)).length;
  const smaller = Math.min(tokensA.size, tokensB.size);
  const union = tokensA.size + tokensB.size - shared;

  return shared === smaller ? 1 : shared / union;
}

export function isSameProduct(existing: Comparable, incoming: Comparable): boolean {
  const existingSerial = existing.serialNumber ? normalizeSerial(existing.serialNumber) : null;
  const incomingSerial = incoming.serialNumber ? normalizeSerial(incoming.serialNumber) : null;

  if (existingSerial && incomingSerial) return existingSerial === incomingSerial;

  return nameSimilarity(existing.name, incoming.name) >= NAME_SIMILARITY_THRESHOLD;
}
