// Card.jsx
import React from "react";
import "./card.css";

const Card = ({ image, title, subtitle, onClick, live, pendingId, donate, fit }) => {
  return (
    <div className="card" onClick={onClick}>
      <div className={`card-image-wrapper${fit ? " card-image-fit" : ""}`}>
        <img src={image} alt={title} className="card-image" />
        {live && <span className="card-live-indicator">LIVE</span>}
        {pendingId && <span className="card-pending-indicator">PENDING ID</span>}
        {donate && <span className="card-donate-indicator"><i className="fas fa-dollar-sign"></i></span>}
      </div>
      <div className="card-text">
        <p className="card-title">{title}</p>
        {subtitle && <p className="card-subtitle">{subtitle}</p>}
      </div>
    </div>
  );
};

export default Card;
