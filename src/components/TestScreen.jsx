import React, { useState, useEffect, useRef } from 'react';
import CameraVerification from './CameraVerification';
import './TestScreen.css';

const TestScreen = () => {
    // State for tracking test status
    const [isTestStarted, setIsTestStarted] = useState(false);
    const [isTestSubmitted, setIsTestSubmitted] = useState(false);
    const [submissionReason, setSubmissionReason] = useState(null);

    // Question tracking
    const [currentQuestion, setCurrentQuestion] = useState(0);
    const totalQuestions = 25;

    // Camera verification state
    const [isVerifying, setIsVerifying] = useState(false);

    // Ref to track if test has already been submitted to prevent multiple calls
    const submissionFlag = useRef(false);

    /**
     * Function to handle test submission
     * @param {string} reason - The reason for submission (manual or auto)
     */
    const submitTest = (reason) => {
        if (submissionFlag.current) return; // Prevent multiple submissions

        submissionFlag.current = true;
        setIsTestSubmitted(true);
        setSubmissionReason(reason);
        setIsVerifying(false);

        console.log(`Test submitted. Reason: ${reason}`);
        // Here you would typically call an API to save the test results
    };

    /**
     * Handle moving to next question and trigger verification every 5 questions
     */
    const handleNextQuestion = () => {
        const nextIdx = currentQuestion + 1;

        // Check if next question is a verification milestone (index 5, 10, 15, 20)
        // Note: index starts at 0, so question 5 is index 4.
        // Every 5 questions means after finishing Q5, Q10, Q15, Q20.
        if (nextIdx > 0 && nextIdx % 5 === 0 && nextIdx < totalQuestions) {
            setIsVerifying(true);
        }

        if (nextIdx < totalQuestions) {
            setCurrentQuestion(nextIdx);
        } else {
            submitTest("Manual Submission");
        }
    };

    useEffect(() => {
        // Only add listeners if the test is active, not submitted, and not in verification modal
        if (!isTestStarted || isTestSubmitted || isVerifying) return;

        /**
         * Detection logic for Tab Switch or Browser Minimizing
         */
        const handleVisibilityChange = () => {
            if (document.hidden) {
                submitTest("Tab switch or browser minimized detected");
            }
        };

        /**
         * Detection logic for Window Blur (Alt-Tab, DevTools, or clicking outside)
         */
        const handleBlur = () => {
            setTimeout(() => {
                if (!document.hasFocus() && !submissionFlag.current) {
                    submitTest("Window focus lost (Alt-Tab or DevTools detected)");
                }
            }, 100);
        };

        /**
         * Backup: prevent accidental navigation or refresh
         */
        const handleBeforeUnload = (e) => {
            if (!submissionFlag.current) {
                e.preventDefault();
                e.returnValue = ''; // Standard browser prompt
            }
        };

        // Add event listeners
        document.addEventListener('visibilitychange', handleVisibilityChange);
        window.addEventListener('blur', handleBlur);
        window.addEventListener('beforeunload', handleBeforeUnload);

        // Clean up event listeners on unmount or when test ends
        return () => {
            document.removeEventListener('visibilitychange', handleVisibilityChange);
            window.removeEventListener('blur', handleBlur);
            window.removeEventListener('beforeunload', handleBeforeUnload);
        };
    }, [isTestStarted, isTestSubmitted, isVerifying]);

    // UI for Violation State
    if (isTestSubmitted && submissionReason && submissionReason !== "Manual Submission") {
        return (
            <div className="test-container">
                <div className="test-card violation-overlay">
                    <span className="violation-icon">🚫</span>
                    <h2 className="violation-title">Test Terminated</h2>
                    <p className="violation-message">
                        Your test has been automatically submitted due to a security violation:<br />
                        <strong>{submissionReason}</strong>
                    </p>
                    <div className="warning-banner">
                        Further interaction has been disabled to ensure integrity.
                    </div>
                    <button className="primary-btn" onClick={() => window.location.reload()}>
                        Back to Dashboard
                    </button>
                </div>

                {/* Render camera even in violation state to handle cleanup properly */}
                <CameraVerification
                    isActive={false}
                    onViolation={submitTest}
                />
            </div>
        );
    }

    // UI for Success Submission State
    if (isTestSubmitted) {
        return (
            <div className="test-container">
                <div className="test-card" style={{ textAlign: 'center' }}>
                    <h2 style={{ fontSize: '2rem', marginBottom: '1rem' }}>Test Submitted</h2>
                    <p style={{ color: '#94a3b8', marginBottom: '2rem' }}>
                        Thank you for completing the assessment. Your responses have been recorded.
                    </p>
                    <button className="primary-btn" onClick={() => window.location.reload()}>
                        Finish
                    </button>
                </div>
            </div>
        );
    }

    // Start Screen
    if (!isTestStarted) {
        return (
            <div className="test-container">
                <div className="test-card">
                    <h1>Security Certification Assessment</h1>
                    <p style={{ margin: '1.5rem 0', color: '#94a3b8' }}>
                        This assessment requires **Camera Access** and stays in **Full Screen Mode**.
                        - Every 5 questions, you must verify your presence.
                        - Leaving the window or closing the camera will terminate the test.
                    </p>
                    <div className="warning-banner">
                        ⚠️ DO NOT leave this window or cover your camera once the test begins.
                    </div>
                    <button className="primary-btn" onClick={() => setIsTestStarted(true)}>
                        I Understand, Start Test
                    </button>
                </div>
            </div>
        );
    }

    // Active Test UI
    return (
        <div className="test-container">
            {/* Camera Verification System */}
            <CameraVerification
                isActive={isTestStarted && !isTestSubmitted}
                triggerVerification={isVerifying}
                onVerificationComplete={() => setIsVerifying(false)}
                onViolation={submitTest}
            />

            <div className={`test-card ${isVerifying ? 'blur-sm' : ''}`}>
                <header className="test-header">
                    <div>
                        <h1>Security Assessment</h1>
                        <p style={{ color: '#94a3b8', fontSize: '0.8rem', marginTop: '0.5rem' }}>
                            Question {currentQuestion + 1} of {totalQuestions}
                        </p>
                    </div>
                    <div className="status-badge">Test Active</div>
                </header>

                <div className="test-content">
                    <div className="question-block">
                        <p className="question-text">
                            {currentQuestion + 1}. Which of the following best describes the purpose of periodic human verification?
                        </p>
                        <div className="answer-options">
                            <button className="option-btn">A) To record the entire test session for review</button>
                            <button className="option-btn selected">B) To ensure the original test-taker is still present and active</button>
                            <button className="option-btn">C) To provide help to the user if they are stuck</button>
                            <button className="option-btn">D) To calibrate the browser's focus detection algorithm</button>
                        </div>
                    </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem' }}>
                    <button className="primary-btn" onClick={handleNextQuestion}>
                        {currentQuestion === totalQuestions - 1 ? 'Finish Test' : 'Next Question'}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default TestScreen;
