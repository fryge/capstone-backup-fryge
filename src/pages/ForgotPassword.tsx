import { useState, useEffect } from "react";
import { sendPasswordResetEmail } from "firebase/auth";
import { auth } from "../firebase/firebaseConfig";
import { CheckCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import "../styles/forgot_password.css";
import bgImg from "../assets/bg2.png";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [showSuccess, setShowSuccess] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [successBoxAnimated, setSuccessBoxAnimated] = useState(false); // New state
  const [resendText, setResendText] = useState("Resend Link");
  const [isResending, setIsResending] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      await sendPasswordResetEmail(auth, email);
      const form = document.getElementById("forgotPasswordForm");
      form?.classList.add("slide-out-right");
      setTimeout(() => {
        setShowSuccess(true);
        // Trigger animation for success box after it's rendered
        setTimeout(() => setSuccessBoxAnimated(true), 50); // Small delay to allow rendering
      }, 500);
      toast({ title: "Success", description: "Reset link sent!" });
    } catch (error) {
      toast({ title: "Error", description: "Failed to send reset link.", variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  const handleResend = async () => {
    setIsResending(true);
    try {
      await sendPasswordResetEmail(auth, email);
      setResendText("Link Sent!");
      setTimeout(() => {
        setResendText("Resend Link");
        setIsResending(false);
      }, 2000);
    } catch (error) {
      toast({ title: "Error", description: "Failed to resend link.", variant: "destructive" });
      setIsResending(false);
    }
  };

  return (
    <div className="container">
      <div className="left-bg">
        <img src={bgImg} alt="Delivery background" className="bg-img" />
      </div>
      <div className="background-circles">
        <div className="circle circle1"></div>
        <div className="circle circle2"></div>
        <div className="circle circle3"></div>
        <div className="circle circle4"></div>
        <div className="circle circle5"></div>
        <div className="circle circle6"></div>
      </div>
      {!showSuccess ? (
        <div id="forgotPasswordForm" className="forgot-password-box">
          <div className="icon-container">
            <div className="icon-circle">
              <svg className="main-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
            </div>
          </div>
          <h1 className="fyp">Forgot your password?</h1>
          <p className="subtitle">No worries — we'll help you reset it.</p>
          <form onSubmit={handleSubmit}>
            <div className="input-group">
              <label htmlFor="resetEmail">Email Address</label>
              <div className="input-wrapper">
                <svg className="input-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
                <input type="email" id="resetEmail" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Enter your email" required />
              </div>
            </div>
            <button type="submit" className={`reset-btn ${isLoading ? "loading" : ""}`} disabled={isLoading}>
              {isLoading ? "Sending..." : "Send Reset Link"}
            </button>
          </form>
          <a href="/login?from=forgot-password" className="back-link">
            <svg className="back-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Back to Login
          </a>
        </div>
      ) : (
        <div id="successScreen" className={`success-box ${successBoxAnimated ? "slide-in-center" : "slide-in-right"}`}>
          <div className="icon-container">
            <div className="icon-circle success">
              <CheckCircle size={32} className="main-icon" />
            </div>
          </div>
          <h1 className="fyp">Check your inbox!</h1>
          <p className="subtitle">We've sent a password reset link to your email address. Please follow the instructions to set a new password.</p>
          <a href="/login" className="back-to-login-btn">
            <svg className="back-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Back to Login
          </a>
          <div className="resend-section">
            Didn't receive an email? <button id="resendLink" onClick={handleResend} className="resend-link" disabled={isResending}>{resendText}</button>
          </div>
        </div>
      )}
    </div>
  );
}