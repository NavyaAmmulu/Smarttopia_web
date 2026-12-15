import { Link } from "react-router-dom";
import { COMPANY } from "../../config/company";
import "./ContentPage.css";

function ContentPage({ page }) {
    return (
        <main className="cp-page">
            <Link to="/" className="cp-back">Back to home</Link>

            <h1>{page.title}</h1>

            {page.updated && (
                <p className="cp-updated">Last updated: {COMPANY.lastUpdated}</p>
            )}

            {page.intro && <p className="cp-intro">{page.intro}</p>}

            {page.sections?.map((section) => (
                <section className="cp-section" key={section.heading}>
                    <h2>{section.heading}</h2>

                    {section.text && <p>{section.text}</p>}

                    {section.list && (
                        <ul>
                            {section.list.map((item) => (
                                <li key={item}>{item}</li>
                            ))}
                        </ul>
                    )}
                </section>
            ))}

            {page.ctas?.length > 0 && (
                <div className="cp-actions">
                    {page.ctas.map((cta, index) => (
                        <Link
                            key={cta.to}
                            to={cta.to}
                            className={index === 0 ? "cp-btn" : "cp-btn cp-btn-outline"}
                        >
                            {cta.label}
                        </Link>
                    ))}
                </div>
            )}
        </main>
    );
}

export default ContentPage;
