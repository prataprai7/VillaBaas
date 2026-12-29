/** Spaces and dashes are for reading, not for dialling. */
export const telHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, "")}`;
