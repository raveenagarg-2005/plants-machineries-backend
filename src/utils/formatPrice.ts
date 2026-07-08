/**
 * Formats a price number into a USD currency string.
 * @param price - The price amount.
 * @returns Formatted price string or 'N/A'.
 */
export const formatPrice = (price: number | null | undefined): string => {
    if (price === null || price === undefined) return "N/A";

    // Check if number has decimals
    const hasDecimals = price % 1 !== 0;

    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: hasDecimals ? 2 : 0,
        maximumFractionDigits: hasDecimals ? 2 : 0,
    }).format(price);
};