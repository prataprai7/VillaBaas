/** The rules every host answers with yes or no. */
export interface StayRules {
    children: boolean;
    pets: boolean;
    smoking: boolean;
    parties: boolean;
}

/** As guests read them. The website has them in Nepali too (villa-content-ne.ts). */
const LINES: Record<keyof StayRules, [yes: string, no: string]> = {
    children: ["Children are welcome", "Not suitable for children"],
    pets:     ["Pets can stay", "No pets"],
    smoking:  ["Smoking inside is allowed", "No smoking inside"],
    parties:  ["Parties and loud music are allowed", "No parties or loud music"],
};

export function ruleLines(rules: StayRules | undefined, others: string[]): string[] {
    const answered = rules ? (Object.keys(LINES) as (keyof StayRules)[]).map((key) => LINES[key][rules[key] ? 0 : 1]) : [];
    return [...answered, ...others.filter((line) => !answered.includes(line))];
}

/** The rules a host wrote themselves. */
export const ownRuleLines = (rules: StayRules | undefined, lines: string[]): string[] => {
    const answered = rules ? ruleLines(rules, []) : [];
    return lines.filter((line) => !answered.includes(line));
};
