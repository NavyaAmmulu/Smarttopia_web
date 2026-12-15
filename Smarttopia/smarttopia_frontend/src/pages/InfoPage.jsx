import { Link } from "react-router-dom";
import "./InfoPage.css";

function InfoPage({ title, children }) {
  return (
    <main className="info-page">
      <Link to="/" className="info-back">Back to home</Link>
      <h1>{title}</h1>
      <div className="info-body">
        {children || <p>This page is coming soon.</p>}
      </div>
    </main>
  );
}

export default InfoPage;