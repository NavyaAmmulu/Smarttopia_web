import { Link } from "react-router-dom";
import "./AboutUs.css";

const offerings = [
  {
    title: "Online courses",
    text: "Learn at your own pace with video lessons, quizzes and assignments.",
  },
  {
    title: "Verified certificates",
    text: "Every certificate has a unique number that employers can verify online.",
  },
  {
    title: "Internships and mentoring",
    text: "Practise on real projects with guidance from experienced mentors.",
  },
  {
    title: "Partnerships and training",
    text: "We work with universities and companies to train students and teams.",
  },
];

function AboutUs() {
  return (
    <main className="aboutus">
      <section className="aboutus-hero">
        <Link to="/" className="aboutus-back">Back to home</Link>
        <h1>About Smarttopia EduTech</h1>
        <p>
          Smarttopia EduTech Private Limited is an online learning platform
          that helps students and professionals build job-ready skills.
        </p>
      </section>

      <section className="aboutus-section">
        <h2>Our mission</h2>
        <p>
          We want quality learning to be easy to reach. Our courses focus on
          practical skills, so learners can finish a course and start working
          on real projects with confidence.
        </p>
      </section>

      <section className="aboutus-section">
        <h2>What we offer</h2>
        <div className="aboutus-grid">
          {offerings.map((item) => (
            <div className="aboutus-card" key={item.title}>
              <h3>{item.title}</h3>
              <p>{item.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="aboutus-cta">
        <h2>Start learning today</h2>
        <div className="aboutus-actions">
          <Link to="/courses" className="aboutus-btn">Explore courses</Link>
          <Link to="/register" className="aboutus-btn aboutus-btn-outline">
            Create an account
          </Link>
        </div>
      </section>
    </main>
  );
}

export default AboutUs;