import { FastifyInstance } from "fastify";
export interface ProblemDetailInit {
    type?: string;
    title: string;
    status: number;
    detail?: string;
    instance?: string;
    [key: string]: unknown;
}
export declare class ProblemDetail extends Error {
    readonly type: string;
    readonly title: string;
    readonly status: number;
    readonly detail?: string;
    readonly instance?: string;
    readonly extensions: Record<string, unknown>;
    constructor(init: ProblemDetailInit);
    toJSON(): Record<string, unknown>;
}
export declare function notFound(detail: string, instance?: string): ProblemDetail;
export declare function conflict(detail: string, instance?: string): ProblemDetail;
export declare function badRequest(detail: string, errors?: unknown[], instance?: string): ProblemDetail;
export declare function forbidden(detail: string, instance?: string): ProblemDetail;
export declare const errorHandlerPlugin: (app: FastifyInstance) => Promise<void>;
