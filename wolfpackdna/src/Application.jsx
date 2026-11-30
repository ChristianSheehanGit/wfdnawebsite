import React, { useState } from "react";
import Modal from "./components/modal.jsx";
import "./App.css";
import "./inquiry.css";
import "./application.css";

const personalFields = [
  { name: "firstName", label: "First Name", required: true },
  { name: "lastName", label: "Last Name", required: true },
  { name: "emailAddress", label: "Email Address", required: true },
  { name: "phoneNumber", label: "Phone Number", required: true },
  { name: "address", label: "Address", required: true },
];

const eligibilityQuestions = [
  {
    name: "disability",
    label: "Do you have a disability?",
    options: ["Yes", "No", "Prefer not to say"],
    required: true,
  },
  {
    name: "workAuthorization",
    label: "Are you legally authorized to work in the United States?",
    options: ["Yes", "No"],
    required: true,
  },
  {
    name: "veteran",
    label: "Are you a veteran?",
    options: ["Yes", "No", "Prefer not to say"],
    required: true,
  },
];

const Application = ({ job, onClose }) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [formData, setFormData] = useState({});
  const [resumeFile, setResumeFile] = useState(null);
  const [submitted, setSubmitted] = useState(false);

  const jobQuestionFields = (job.questions || [])
    .filter((q) => q && q.trim())
    .map((q, i) => ({
      name: `jobQuestion${i}`,
      label: q,
      required: true,
    }));

  const steps = [
    { title: "Personal Information", fields: personalFields },
    { title: "Resume & Eligibility", fields: eligibilityQuestions },
    { title: "Job-Specific Questions", fields: jobQuestionFields },
  ];

  const currentFields = steps[currentStep].fields;

  const handleChange = (name, value) => {
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleResumeChange = (e) => {
    setResumeFile(e.target.files[0]);
  };

  const isStepValid = () => {
    if (currentStep === 1) {
      if (!resumeFile) return false;
    }
    return currentFields.every((f) => {
      if (!f.required) return true;
      return formData[f.name] && formData[f.name].trim() !== "";
    });
  };

  const handleNext = () => {
    if (!isStepValid()) return;
    if (currentStep < steps.length - 1) {
      setCurrentStep((prev) => prev + 1);
    } else {
      setSubmitted(true);
    }
  };

  const handleBack = () => {
    if (currentStep > 0) setCurrentStep((prev) => prev - 1);
  };

  if (submitted) {
    return (
      <Modal
        isOpen
        onClose={onClose}
        wide
        centeredHeader
        stickyHeader={
          <p style={{ fontWeight: "bold", fontSize: "17.5px", margin: "0 0 12px 0" }}>
            Application Submitted
          </p>
        }
      >
        <div className="inquiry-submitted">
          <p style={{ fontWeight: "bold" }}>Application Submitted</p>
          <p>
            Thank you for applying to {job.name}. We will review your application
            and be in touch.
          </p>
          <button className="btn btn-blue" onClick={onClose}>
            Close
          </button>
        </div>
      </Modal>
    );
  }

  return (
    <Modal
      isOpen
      onClose={onClose}
      wide
      centeredHeader
      stickyHeader={
        <p style={{ fontWeight: "bold", fontSize: "17.5px", margin: "0 0 12px 0" }}>
          Apply: {job.name}
        </p>
      }
    >
      <div className="inquiry-container">
        <div className="inquiry-progress">
          {steps.map((step, index) => (
            <div
              key={index}
              className={`inquiry-step-indicator ${index === currentStep ? "active" : index < currentStep ? "completed" : ""}`}
            >
              <span className="inquiry-step-number">{index + 1}</span>
              <span className="inquiry-step-label">{step.title}</span>
            </div>
          ))}
        </div>
        <div className="inquiry-form">
          <p className="inquiry-step-title" style={{ fontWeight: "bold" }}>
            {steps[currentStep].title}
          </p>

          {currentStep === 2 && job.description && (
            <div className="application-job-description">
              <p style={{ fontWeight: "bold", marginBottom: "8px" }}>
                Job Description
              </p>
              <div dangerouslySetInnerHTML={{ __html: job.description }} />
            </div>
          )}

          {currentStep === 1 && (
            <div className="inquiry-field">
              <label className="inquiry-label">
                Resume <span style={{ color: "rgba(0,0,0,0.7)" }}>*</span>
              </label>
              <input
                className="inquiry-input"
                type="file"
                accept=".pdf,.doc,.docx,.txt"
                onChange={handleResumeChange}
              />
            </div>
          )}

          {currentFields.map((field) => (
            <div key={field.name} className="inquiry-field">
              <label className="inquiry-label">
                {field.label} {field.required && <span style={{ color: "rgba(0,0,0,0.7)" }}>*</span>}
              </label>
              {field.type === "select" ? (
                <select
                  className="inquiry-select"
                  value={formData[field.name] || ""}
                  onChange={(e) => handleChange(field.name, e.target.value)}
                >
                  <option value="">-- Select --</option>
                  {field.options.map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              ) : (
                <input
                  className="inquiry-input"
                  type="text"
                  value={formData[field.name] || ""}
                  onChange={(e) => handleChange(field.name, e.target.value)}
                />
              )}
            </div>
          ))}

          <div className="inquiry-buttons">
            {currentStep > 0 && (
              <button className="btn btn-blue" onClick={handleBack}>
                Back
              </button>
            )}
            <button className="btn btn-blue" onClick={handleNext}>
              {currentStep < steps.length - 1 ? "Next" : "Submit Application"}
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
};

export default Application;
