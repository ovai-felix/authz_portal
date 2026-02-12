/**
 * URN addressing for the authorization platform.
 * Format: urn:authz:{tenant}:{domain}:{type}:{id}
 */

export interface ParsedUrn {
  tenant: string;
  domain: string;
  type: string;
  id: string;
}

const URN_PREFIX = "urn:authz";
const URN_REGEX = /^urn:authz:([^:]+):([^:]+):([^:]+):([^:]+)$/;

export function buildUrn(tenant: string, domain: string, type: string, id: string): string {
  if (!tenant || !domain || !type || !id) {
    throw new Error("All URN components (tenant, domain, type, id) are required");
  }
  return `${URN_PREFIX}:${tenant}:${domain}:${type}:${id}`;
}

export function parseUrn(urn: string): ParsedUrn {
  const match = urn.match(URN_REGEX);
  if (!match) {
    throw new Error(`Invalid URN format: ${urn}. Expected urn:authz:{tenant}:{domain}:{type}:{id}`);
  }
  return {
    tenant: match[1],
    domain: match[2],
    type: match[3],
    id: match[4],
  };
}

export function validateUrn(urn: string): boolean {
  return URN_REGEX.test(urn);
}
