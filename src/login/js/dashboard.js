document.addEventListener("DOMContentLoaded", () => {
    // Initialize Lucide icons
    if (window.lucide) {
      window.lucide.createIcons()
    }
  
    // Check if user is actually logged in (security check)
    const isLoggedIn = localStorage.getItem("moberLoggedIn") || sessionStorage.getItem("moberLoggedIn")
    const userEmail = localStorage.getItem("moberUserEmail") || sessionStorage.getItem("moberUserEmail")
  
    if (!isLoggedIn) {
      // User is not logged in, redirect to login page
      console.log("🚫 Access denied - User not logged in")
      window.location.href = "index.html"
      return
    }
  
    // Display user email in the dashboard
    const userNameElement = document.querySelector(".user-name")
    if (userEmail && userNameElement) {
      userNameElement.textContent = `Welcome, ${userEmail}!`
    }
  
    // Show login type in console
    if (localStorage.getItem("moberLoggedIn")) {
      console.log("🔒 User has persistent login (Keep me logged in was checked)")
    } else {
      console.log("🔒 User has session login only")
    }
  
    // Get logout button
    const logoutBtn = document.getElementById("logoutBtn")
  
    // Handle logout
    logoutBtn.addEventListener("click", () => {
      // Add loading state
      logoutBtn.innerHTML = `
        <div class="logout-loading"></div>
        Logging out...
      `
      logoutBtn.disabled = true
  
      // Clear all login data
      localStorage.removeItem("moberLoggedIn")
      localStorage.removeItem("moberUserEmail")
      localStorage.removeItem("moberLoginTime")
      sessionStorage.removeItem("moberLoggedIn")
      sessionStorage.removeItem("moberUserEmail")
  
      console.log("👋 User logged out - All login data cleared")
  
      // Simulate logout process
      setTimeout(() => {
        // Redirect to login page
        window.location.href = "index.html"
      }, 1500)
    })
  
    // Add some interactivity to action buttons
    const actionBtns = document.querySelectorAll(".action-btn")
    actionBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        // Add click animation
        btn.style.transform = "scale(0.95)"
        setTimeout(() => {
          btn.style.transform = ""
        }, 150)
  
        // Show placeholder message
        alert("This feature will be implemented in your real dashboard!")
      })
    })
  
    // Add CSS for logout loading animation
    const style = document.createElement("style")
    style.textContent = `
      .logout-loading {
        width: 16px;
        height: 16px;
        border: 2px solid transparent;
        border-top: 2px solid #000;
        border-radius: 50%;
        animation: spin 1s linear infinite;
        display: inline-block;
      }
      
      @keyframes spin {
        to {
          transform: rotate(360deg);
        }
      }
    `
    document.head.appendChild(style)
  })
  