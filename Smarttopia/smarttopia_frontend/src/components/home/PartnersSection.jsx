import React, { useEffect, useState } from "react";
import API from "../../services/api";
import "./PartnersSection.css";

function PartnersSection() {
  const [partners, setPartners] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPartners = async () => {
      try {
        const response = await API.get("/partners");

        if (response.data.success) {
          setPartners(response.data.partners || []);
        }
      } catch (error) {
        console.error("Error fetching collaboration partners:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchPartners();
  }, []);

  if (loading || partners.length === 0) return null;

  // Divide partners into two rows when enough partners exist; otherwise keep single clean row
  const firstRow =
    partners.length >= 4
      ? partners.filter((_, index) => index % 2 === 0)
      : partners;
  const secondRow =
    partners.length >= 4
      ? partners.filter((_, index) => index % 2 !== 0)
      : [];

  const getLogoUrl = (logoUrl) => {
    if (!logoUrl) return "";

    return logoUrl.startsWith("http")
      ? logoUrl
      : `${API.defaults.baseURL.replace(/\/api\/?$/, "")}${logoUrl}`;
  };

  const renderLogos = (items) => {
    // Repeat logos enough times for seamless infinite marquee
    const repeatCount = items.length < 4 ? 6 : 3;
    const repeatedItems = Array.from({ length: repeatCount }, () => items).flat();

    return repeatedItems.map((partner, index) => (
      <div className="partner-logo-card" key={`${partner.id}-${index}`}>
        <img
          src={getLogoUrl(partner.logo_url)}
          alt={partner.company_name}
          loading="lazy"
        />
        <span>{partner.company_name}</span>
      </div>
    ));
  };

  return (
    <section className="partners-section" aria-label="Collaboration Partners">
      <div className="partners-heading">
        <p>OUR COLLABORATION NETWORK</p>
        <h2>We collaborate with leading organizations</h2>
        <span>
          Connecting Smarttopia learners with universities, institutions, and
          industry partners for practical skill growth.
        </span>
      </div>

      <div className="partners-marquee">
        <div className="partners-track partners-track-left">
          {renderLogos(firstRow)}
        </div>
      </div>

      {secondRow.length > 0 && (
        <div className="partners-marquee">
          <div className="partners-track partners-track-right">
            {renderLogos(secondRow)}
          </div>
        </div>
      )}
    </section>
  );
}

export default PartnersSection;
