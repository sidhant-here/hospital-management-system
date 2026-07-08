"use client";
import { useState, useEffect, useCallback } from "react";

interface TourStep {
  target: string; // CSS selector
  title: string;
  description: string;
  position: "bottom" | "right" | "left" | "top";
}

const TOUR_STEPS: TourStep[] = [
  {
    target: ".app-sidebar",
    title: "Navigation Sidebar",
    description:
      "Use the sidebar to navigate between different sections: Dashboard, Patients, Appointments, EMR, Pharmacy, AI Chat, and Settings.",
    position: "right",
  },
  {
    target: ".stat-card",
    title: "Real-Time Stats",
    description:
      "These cards show live metrics — today's appointments, pending reports, AI alerts, and patients on medication. They update automatically.",
    position: "bottom",
  },
  {
    target: ".header-search",
    title: "Quick Search",
    description:
      'Search for any patient by name or MRN. Pro tip: Press Ctrl+K from anywhere to focus the search bar instantly!',
    position: "bottom",
  },
  {
    target: ".quick-actions-grid",
    title: "Quick Actions",
    description:
      "Jump to common tasks like registering patients, scheduling appointments, checking pharmacy inventory, or opening the EMR.",
    position: "bottom",
  },
  {
    target: ".notification-wrapper",
    title: "AI Alerts & Notifications",
    description:
      "The bell icon shows real-time AI-generated alerts about low stock medications, expiring drugs, and patient health flags. Stay informed!",
    position: "bottom",
  },
];

const STORAGE_KEY = "aihms_tour_completed";

interface WelcomeTourProps {
  forceShow?: boolean;
  onClose?: () => void;
}

export default function WelcomeTour({ forceShow, onClose }: WelcomeTourProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [isVisible, setIsVisible] = useState(false);
  const [spotlightRect, setSpotlightRect] = useState<DOMRect | null>(null);

  useEffect(() => {
    if (forceShow) {
      setCurrentStep(0);
      setIsVisible(true);
      return;
    }
    const completed = localStorage.getItem(STORAGE_KEY);
    if (!completed) {
      // Delay to let page render
      const timer = setTimeout(() => setIsVisible(true), 800);
      return () => clearTimeout(timer);
    }
  }, [forceShow]);

  const updateSpotlight = useCallback(() => {
    if (!isVisible) return;
    const step = TOUR_STEPS[currentStep];
    const el = document.querySelector(step.target);
    if (el) {
      const rect = el.getBoundingClientRect();
      setSpotlightRect(rect);
    }
  }, [currentStep, isVisible]);

  useEffect(() => {
    updateSpotlight();
    window.addEventListener("resize", updateSpotlight);
    return () => window.removeEventListener("resize", updateSpotlight);
  }, [updateSpotlight]);

  const handleNext = () => {
    if (currentStep < TOUR_STEPS.length - 1) {
      setCurrentStep((prev) => prev + 1);
    } else {
      handleFinish();
    }
  };

  const handleSkip = () => {
    handleFinish();
  };

  const handleFinish = () => {
    localStorage.setItem(STORAGE_KEY, "true");
    setIsVisible(false);
    onClose?.();
  };

  if (!isVisible || !spotlightRect) return null;

  const step = TOUR_STEPS[currentStep];
  const isLast = currentStep === TOUR_STEPS.length - 1;

  // Calculate tooltip position
  const getTooltipStyle = (): React.CSSProperties => {
    const pad = 16;
    switch (step.position) {
      case "right":
        return {
          top: spotlightRect.top + 20,
          left: spotlightRect.right + pad,
        };
      case "left":
        return {
          top: spotlightRect.top + 20,
          right: window.innerWidth - spotlightRect.left + pad,
        };
      case "bottom":
        return {
          top: spotlightRect.bottom + pad,
          left: Math.max(
            16,
            Math.min(
              spotlightRect.left,
              window.innerWidth - 356
            )
          ),
        };
      case "top":
        return {
          bottom: window.innerHeight - spotlightRect.top + pad,
          left: spotlightRect.left,
        };
      default:
        return { top: spotlightRect.bottom + pad, left: spotlightRect.left };
    }
  };

  return (
    <div className="tour-overlay">
      {/* Spotlight */}
      <div
        className="tour-spotlight"
        style={{
          top: spotlightRect.top - 8,
          left: spotlightRect.left - 8,
          width: spotlightRect.width + 16,
          height: spotlightRect.height + 16,
        }}
      />

      {/* Tooltip */}
      <div className="tour-tooltip" style={getTooltipStyle()} key={currentStep}>
        <h3>{step.title}</h3>
        <p>{step.description}</p>
        <div className="tour-footer">
          <div className="tour-dots">
            {TOUR_STEPS.map((_, i) => (
              <div
                key={i}
                className={`tour-dot ${i === currentStep ? "active" : ""}`}
              />
            ))}
          </div>
          <div className="tour-actions">
            <button className="btn-secondary btn-sm" onClick={handleSkip}>
              {isLast ? "Done" : "Skip"}
            </button>
            {!isLast && (
              <button className="btn-primary btn-sm" onClick={handleNext}>
                Next
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/** Utility to reset tour state so it shows again */
export function resetTour() {
  localStorage.removeItem(STORAGE_KEY);
}
