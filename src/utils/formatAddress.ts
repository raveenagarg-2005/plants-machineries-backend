export interface IAddress {
    street?: string;
    city?: string;
    state?: string;
    country?: string;
    zipCode?: string;
}

export function formatAddress(address: IAddress | undefined | null): string {
    if (!address) return "N/A";

    const {
        street = "",
        city = "",
        state = "",
        country = "",
        zipCode = "",
    } = address;

    // Filter out empty fields and join them with commas
    const addressParts = [street, city, state, country].filter(Boolean);
    const formattedAddress = `${addressParts.join(", ")}${zipCode ? ` - ${zipCode}` : ""
        }`;

    return formattedAddress;
};