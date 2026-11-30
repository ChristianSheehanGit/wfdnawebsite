import React, { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import Navbar from "./components/navbar.jsx";
import Footer from "./components/footer.jsx";
import { fetchJobs, submitJobApplication } from "./api.js";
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
    type: "select",
    options: ["Yes", "No", "Prefer not to say"],
    required: true,
  },
  {
    name: "workAuthorization",
    label: "Are you legally authorized to work in the United States?",
    type: "select",
    options: ["Yes", "No"],
    required: true,
  },
  {
    name: "veteran",
    label: "Are you a veteran?",
    type: "select",
    options: ["Yes", "No", "Prefer not to say"],
    required: true,
  },
];

const ApplicationPage = () => {
  const { positionId } = useParams();
  const [jobs, setJobs] = useState([]);
  const [position, setPosition] = useState(null);
  const [loading, setLoading] = useState(true);
  const [currentStep, setCurrentStep] = useState(0);
  const [formData, setFormData] = useState({});
  const [resumeFile, setResumeFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [emailError, setEmailError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    fetchJobs()
      .then((fetchedJobs) => {
        setJobs(fetchedJobs);
        const found = fetchedJobs.find((j) => j.id === positionId);
        setPosition(found || null);
      })
      .catch(() => setJobs([]))
      .finally(() => setLoading(false));
  }, [positionId]);

  const positionQuestionFields = (position?.questions || [])
    .filter((q) => q && q.trim())
    .map((q, i) => ({
      name: `positionQuestion${i}`,
      label: q,
      required: true,
    }));

  const steps = [
    { title: "Personal Information", fields: personalFields },
    { title: "Resume & Position Questions", fields: positionQuestionFields },
    { title: "Eligibility", fields: eligibilityQuestions },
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

  const handleNext = async () => {
    if (!isStepValid()) return;
    if (currentStep < steps.length - 1) {
      setCurrentStep((prev) => prev + 1);
    } else {
      setSubmitting(true);
      setSubmitError("");
      setEmailError("");
      try {
        const applicationData = {
          name: `${formData.firstName || ""} ${formData.lastName || ""}`.trim(),
          email: formData.emailAddress || "",
          phone: formData.phoneNumber || "",
          address: formData.address || "",
          positionName: position?.name || "",
          positionId: position?.id || "",
          disability: formData.disability || "",
          workAuthorization: formData.workAuthorization || "",
          veteran: formData.veteran || "",
          questions: formData,
        };
        const res = await submitJobApplication(applicationData, resumeFile);
        // Check email send results from the backend
        const emails = res?.data?.emails || {};
        const confirmationErr = emails.confirmation?.error || emails.confirmation?.reason;
        const forwardErr = emails.forward?.error || emails.forward?.reason;
        if (confirmationErr || forwardErr) {
          const msgParts = [];
          if (confirmationErr) msgParts.push(`Confirmation email: ${confirmationErr}`);
          if (forwardErr) msgParts.push(`Internal forward: ${forwardErr}`);
          setEmailError(msgParts.join(" | "));
        }
        setSubmitted(true);
      } catch (err) {
        console.error("[ApplicationPage] Submit failed:", err);
        setSubmitError(err.message || "Failed to submit application. Please try again.");
      } finally {
        setSubmitting(false);
      }
    }
  };

  const handleBack = () => {
    if (currentStep > 0) setCurrentStep((prev) => prev - 1);
  };

  if (loading || !position) {
    return (
      <div>
        <Navbar />
        <div style={{ height: "46.1px" }}></div>
        <div className="inquiry-container">
          <p>Loading position...</p>
        </div>
        <Footer />
      </div>
    );
  }

  if (submitted) {
    return (
      <div>
        <Navbar />
        <div style={{ height: "46.1px" }}></div>
        <div className="inquiry-container">
          <div className="inquiry-submitted">
            <p style={{ fontWeight: "bold" }}>Application Submitted</p>
            <p>
              Thank you for applying to {position.name}. We will review your
              application and be in touch.
            </p>
            {emailError && (
              <p style={{ color: "red", fontWeight: "bold", marginTop: "12px" }}>
                Email notification issue: {emailError}
              </p>
            )}
            <button className="btn btn-blue" onClick={() => window.history.back()}>
              Close
            </button>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div>
      <Navbar />
      <div style={{ height: "46.1px" }}></div>
      <div className="inquiry-container">
        <p className="inquiry-title" style={{ fontWeight: "bold" }}>
          Apply: {position.name}
        </p>

        {position.description && (
          <div className="application-job-description">
            <p style={{ fontWeight: "bold", marginBottom: "8px" }}>
              Position Description:
            </p>
            <div dangerouslySetInnerHTML={{ __html: position.description }} />
          </div>
        )}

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

          {submitError && (
            <p style={{ color: "red", fontWeight: "bold", marginTop: "12px" }}>
              {submitError}
            </p>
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
              <button className="btn btn-blue" onClick={handleBack} disabled={submitting}>
                Back
              </button>
            )}
            <button
              className="btn btn-blue"
              onClick={handleNext}
              disabled={submitting}
            >
              {submitting ? "Submitting..." : currentStep < steps.length - 1 ? "Next" : "Submit Application"}
            </button>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default ApplicationPage;