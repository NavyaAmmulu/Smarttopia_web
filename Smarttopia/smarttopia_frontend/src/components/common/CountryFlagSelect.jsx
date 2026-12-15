import React, { useMemo, useState } from "react";
import { ChevronDown, Search } from "lucide-react";

const REGION_CODES = [
    "AF","AL","DZ","AD","AO","AG","AR","AM","AU","AT","AZ","BS","BH","BD","BB","BY","BE","BZ","BJ","BT",
    "BO","BA","BW","BR","BN","BG","BF","BI","CV","KH","CM","CA","CF","TD","CL","CN","CO","KM","CG","CD",
    "CR","CI","HR","CU","CY","CZ","DK","DJ","DM","DO","EC","EG","SV","GQ","ER","EE","SZ","ET","FJ","FI",
    "FR","GA","GM","GE","DE","GH","GR","GD","GT","GN","GW","GY","HT","HN","HU","IS","IN","ID","IR","IQ",
    "IE","IL","IT","JM","JP","JO","KZ","KE","KI","KP","KR","KW","KG","LA","LV","LB","LS","LR","LY","LI",
    "LT","LU","MG","MW","MY","MV","ML","MT","MH","MR","MU","MX","FM","MD","MC","MN","ME","MA","MZ","MM",
    "NA","NR","NP","NL","NZ","NI","NE","NG","MK","NO","OM","PK","PW","PS","PA","PG","PY","PE","PH","PL",
    "PT","QA","RO","RU","RW","KN","LC","VC","WS","SM","ST","SA","SN","RS","SC","SL","SG","SK","SI","SB",
    "SO","ZA","SS","ES","LK","SD","SR","SE","CH","SY","TW","TJ","TZ","TH","TL","TG","TO","TT","TN","TR",
    "TM","TV","UG","UA","AE","GB","US","UY","UZ","VU","VA","VE","VN","YE","ZM","ZW"
];

function isoToFlag(code) {
    if (!code || code.length !== 2) return "🏳️";
    return code
        .toUpperCase()
        .replace(/./g, (char) => String.fromCodePoint(127397 + char.charCodeAt(0)));
}

function CountryFlagSelect({ value = "", onChange }) {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState("");

    const countries = useMemo(() => {
        let displayNames = null;
        try {
            displayNames = new Intl.DisplayNames(["en"], { type: "region" });
        } catch {}
        return REGION_CODES.map((code) => ({
            code,
            flag: isoToFlag(code),
            name: (displayNames ? displayNames.of(code) : code) || code,
        }));
    }, []);

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return countries;
        return countries.filter(
            (c) => c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q)
        );
    }, [countries, query]);

    const selected = countries.find((c) => c.code === (value || "").toUpperCase());

    return (
        <div style={{ position: "relative", display: "inline-block", width: "100%" }}>
            <button
                type="button"
                onClick={() => setOpen((prev) => !prev)}
                aria-label="Select country flag"
                style={{
                    width: "100%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "9px 12px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    background: "#ffffff",
                    fontSize: "14px",
                    cursor: "pointer",
                    minHeight: "42px",
                }}
            >
                <span style={{ display: "inline-flex", alignItems: "center", gap: "8px", color: "#0f172a", fontWeight: 500 }}>
                    <span style={{ fontSize: "19px" }}>{selected ? selected.flag : "🌐"}</span>
                    <span>{selected ? selected.name : "Select Country"}</span>
                </span>
                <ChevronDown size={16} color="#64748b" />
            </button>

            {open && (
                <div style={{
                    position: "absolute",
                    top: "46px",
                    left: 0,
                    width: "260px",
                    background: "#ffffff",
                    border: "1px solid #e2e8f0",
                    borderRadius: "12px",
                    boxShadow: "0 12px 28px rgba(15, 23, 42, 0.14)",
                    padding: "10px",
                    zIndex: 1300,
                }}>
                    <div style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                        border: "1px solid #cbd5e1",
                        borderRadius: "8px",
                        padding: "0 8px",
                        marginBottom: "8px",
                    }}>
                        <Search size={14} color="#94a3b8" />
                        <input
                            type="text"
                            placeholder="Search..."
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            style={{ border: "none", outline: "none", width: "100%", padding: "6px 0", fontSize: "13px" }}
                            autoFocus
                        />
                    </div>

                    <div style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: "4px",
                        maxHeight: "220px",
                        overflowY: "auto",
                    }}>
                        {filtered.map((c) => (
                            <button
                                key={c.code}
                                type="button"
                                onClick={() => {
                                    onChange(c.code, c.name);
                                    setOpen(false);
                                    setQuery("");
                                }}
                                style={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: "10px",
                                    textAlign: "left",
                                    border: value === c.code ? "1px solid #166ef3" : "1px solid transparent",
                                    background: value === c.code ? "#eff6ff" : "#ffffff",
                                    borderRadius: "8px",
                                    fontSize: "13.5px",
                                    padding: "7px 10px",
                                    cursor: "pointer",
                                    color: "#0f172a",
                                }}
                            >
                                <span style={{ fontSize: "18px" }}>{c.flag}</span>
                                <span>{c.name}</span>
                            </button>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}

export default CountryFlagSelect;
