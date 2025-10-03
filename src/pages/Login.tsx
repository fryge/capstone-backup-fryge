import { useState, useEffect } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { Eye, EyeOff, Mail, Lock } from "lucide-react";
import "../styles/login.css"; // Your custom CSS
import bgImg from "../assets/bg2.png"; // Van image
import logo from "../assets/logo.png"; // Logo
import { auth } from "../firebase/firebaseConfig"; // For Firebase auth
import { signInWithEmailAndPassword } from "firebase/auth";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [keepLoggedIn, setKeepLoggedIn] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();
  const location = useLocation();

  // Redirect if already authenticated (placeholder; adjust if AuthContext manages this)
  // if (isAuthenticated) { return <Navigate to="/dashboard" replace />; } // Commented out until AuthContext is confirmed

  // Port checkExistingLogin and forgot-password animation
  useEffect(() => {
    const persistentLogin = localStorage.getItem("moberLoggedIn");
    const sessionLogin = sessionStorage.getItem("moberLoggedIn");
    if (persistentLogin || sessionLogin) {
      // Assume logged in; update AuthContext or redirect if needed
      // For now, this is a placeholder; you might want to call a login success action
    }

    if (location.search.includes("from=forgot-password")) {
      const loginBox = document.querySelector(".login-box") as HTMLDivElement | null;
      if (loginBox) {
        loginBox.classList.add("slide-in-from-right");
        setTimeout(() => {
          loginBox.classList.remove("slide-in-from-right");
          loginBox.classList.add("slide-to-center");
        }, 50);
      }
    }
  }, [location]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      // Use Firebase directly (port from login.js)
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      if (keepLoggedIn) {
        localStorage.setItem("moberLoggedIn", "true");
        localStorage.setItem("moberUserEmail", user.email || "");
        localStorage.setItem("moberLoginTime", Date.now().toString());
      } else {
        sessionStorage.setItem("moberLoggedIn", "true");
        sessionStorage.setItem("moberUserEmail", user.email || "");
      }
      toast({ title: "Welcome back!", description: "You have successfully logged in." });
      // Redirect manually since AuthContext isn't fully integrated yet
      window.location.href = "/dashboard"; // Use replace if needed
    } catch (error) {
      console.error("Login error:", error);
      toast({
        title: "Login failed",
        description: "Invalid email or password. Try routing@mober.com / route123",
        variant: "destructive",
      });
      const inputs = document.querySelectorAll(".input-wrapper");
      inputs.forEach((el) => el.classList.add("error"));
      setTimeout(() => inputs.forEach((el) => el.classList.remove("error")), 5000);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="container">
      <div className="left-bg">
        <img src={bgImg} alt="Background van" className="bg-img" />
      </div>
      <div className="background-circles">
        <div className="circle circle1"></div>
        <div className="circle circle2"></div>
        <div className="circle circle3"></div>
        <div className="circle circle4"></div>
        <div className="circle circle5"></div>
        <div className="circle circle6"></div>
      </div>
      <div className="login-box">
        <div className="logo">
          <img src={logo} alt="Mober Logo" />
        </div>
        <h1 className="welcome">Welcome</h1>
        <form id="loginForm" onSubmit={handleSubmit}>
          <div id="loginError"></div>
          
          <div className="input-group">
            <div className="input-wrapper">
              <Mail className="input-icon" />
              <input 
                type="email" 
                id="email" 
                value={email} 
                onChange={(e) => setEmail(e.target.value)} 
                placeholder="Email" 
                required 
              />
            </div>
          </div>

          <div className="input-group">
            <div className="input-wrapper">
              <Lock className="input-icon" />
              <input
                type={showPassword ? "text" : "password"}
                id="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                required
              />
              <div onClick={() => setShowPassword(!showPassword)} className="eye-icon">
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </div>
            </div>
          </div>

          <div className="form-options">
            <div className="checkbox-group">
              <input 
                type="checkbox" 
                id="keepLoggedIn" 
                className="checkbox"
                checked={keepLoggedIn} 
                onChange={(e) => setKeepLoggedIn(e.target.checked)} 
              />
              <label htmlFor="keepLoggedIn">Keep me logged in</label>
            </div>
            <a href="/forgot-password" className="forgot-password">Forgot Password?</a>
          </div>

          <button 
            type="submit" 
            className={`login-btn ${isLoading ? "loading" : ""}`} 
            disabled={isLoading}
          >
            {isLoading ? "Logging in..." : "Log In"}
          </button>
        </form>
      </div>
    </div>
  );
}