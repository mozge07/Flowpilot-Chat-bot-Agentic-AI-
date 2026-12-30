import "./CreateAgent.css";
import React, { useState, useEffect } from "react";
import { apiFetch } from "../../utils/api.js";

function CreateAgent({ onCancel, onCreated  }) {
    const [faqs, setFaqs] = useState([]);
    const [faqLoading, setFaqLoading] = useState(true);
    const [currentStep, setCurrentStep] = useState(1);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const [formData, setFormData] = useState({
        agentName: "",
        description: "",
        agentType: "",
        agentRole: "",
        instructions: "",
        selectedFaqs: [],
        avatar: "",
        primaryColor: "#7546DB",
        welcomeMessage: "Hi! How can I help you today?",
        widgetPosition: "bottom-right"
    });

    useEffect(() => {
        const fetchFaqs = async () => {
            try {
                const response = await apiFetch("/api/faqs");
                const data = await response.json();

                if (!response.ok) {
                    throw new Error(data.message || "Failed to fetch FAQs");
                }

                setFaqs(data.faqs || []);
            } catch (error) {
                console.error("Error fetching FAQs:", error);
            } finally {
                setFaqLoading(false);
            }
        };

        fetchFaqs();
    }, []);

    const handleCreateAgent = async () => {
        try {
            setIsSubmitting(true);

            const response = await apiFetch("/api/agents", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    name: formData.agentName,
                    description: formData.description,
                    type: formData.agentType,
                    agentRole: formData.agentRole,
                    instructions: formData.instructions,
                    selectedFaqs: formData.selectedFaqs,
                    selectedDocuments: [],
                    avatar: formData.avatar,
                    primaryColor: formData.primaryColor,
                    welcomeMessage: formData.welcomeMessage,
                    widgetPosition: formData.widgetPosition
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Failed to create agent");
            }

            alert("Agent Created Successfully!");
            onCreated?.();

        } catch (error) {
            console.error("Create Agent Error:", error);
            alert(error.message || "Failed to create agent.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleNext = () => {
        if (currentStep === 1) {
            if (
                !formData.agentName.trim() ||
                !formData.description.trim() ||
                !formData.agentType
            ) {
                alert("Please fill in all required fields before proceeding.");
                return;
            }
        }

        if (currentStep === 2) {
            if (
                !formData.agentRole.trim() ||
                !formData.instructions.trim()
            ) {
                alert("Please fill in the agent role and instructions.");
                return;
            }
        }

        if (currentStep === 3) {
            if (faqLoading) {
                alert("Please wait while FAQs are loading.");
                return;
            }

            if (formData.selectedFaqs.length === 0) {
                alert("Please select at least one FAQ.");
                return;
            }
        }

        if (currentStep === 4) {
            if (!formData.welcomeMessage.trim()) {
                alert("Please enter a welcome message.");
                return;
            }
        }

        if (currentStep === 5) {
            handleCreateAgent();
        } else {
            setCurrentStep(prev => prev + 1);
        }
    };

    return (
        <section className="create-agent-page">

            <header className="create-agent-header">
                <div>
                    <h1>Create AI Agent</h1>
                    <p>Set up your AI assistant in a few simple steps.</p>
                </div>

                <button
                    type="button"
                    className="cancel-create-agent-btn"
                    onClick={onCancel}
                    disabled={isSubmitting}
                >
                    Cancel
                </button>
            </header>

            <div className="wizard-content">

                {/* Progress */}
                <div className="wizard-progress">
                    <div className="progress-steps">
                        {[1, 2, 3, 4, 5].map(step => (
                            <React.Fragment key={step}>
                                <span
                                    className={`step ${currentStep >= step ? "active" : ""}`}
                                >
                                    {step}
                                </span>

                                {step < 5 && (
                                    <span className="step-line"></span>
                                )}
                            </React.Fragment>
                        ))}
                    </div>

                    <div className="progress-labels">
                        {[
                            "Basic Info",
                            "Instructions",
                            "Knowledge",
                            "Appearance",
                            "Review"
                        ].map((label, index) => (
                            <span
                                key={label}
                                className={currentStep === index + 1 ? "active-label" : ""}
                            >
                                {label}
                            </span>
                        ))}
                    </div>
                </div>

                {/* Step 1: Basic Information */}
                {currentStep === 1 && (
                    <>
                        <h2>Basic Information</h2>
                        <p>Let's give your AI agent an identity.</p>

                        <div className="agent-form">

                            <div className="form-group">
                                <label>Agent Name</label>
                                <input
                                    type="text"
                                    placeholder="e.g. Customer Support Agent"
                                    value={formData.agentName}
                                    onChange={e =>
                                        setFormData({
                                            ...formData,
                                            agentName: e.target.value
                                        })
                                    }
                                />
                            </div>

                            <div className="form-group">
                                <label>Description</label>
                                <textarea
                                    placeholder="What will your AI agent help customers with?"
                                    rows="3"
                                    value={formData.description}
                                    onChange={e =>
                                        setFormData({
                                            ...formData,
                                            description: e.target.value
                                        })
                                    }
                                />
                            </div>

                            <div className="form-group">
                                <label>Agent Type</label>
                                <select
                                    value={formData.agentType}
                                    onChange={e =>
                                        setFormData({
                                            ...formData,
                                            agentType: e.target.value
                                        })
                                    }
                                >
                                    <option value="">Select agent type</option>
                                    <option value="support">Customer Support</option>
                                    <option value="sales">Sales Assistant</option>
                                    <option value="faq">FAQ Assistant</option>
                                </select>
                            </div>

                        </div>
                    </>
                )}

                {/* Step 2: Instructions */}
                {currentStep === 2 && (
                    <>
                        <h2>Agent Instructions</h2>
                        <p>Define your agent's role and how it should behave.</p>

                        <div className="agent-form">

                            <div className="form-group">
                                <label>Agent Role</label>
                                <input
                                    type="text"
                                    placeholder="e.g. Provide customer support representative"
                                    value={formData.agentRole}
                                    onChange={e =>
                                        setFormData({
                                            ...formData,
                                            agentRole: e.target.value
                                        })
                                    }
                                />
                            </div>

                            <div className="form-group">
                                <label>Instructions</label>
                                <textarea
                                    placeholder="Describe how your agent should behave..."
                                    rows="5"
                                    value={formData.instructions}
                                    onChange={e =>
                                        setFormData({
                                            ...formData,
                                            instructions: e.target.value
                                        })
                                    }
                                />
                            </div>

                        </div>
                    </>
                )}

                {/* Step 3: Knowledge Base */}
                {currentStep === 3 && (
                    <>
                        <h2>Knowledge Base</h2>
                        <p>Select FAQs your AI agent can reference.</p>

                        {faqLoading ? (
                            <p>Loading FAQs...</p>
                        ) : faqs.length === 0 ? (
                            <p>
                                No FAQs available. Please add FAQs in the Knowledge Base first.
                            </p>
                        ) : (
                            <div className="knowledge-list">
                                {faqs.map(faq => (
                                    <label
                                        key={faq._id}
                                        className="knowledge-item"
                                    >
                                        <input
                                            type="checkbox"
                                            checked={formData.selectedFaqs.includes(faq._id)}
                                            onChange={e => {
                                                if (e.target.checked) {
                                                    setFormData(prev => ({
                                                        ...prev,
                                                        selectedFaqs: [
                                                            ...prev.selectedFaqs,
                                                            faq._id
                                                        ]
                                                    }));
                                                } else {
                                                    setFormData(prev => ({
                                                        ...prev,
                                                        selectedFaqs: prev.selectedFaqs.filter(
                                                            id => id !== faq._id
                                                        )
                                                    }));
                                                }
                                            }}
                                        />

                                        <div>
                                            <h3>{faq.question}</h3>
                                            <span>{faq.category}</span>
                                        </div>
                                    </label>
                                ))}
                            </div>
                        )}
                    </>
                )}

                {/* Step 4: Appearance */}
                {currentStep === 4 && (
                    <>
                        <h2>Appearance</h2>
                        <p>Customize how your AI agent appears to customers.</p>

                        <div className="agent-form">

                            <div className="form-group">
                                <label>Agent Avatar</label>

                                <div className="avatar-options">
                                    {["🤖", "💬", "🎧", "✨"].map(avatar => (
                                        <button
                                            type="button"
                                            key={avatar}
                                            className={`avatar-option ${
                                                formData.avatar === avatar ? "selected" : ""
                                            }`}
                                            onClick={() =>
                                                setFormData(prev => ({
                                                    ...prev,
                                                    avatar
                                                }))
                                            }
                                        >
                                            {avatar}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="form-group">
                                <label>Primary Color</label>

                                <div className="color-options">
                                    {[
                                        "#7546DB",
                                        "#2563EB",
                                        "#16A34A",
                                        "#EA580C",
                                        "#DB2777"
                                    ].map(color => (
                                        <button
                                            type="button"
                                            key={color}
                                            className={`color-option ${
                                                formData.primaryColor === color ? "selected" : ""
                                            }`}
                                            style={{ backgroundColor: color }}
                                            onClick={() =>
                                                setFormData(prev => ({
                                                    ...prev,
                                                    primaryColor: color
                                                }))
                                            }
                                        />
                                    ))}
                                </div>
                            </div>

                            <div className="form-group">
                                <label>Welcome Message</label>

                                <textarea
                                    rows="3"
                                    placeholder="Write a welcome message..."
                                    value={formData.welcomeMessage}
                                    onChange={e =>
                                        setFormData(prev => ({
                                            ...prev,
                                            welcomeMessage: e.target.value
                                        }))
                                    }
                                />

                                <span className="field-hint">
                                    This message will appear when a customer opens the chat.
                                </span>
                            </div>

                            <div className="form-group">
                                <label>Widget Position</label>

                                <div className="position-options">
                                    {[
                                        { value: "bottom-right", label: "Bottom Right" },
                                        { value: "bottom-left", label: "Bottom Left" }
                                    ].map(position => (
                                        <button
                                            type="button"
                                            key={position.value}
                                            className={`position-option ${
                                                formData.widgetPosition === position.value
                                                    ? "selected"
                                                    : ""
                                            }`}
                                            onClick={() =>
                                                setFormData(prev => ({
                                                    ...prev,
                                                    widgetPosition: position.value
                                                }))
                                            }
                                        >
                                            {position.label}
                                        </button>
                                    ))}
                                </div>
                            </div>

                        </div>
                    </>
                )}

                {/* Step 5: Review */}
                {currentStep === 5 && (
                    <>
                        <h2>Review Your AI Agent</h2>
                        <p>Review your configuration before creating your agent.</p>

                        <div className="review-section">
                            <h3>Basic Information</h3>

                            <div className="review-item">
                                <span>Agent Name</span>
                                <strong>{formData.agentName}</strong>
                            </div>

                            <div className="review-item">
                                <span>Description</span>
                                <strong>{formData.description}</strong>
                            </div>

                            <div className="review-item">
                                <span>Agent Type</span>
                                <strong>{formData.agentType}</strong>
                            </div>
                        </div>

                        <div className="review-section">
                            <h3>Agent Instructions</h3>

                            <div className="review-item">
                                <span>Agent Role</span>
                                <strong>{formData.agentRole}</strong>
                            </div>

                            <div className="review-item">
                                <span>Instructions</span>
                                <strong>{formData.instructions}</strong>
                            </div>
                        </div>

                        <div className="review-section">
                            <h3>Knowledge Base</h3>

                            <div className="review-item">
                                <span>Selected FAQs</span>
                                <strong>{formData.selectedFaqs.length}</strong>
                            </div>
                        </div>

                        <div className="review-section">
                            <h3>Appearance</h3>

                            <div className="review-item">
                                <span>Selected Avatar</span>
                                <strong>{formData.avatar || "Not selected"}</strong>
                            </div>

                            <div className="review-item">
                                <span>Primary Color</span>

                                <div className="review-color">
                                    <span
                                        className="review-color-swatch"
                                        style={{ backgroundColor: formData.primaryColor }}
                                    />
                                    <strong>{formData.primaryColor}</strong>
                                </div>
                            </div>

                            <div className="review-item">
                                <span>Welcome Message</span>
                                <strong>{formData.welcomeMessage}</strong>
                            </div>

                            <div className="review-item">
                                <span>Widget Position</span>
                                <strong>{formData.widgetPosition}</strong>
                            </div>
                        </div>
                    </>
                )}

                {/* Navigation */}
                <div className="wizard-actions">
                    <button
                        type="button"
                        className="wizard-back-btn"
                        onClick={() =>
                            setCurrentStep(prev => Math.max(prev - 1, 1))
                        }
                        disabled={currentStep === 1 || isSubmitting}
                    >
                        ← Back
                    </button>

                    <button
                        type="button"
                        className="wizard-next-btn"
                        onClick={handleNext}
                        disabled={isSubmitting}
                    >
                        {currentStep === 5
                            ? (isSubmitting ? "Creating..." : "Create Agent")
                            : "Continue →"
                        }
                    </button>
                </div>

            </div>
        </section>
    );
}

export default CreateAgent;
