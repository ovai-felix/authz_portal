import { nanoid } from "nanoid";
import { randomUUID } from "crypto";

export const ID_PREFIXES = {
  pol: "pol",
  rol: "rol",
  asn: "asn",
  aud: "aud",
  pv: "pv",
  wfe: "wfe",
  perm: "perm",
  abac: "abac",
  cv: "cv",
  cf: "cf",
  caf: "caf",
  adoc: "adoc",
  alert: "alert",
  de: "de",
  gn: "gn",
  ge: "ge",
  cat: "cat",
  gov: "gov",
  con: "con",
  tpl: "tpl",
  dom: "dom",
  ts: "ts",
  rpt: "rpt",
} as const;

export type IdPrefix = keyof typeof ID_PREFIXES;

export function generateId(prefix: IdPrefix): string {
  return `${prefix}_${nanoid(21)}`;
}

export function generateUUID(): string {
  return randomUUID();
}

export function toPublicId(prefix: IdPrefix, uuid: string): string {
  return `${prefix}_${uuid}`;
}

export function fromPublicId(prefixedId: string): { prefix: string; uuid: string } {
  const separatorIndex = prefixedId.indexOf("_");
  if (separatorIndex === -1) {
    throw new Error(`Invalid prefixed ID: ${prefixedId}`);
  }
  return {
    prefix: prefixedId.substring(0, separatorIndex),
    uuid: prefixedId.substring(separatorIndex + 1)
  };
}

export function stripPrefix(prefixedId: string): string {
  return fromPublicId(prefixedId).uuid;
}
