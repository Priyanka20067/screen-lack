import React, { useEffect, useRef, useState } from 'react';
import './CameraVerification.css';

/**
 * CameraVerification Component
 * @param {boolean} isActive - Whether the test is currently active
 * @param {boolean} triggerVerification - Boolean to trigger the 2s verification flow
 * @param {function} onVerificationComplete - Callback when 2s verification finishes
 * @param {function} onViolation - Callback for security violations (denied, interrupted)
 */
const CameraVerification = ({ isActive, triggerVerification, onVerificationComplete, onViolation }) => {
    const videoRef = useRef(null);
    const streamRef = useRef(null);
    const canvasRef = useRef(null);
    const [showModal, setShowModal] = useState(false);
    const [countdown, setCountdown] = useState(2);
    const [error, setError] = useState(null);

    // Initialize Camera on Mount or Test Start
    useEffect(() => {
        const startCamera = async () => {
            try {
                const stream = await navigator.mediaDevices.getUserMedia({
                    video: { width: 640, height: 480 },
                    audio: false
                });

                streamRef.current = stream;
                if (videoRef.current) {
                    videoRef.current.srcObject = stream;
                }

                // Monitor stream for interruptions (hardware disconnect)
                stream.getVideoTracks()[0].onended = () => {
                    onViolation("Camera feed interrupted");
                };

            } catch (err) {
                console.error("Camera access denied:", err);
                setError("Camera access is required for this test.");
                onViolation("Camera permission denied");
            }
        };

        if (isActive) {
            startCamera();
        }

        // Cleanup: Turn off camera on unmount or when isActive becomes false
        return () => {
            if (streamRef.current) {
                streamRef.current.getTracks().forEach(track => track.stop());
            }
        };
    }, [isActive, onViolation]);

    // Handle Verification Trigger
    useEffect(() => {
        let timer;
        if (triggerVerification && !showModal) {
            setShowModal(true);
            setCountdown(2);

            // Start 2-second countdown
            const interval = setInterval(() => {
                setCountdown(prev => {
                    if (prev <= 1) {
                        clearInterval(interval);
                        return 0;
                    }
                    return prev - 1;
                });
            }, 1000);

            // Final Capture and Completion
            timer = setTimeout(() => {
                captureFrame();
                setShowModal(false);
                onVerificationComplete();
            }, 2000);
        }

        return () => {
            clearTimeout(timer);
        };
    }, [triggerVerification, onVerificationComplete]);

    /**
     * Captures a single frame, converts to a temporary hash/proof, and discards
     */
    const captureFrame = () => {
        if (!videoRef.current || !canvasRef.current) return;

        const canvas = canvasRef.current;
        const video = videoRef.current;
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;

        const context = canvas.getContext('2d');
        context.drawImage(video, 0, 0, canvas.width, canvas.height);

        // In a real scenario, you'd process this image via AI here.
        // We convert it to a placeholder "proof" and then clear the canvas.
        const imageData = canvas.toDataURL('image/jpeg');
        const proofHash = btoa(imageData.substring(0, 100)); // Mocking a proof hash

        console.log("Human Verification Proof Generated:", proofHash);

        // Immediately clear canvas to discard image
        context.clearRect(0, 0, canvas.width, canvas.height);
    };

    if (!isActive && !showModal) return null;

    return (
        <>
            {/* Hidden canvas for frame capture */}
            <canvas ref={canvasRef} style={{ display: 'none' }} />

            {/* Picture-in-Picture Camera Preview */}
            <div className="camera-pip">
                <video ref={videoRef} autoPlay playsInline muted />
            </div>

            {/* Verification Modal Overlay */}
            {showModal && (
                <div className="verification-overlay">
                    <div className="verification-card">
                        <h2 className="finger-instruction">
                            Show your fingers to the camera
                        </h2>
                        <p style={{ color: '#94a3b8' }}>Confirming human presence...</p>
                        <div className="countdown-timer">{countdown}</div>
                        <p className="verification-status">Hold still for verification</p>
                    </div>
                </div>
            )}

            {/* Error Alert */}
            {error && (
                <div className="camera-error">
                    ⚠️ {error}
                </div>
            )}
        </>
    );
};

export default CameraVerification;
