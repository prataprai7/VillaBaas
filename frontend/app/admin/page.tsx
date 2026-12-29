"use client";

const BRAND_RED = "#DA0B00";

export default function AdminPage() {
   const cards = [
    {
        href: "/admin/listings",
        label: "New villas",
        desc: "Check the villas that hosts sent before guests can see them.",
        icon: (
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke={BRAND_RED} strokeWidth="1.8">
                <path d="M4 11.5L12 4.5l8 7M6 10v10h12V10M12 11.5v5M9.5 14h5"/>
            </svg>
        ),
    },
    {
        href: "/admin/users",
        label: "Users",
        desc: "Manage accounts, roles, and access permissions across the platform.",
        icon: (
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke={BRAND_RED} strokeWidth="1.8">
                <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/>
                <circle cx="9" cy="7" r="4"/>
                <path d="M23 21v-2a4 4 0 00-3-3.87"/>
                <path d="M16 3.13a4 4 0 010 7.75"/>
            </svg>
        ),
    },
    {
        href: "/admin/villas",
        label: "Villas",
        desc: "Create, edit, and manage villa listings shown across the platform.",
        icon: (
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke={BRAND_RED} strokeWidth="1.8">
                <path d="M3 10.5L12 3l9 7.5V21a1 1 0 01-1 1H4a1 1 0 01-1-1V10.5z"/>
                <path d="M9 22V12h6v10"/>
            </svg>
        ),
    },
];

    return (
        <div style={{ maxWidth: 1000, margin: "0 auto", fontFamily: "'DM Sans', sans-serif" }}>
            <p style={{ fontSize: "0.7rem", fontWeight: 700, letterSpacing: "0.16em", textTransform: "uppercase", color: BRAND_RED, marginBottom: "0.6rem" }}>
                Welcome back
            </p>
            <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: "2.2rem", fontWeight: 700, color: "#1C1C1C", marginBottom: "0.6rem" }}>
                Admin Overview
            </h2>
            <p style={{ fontSize: "0.9rem", color: "#888", marginBottom: "2.5rem", maxWidth: 480, lineHeight: 1.7 }}>
                Manage your VillaKhoj platform from one place — users, roles, and access, all in a single dashboard.
            </p>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "1.25rem" }}>
                {cards.map(({ href, label, desc, icon }) => (
                    <a key={href} href={href} style={{
                        display: "block",
                        padding: "1.75rem",
                        borderRadius: 16,
                        textDecoration: "none",
                        background: "#fff",
                        border: "1px solid #f0f0f0",
                        transition: "transform 0.2s, box-shadow 0.2s, border-color 0.2s",
                    }}
                    onMouseEnter={e => {
                        (e.currentTarget as HTMLElement).style.transform = "translateY(-3px)";
                        (e.currentTarget as HTMLElement).style.boxShadow = "0 14px 40px rgba(218,11,0,0.12)";
                        (e.currentTarget as HTMLElement).style.borderColor = BRAND_RED;
                    }}
                    onMouseLeave={e => {
                        (e.currentTarget as HTMLElement).style.transform = "translateY(0)";
                        (e.currentTarget as HTMLElement).style.boxShadow = "none";
                        (e.currentTarget as HTMLElement).style.borderColor = "#f0f0f0";
                    }}
                    >
                        <div style={{
                            width: 46, height: 46, borderRadius: 12,
                            background: "rgba(218,11,0,0.08)",
                            display: "flex", alignItems: "center", justifyContent: "center",
                            marginBottom: "1.1rem",
                        }}>
                            {icon}
                        </div>
                        <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: "1.3rem", fontWeight: 700, color: "#1C1C1C", marginBottom: "0.5rem" }}>
                            {label}
                        </h3>
                        <p style={{ fontSize: "0.85rem", color: "#888", lineHeight: 1.65, marginBottom: "1.25rem" }}>
                            {desc}
                        </p>
                        <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: "0.78rem", color: BRAND_RED, fontWeight: 700 }}>
                            Manage
                            <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2.2">
                                <line x1="5" y1="12" x2="19" y2="12"/>
                                <polyline points="12 5 19 12 12 19"/>
                            </svg>
                        </span>
                    </a>
                ))}
            </div>

            <style>{`
                @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;700&family=DM+Sans:wght@300;400;500;600;700&display=swap');
            `}</style>
        </div>
    );
}