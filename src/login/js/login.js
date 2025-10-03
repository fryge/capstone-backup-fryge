// Import Firebase
import { auth } from "./firebaseConfig.js";
import { signInWithEmailAndPassword } from "firebase/auth";

document.addEventListener("DOMContentLoaded", () => {
  // Initialize Lucide icons first
  if (window.lucide) {
    window.lucide.createIcons()
  }

  // Check if user is already logged in (Keep me logged in functionality)
  checkExistingLogin()

  // Check if coming back from forgot password page
  const urlParams = new URLSearchParams(window.location.search)
  const fromForgotPassword = urlParams.get("from") === "forgot-password"

  if (fromForgotPassword) {
    const loginBox = document.querySelector(".login-box")
    loginBox.classList.add("slide-in-from-right")

    setTimeout(() => {
      loginBox.classList.remove("slide-in-from-right")
      loginBox.classList.add("slide-to-center")
    }, 50)
  }

  // 🔹 Login form handler with Firebase Auth
  document.getElementById("loginForm").addEventListener("submit", async (e) => {
    e.preventDefault()

    const email = document.getElementById("email").value
    const password = document.getElementById("password").value
    const keepLoggedIn = document.getElementById("keepLoggedIn").checked
    const loginBtn = document.querySelector(".login-btn")

    // Add loading state
    loginBtn.classList.add("loading")
    loginBtn.disabled = true

    try {
      // Clear previous errors first
      clearLoginErrors()

      // ✅ Firebase login
      const userCredential = await signInWithEmailAndPassword(auth, email, password)
      const user = userCredential.user

      // Store login session if "Keep me logged in" is checked
      if (keepLoggedIn) {
        localStorage.setItem("moberLoggedIn", "true")
        localStorage.setItem("moberUserEmail", user.email)
        localStorage.setItem("moberLoginTime", new Date().getTime())
        console.log("✅ Keep me logged in: ENABLED - User will stay logged in")
      } else {
        sessionStorage.setItem("moberLoggedIn", "true")
        sessionStorage.setItem("moberUserEmail", user.email)
        console.log("❌ Keep me logged in: DISABLED - Session only")
      }

      // Show success animation
      showLoginSuccess(user.email)
    } catch (error) {
      console.error("Login error:", error)
      showLoginError()
    }

    // Remove loading state
    loginBtn.classList.remove("loading")
    loginBtn.disabled = false
  })

  // 🔹 Check if user is already logged in
  function checkExistingLogin() {
    const persistentLogin = localStorage.getItem("moberLoggedIn")
    const sessionLogin = sessionStorage.getItem("moberLoggedIn")
    const userEmail = localStorage.getItem("moberUserEmail") || sessionStorage.getItem("moberUserEmail")
    const loginTime = localStorage.getItem("moberLoginTime")

    if (persistentLogin || sessionLogin) {
      console.log("🔍 Existing login found!")
      console.log("📧 Email:", userEmail)

      if (persistentLogin && loginTime) {
        const loginDate = new Date(Number.parseInt(loginTime))
        console.log("⏰ Login time:", loginDate.toLocaleString())
        console.log("🔒 Login type: Persistent (Keep me logged in was checked)")
      } else {
        console.log("🔒 Login type: Session only")
      }

      // Show auto-login message
      showAutoLogin(userEmail)
    }
  }

  // 🔹 Show auto-login animation
  function showAutoLogin(email) {
    const loginBox = document.querySelector(".login-box")

    const autoLoginScreen = document.createElement("div")
    autoLoginScreen.className = "success-screen show"
    autoLoginScreen.innerHTML = `
      <div class="success-icon">
        <i data-lucide="user-check"></i>
      </div>
      <h2 class="success-title">Welcome back!</h2>
      <p class="success-message">You're already logged in as ${email}. Redirecting to dashboard...</p>
      <button class="cancel-auto-login" onclick="cancelAutoLogin()">Cancel & Login as Different User</button>
    `

    // Cancel button styles
    const style = document.createElement("style")
    style.textContent = `
      .cancel-auto-login {
        background: transparent;
        border: 1px solid rgba(255,255,255,0.3);
        color: rgba(255,255,255,0.8);
        padding: 8px 16px;
        border-radius: 6px;
        font-size: 12px;
        cursor: pointer;
        margin-top: 15px;
        transition: all 0.3s ease;
      }
      .cancel-auto-login:hover {
        background: rgba(255,255,255,0.1);
        color: white;
      }
    `
    document.head.appendChild(style)

    // Hide login form and show auto-login screen
    loginBox.style.display = "none"
    document.querySelector(".container").appendChild(autoLoginScreen)

    if (window.lucide) {
      window.lucide.createIcons()
    }

    // Auto redirect after 3 seconds
    setTimeout(() => {
      window.location.href = "dashboard.html"
    }, 3000)
  }

  // 🔹 Show login success animation
  function showLoginSuccess(email) {
    const loginBox = document.querySelector(".login-box")

    let successScreen = document.querySelector(".success-screen")
    if (!successScreen) {
      successScreen = document.createElement("div")
      successScreen.className = "success-screen"
      successScreen.innerHTML = `
        <div class="success-icon">
          <i data-lucide="check"></i>
        </div>
        <h2 class="success-title">Welcome back!</h2>
        <p class="success-message">You have successfully logged in. Redirecting to your dashboard...</p>
      `
      document.querySelector(".container").appendChild(successScreen)
    }

    loginBox.classList.add("slide-out-up")

    setTimeout(() => {
      loginBox.style.display = "none"
      successScreen.style.display = "block"
      successScreen.classList.add("slide-in-from-right")

      if (window.lucide) {
        window.lucide.createIcons()
      }

      setTimeout(() => {
        successScreen.classList.remove("slide-in-from-right")
        successScreen.classList.add("slide-to-center")
        successScreen.classList.add("show")

        setTimeout(() => {
          window.location.href = "dashboard.html"
        }, 3000)
      }, 50)
    }, 500)
  }

  // 🔹 Password visibility toggle
  function attachPasswordToggle() {
    const togglePassword = document.getElementById("togglePassword")
    const passwordInput = document.getElementById("password")

    if (togglePassword && passwordInput) {
      togglePassword.replaceWith(togglePassword.cloneNode(true))
      const newTogglePassword = document.getElementById("togglePassword")

      newTogglePassword.addEventListener("click", function () {
        if (passwordInput.type === "password") {
          passwordInput.type = "text"
          this.setAttribute("data-lucide", "eye-off")
        } else {
          passwordInput.type = "password"
          this.setAttribute("data-lucide", "eye")
        }

        if (window.lucide) {
          window.lucide.createIcons()
        }

        setTimeout(() => {
          attachPasswordToggle()
        }, 10)
      })
    }
  }

  attachPasswordToggle()
})

// 🔹 Global function to cancel auto-login
function cancelAutoLogin() {
  localStorage.removeItem("moberLoggedIn")
  localStorage.removeItem("moberUserEmail")
  localStorage.removeItem("moberLoginTime")
  sessionStorage.removeItem("moberLoggedIn")
  sessionStorage.removeItem("moberUserEmail")

  console.log("🚫 Auto-login cancelled - All login data cleared")
  window.location.reload()
}

// Simplified error handling functions
function showLoginError() {
  const emailInput = document.getElementById('email')
  const passwordInput = document.getElementById('password')
  const loginError = document.getElementById('loginError')

  // Add error class to inputs
  emailInput.parentElement.classList.add('error')
  passwordInput.parentElement.classList.add('error')

  // Show error message with animation
  loginError.textContent = "Invalid email or password. Please try again."
  loginError.classList.add('show')

  // Focus on email input
  emailInput.focus()

  // Remove error state after 5 seconds
  setTimeout(() => {
    emailInput.parentElement.classList.remove('error')
    passwordInput.parentElement.classList.remove('error')
  }, 5000)
}

function clearLoginErrors() {
  const emailInput = document.getElementById('email')
  const passwordInput = document.getElementById('password')
  const loginError = document.getElementById('loginError')

  emailInput.parentElement.classList.remove('error')
  passwordInput.parentElement.classList.remove('error')
  loginError.classList.remove('show')
  loginError.textContent = ''
}
