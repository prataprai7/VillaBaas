/** What VillaKhoj keeps of each booking. */
export const FEE_PERCENT = 10;

/** How the price of a stay is shared. */
export function hostShare(total: number): { fee: number; net: number } {
    const fee = Math.round((total * FEE_PERCENT) / 100);
    return { fee, net: total - fee };
}
