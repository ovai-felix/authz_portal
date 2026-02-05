"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ScoringEngine = void 0;
const SEVERITY_WEIGHTS = {
    critical: 4,
    high: 3,
    medium: 2,
    low: 1,
};
class ScoringEngine {
    compute(findings) {
        if (findings.length === 0) {
            return { score: 100, compliant: true };
        }
        const totalWeight = findings.reduce((sum, f) => sum + SEVERITY_WEIGHTS[f.severity], 0);
        const failedWeight = findings
            .filter((f) => f.status === "fail")
            .reduce((sum, f) => sum + SEVERITY_WEIGHTS[f.severity], 0);
        if (totalWeight === 0) {
            return { score: 100, compliant: true };
        }
        const rawScore = Math.round(((totalWeight - failedWeight) / totalWeight) * 100);
        // A single critical finding caps the score at 75
        const hasCriticalFail = findings.some((f) => f.severity === "critical" && f.status === "fail");
        const score = hasCriticalFail ? Math.min(rawScore, 75) : rawScore;
        // Compliant requires score >= 80 and no critical failures
        const compliant = score >= 80 && !hasCriticalFail;
        return { score, compliant };
    }
}
exports.ScoringEngine = ScoringEngine;
