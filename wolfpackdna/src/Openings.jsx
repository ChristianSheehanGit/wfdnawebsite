import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "./components/navbar.jsx";
import Footer from "./components/footer.jsx";
import { fetchJobs } from "./api.js";
import "./App.css";
import "./inquiry.css";

const Openings = () => {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchJobs()
      .then(setJobs)
      .catch(() => setJobs([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <Navbar />
      <div style={{ height: "46.1px" }}></div>
      <div className="inquiry-container">
        <h2
          style={{
            fontFamily: "font",
            fontWeight: "bold",
            fontSize: "17.5px",
            color: "rgba(0, 0, 0, 0.7)",
          }}
        >
          Open Positions
        </h2>

        {loading ? (
          <p>Loading positions...</p>
        ) : jobs.length === 0 ? (
          <p>
            Wolf Pack DNA is not currently hiring. Please check back soon for
            open positions.
          </p>
        ) : (
          jobs.map((position) => (
            <div key={position.id} className="openings-job-card">
              <div className="openings-job-info">
                <div className="openings-job-title">{position.name}</div>
                <div className="openings-job-date">Posted: {position.datePosted}</div>
                <div
                  className="openings-job-description"
                  dangerouslySetInnerHTML={{ __html: position.description || "" }}
                />
              </div>
              <button
                className="btn btn-blue"
                onClick={() => navigate(`/apply/${position.id}`)}
              >
                Apply
              </button>
            </div>
          ))
        )}
      </div>
      <Footer />
    </div>
  );
};

export default Openings;
