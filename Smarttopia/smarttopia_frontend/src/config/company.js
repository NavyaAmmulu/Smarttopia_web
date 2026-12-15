// Company details configured via non-secret public Vite variables.
export const COMPANY = {
    name: "Smarttopia EduTech Private Limited",
    shortName: "Smarttopia",

    email: import.meta.env.VITE_SUPPORT_EMAIL || "",
    phone: import.meta.env.VITE_SUPPORT_PHONE || "",

    address: [
        "1st Floor, Ashirvad Building,",
        "4th B Cross Road, 29th Main Road,",
        "BTM Layout, Bengaluru South,",
        "Karnataka, India"
    ],

    refundDays: 7,
    lastUpdated: "13 November 2026"
};

export const MAP_URL =
    "https://www.google.com/maps/search/?api=1&query=" +
    encodeURIComponent(
        "Smarttopia EduTech Pvt Ltd, " + COMPANY.address.join(" ")
    );
