export declare const ID_PREFIXES: {
    readonly pol: "pol";
    readonly rol: "rol";
    readonly asn: "asn";
    readonly aud: "aud";
    readonly pv: "pv";
    readonly wfe: "wfe";
    readonly perm: "perm";
    readonly abac: "abac";
    readonly cv: "cv";
    readonly cf: "cf";
    readonly caf: "caf";
    readonly adoc: "adoc";
    readonly alert: "alert";
};
export type IdPrefix = keyof typeof ID_PREFIXES;
export declare function generateId(prefix: IdPrefix): string;
export declare function generateUUID(): string;
export declare function toPublicId(prefix: IdPrefix, uuid: string): string;
export declare function fromPublicId(prefixedId: string): {
    prefix: string;
    uuid: string;
};
export declare function stripPrefix(prefixedId: string): string;
