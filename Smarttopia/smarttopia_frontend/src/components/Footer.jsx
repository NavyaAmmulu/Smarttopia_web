import { Link } from "react-router-dom";
import { MapPin } from "lucide-react";
import "./Footer.css";

/*
  Footer link groups. Paths that don't have a page yet (careers,
  universities, etc.) are placeholders: create the route, or point them
  somewhere else, as you build those pages.
*/
const columns = [
    {
        title: "Learn",
        links: [
            ["Explore courses", "/courses"],
            ["Professional certificates", "/certificates"],
            ["Bootcamps", "/bootcamps"],
            ["Verify a certificate", "/verify"],
        ],
    },
    {
        title: "Partner with us",
        links: [
            ["University partnerships", "/universities"],
            ["Corporate training", "/corporate"],
            ["Internships", "/internships"],
            ["Become an instructor", "/teach"],
        ],
    },
    {
        title: "Resources",
        links: [
            ["Career resources", "/careers-guide"],
            ["Job listings", "/jobs"],
            ["Student stories", "/stories"],
            ["Help centre", "/help"],
        ],
    },
    {
        title: "Smarttopia",
        links: [
            ["About us", "/about"],
            ["Careers", "/careers"],
            ["Blog", "/blog"],
            ["Collaborations", "/collaborations"],
        ],
    },
];

const legal = [
    ["Privacy policy", "/privacy"],
    ["Terms of service", "/terms"],
    ["Refund policy", "/refund-policy"],
    ["Accessibility", "/accessibility"],
];

// href khali ("") ga unte aa icon footer lo kanipinchadu.
const socials = [
    { name: "LinkedIn", href: "https://www.linkedin.com/company/smarttopia-edutech-pvt-ltd/", icon: <path fill="currentColor" d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" /> },
    { name: "Facebook", href: "", icon: <path fill="currentColor" d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" /> },
    { name: "Instagram", href: "https://www.instagram.com/smart_topia/", icon: <g fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" /></g> },
    { name: "YouTube", href: "https://www.youtube.com/@SmarttopiaEdtech", icon: <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"><rect x="2" y="5" width="20" height="14" rx="4" /><path d="M10 9l5 3-5 3z" fill="currentColor" /></g> },
    {
        name: "Threads",
        href: "https://www.threads.com/@smarttopia_",
        icon: (
            <text x="12" y="18" textAnchor="middle" fontSize="18" fontWeight="700" fill="currentColor">@</text>
        ),
    },

];
const ADDRESS =
    "Smarttopia EduTech Pvt Ltd, 1st Floor, Ashirvad Building, 4th B Cross Road, 29th Main Road, BTM Layout, Bengaluru South, Karnataka, India";

const MAP_URL =
    "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(ADDRESS);

const CURRENT_YEAR = new Date().getFullYear();

function Footer() {
    // link unna social icons matrame chupinchali
    const activeSocials = socials.filter((s) => s.href);

    return (
        <footer className="site-footer" id="contact">
            <div className="site-footer__inner">
                <div className="site-footer__top">
                    <div className="site-footer__brand">
                        <Link to="/" className="site-footer__logo">
                            <img
                                src="/smarttopia-logo.png"
                                alt="Smarttopia"
                                className="site-footer__brand-logo"
                            />
                        </Link>
                        <p>
                            Job-ready courses, mentor support and certificates you can verify.
                        </p>
                        <address className="site-footer__address">
                            <a href={MAP_URL} target="_blank" rel="noopener noreferrer" aria-label="Open Smarttopia address in Google Maps">
                                <MapPin size={16} />
                                <span>
                                    Smarttopia EduTech Pvt Ltd<br />
                                    1st Floor, Ashirvad Building,<br />
                                    4th B Cross Road, 29th Main Road,<br />
                                    BTM Layout, Bengaluru South,<br />
                                    Karnataka, India
                                </span>
                            </a>
                        </address>
                    </div>

                    {columns.map((col) => (
                        <nav key={col.title} aria-label={col.title} className="site-footer__col">
                            <h3>{col.title}</h3>
                            <ul>
                                {col.links.map(([label, to]) => (
                                    <li key={label}>
                                        <Link to={to}>{label}</Link>
                                    </li>
                                ))}
                            </ul>
                        </nav>
                    ))}
                </div>

                <div className="site-footer__bottom">
                    <p>© {CURRENT_YEAR} Smarttopia EduTech Private Limited. All rights reserved.</p>

                    <ul className="site-footer__legal">
                        {legal.map(([label, to]) => (
                            <li key={label}><Link to={to}>{label}</Link></li>
                        ))}
                    </ul>

                    {activeSocials.length > 0 && (
                        <ul className="site-footer__social">
                            {activeSocials.map((s) => (
                                <li key={s.name}>
                                    <a href={s.href} target="_blank" rel="noopener noreferrer" aria-label={s.name}>
                                        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">{s.icon}</svg>
                                    </a>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            </div>
        </footer>
    );
}

export default Footer;