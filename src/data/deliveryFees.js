export const ABIA_DELIVERY_FEE = 1500;

export const DELIVERY_REGIONS = [
    {
        name: "North Central",
        states: [
            "Benue",
            "Kogi",
            "Kwara",
            "Nasarawa",
            "Niger",
            "Plateau",
            "Federal Capital Territory",
        ],
    },
    {
        name: "North East",
        states: ["Adamawa", "Bauchi", "Borno", "Gombe", "Taraba", "Yobe"],
    },
    {
        name: "North West",
        states: [
            "Jigawa",
            "Kaduna",
            "Kano",
            "Katsina",
            "Kebbi",
            "Sokoto",
            "Zamfara",
        ],
    },
    {
        name: "South East",
        states: ["Abia", "Anambra", "Ebonyi", "Enugu", "Imo"],
    },
    {
        name: "South South",
        states: [
            "Akwa Ibom",
            "Bayelsa",
            "Cross River",
            "Delta",
            "Edo",
            "Rivers",
        ],
    },
    {
        name: "South West",
        states: ["Ekiti", "Lagos", "Ogun", "Ondo", "Osun", "Oyo"],
    },
];

export const REGIONAL_DELIVERY_FEES = {
    "North Central": 6500,
    "North East": 9000,
    "North West": 8000,
    "South East": 2500,
    "South South": 4000,
    "South West": 5000,
};

export function getDeliveryQuote(state) {
    if (!state) return null;
    if (state === "Abia") {
        return { region: "Abia State", fee: ABIA_DELIVERY_FEE };
    }

    const region = DELIVERY_REGIONS.find((entry) => entry.states.includes(state));
    if (!region) return null;

    return {
        region: region.name,
        fee: REGIONAL_DELIVERY_FEES[region.name],
    };
}
