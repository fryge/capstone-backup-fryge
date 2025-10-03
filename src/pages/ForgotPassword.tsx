import { useState } from "react";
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
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      await sendPasswordResetEmail(auth, email);
      const form = document.getElementById("forgotPasswordForm");
      form?.classList.add("slide-out-up");
      setTimeout(() => setShowSuccess(true), 500);
      toast({ title: "Success", description: "Reset link sent!" });
    } catch (error) {
      toast({ title: "Error", description: "Failed to send reset link.", variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  const handleResend = () => {
    // Port from js
    toast({ title: "Resent", description: "Link resent!" });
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
        <div id="forgotPasswordForm" className="forgot-password-form">
          <h2>Forgot your password?</h2>
          <p>No worries — we'll help you reset it.</p>
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <input type="email" id="resetEmail" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Enter your email" required />
            </div>
            <button type="submit" className={`reset-btn ${isLoading ? "loading" : ""}`} disabled={isLoading}>
              {isLoading ? "Sending..." : "Send Reset Link"}
            </button>
          </form>
          <a href="/login?from=forgot-password">Back to Login</a>
        </div>
      ) : (
        <div id="successScreen" className="success-message slide-in-right">
          <div className="icon-circle">
            <CheckCircle size={32} />
          </div>
          <h2>Check your inbox!</h2>
          <p>We've sent a password reset link to your email address.</p>
          <a href="/login">Back to Login</a>
          <p>Didn't receive an email? <button id="resendLink" onClick={handleResend}>Resend Link</button></p>
        </div>
      )}
    </div>
  );
}