import React from "react";
import Navbar from "./components/navbar.jsx";
import Footer from "./components/footer.jsx";
import "./App.css";

const Openings = () => {
  return (
    <div>
      <Navbar />
      <div style={{ height: "46.1px" }}></div>
      <div className="inquiry-container">
        <h2 style={{ fontFamily: "font", fontWeight: "bold" }}>Open Positions</h2>
        <p>Wolf Pack DNA is not currently hiring. Please check back soon for open positions.</p>
      </div>
      <Footer />
    </div>
  );
};

export default Openings;
