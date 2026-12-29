/** Places with a page of their own. Keep in step with PLACES in frontend/lib/villas.ts. */
const PLACES: Record<string, string> = {
    pokhara: "Pokhara",
    dhulikhel: "Dhulikhel",
    nagarkot: "Nagarkot",
    shivapuri: "Shivapuri",
    panauti: "Panauti",
    dakshinkali: "Dakshinkali",
    chitlang: "Chitlang",
    dahachowk: "Dahachowk",
};

/** For a villa anywhere else. Its area then says where it is. */
export const OTHER_PLACE = "other";
export const PLACE_KEYS: [string, ...string[]] = [OTHER_PLACE, ...Object.keys(PLACES)];

/** How guests see where a villa is. The street stays out until they have booked. */
export function describePlace(key: string, area = ""): { place?: string; location: string; area: string; address: string } {
    const town = PLACES[key];
    const shown = [area.trim(), town].filter((part, i, all) => part && all.indexOf(part) === i).join(", ");
    return { place: town ? key : undefined, location: `${town ?? area.trim()}, Nepal`, area: shown, address: `${shown}, Nepal` };
}
