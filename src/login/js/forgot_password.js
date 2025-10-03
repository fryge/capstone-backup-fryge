document.addEventListener("DOMContentLoaded", () => {
    // Initialize Lucide icons
    if (window.lucide) {
      window.lucide.createIcons()
    }
  
    const resetForm = document.getElementById("resetForm")
    const forgotPasswordForm = document.getElementById("forgotPasswordForm")
    const successScreen = document.getElementById("successScreen")
    const resetBtn = document.querySelector(".reset-btn")
    const resendLink = document.getElementById("resendLink")
  
    // Handle form submission
    resetForm.addEventListener("submit", async (e) => {
      e.preventDefault()
  
      const email = document.getElementById("resetEmail").value
  
      // Add loading state
      resetBtn.classList.add("loading")
      resetBtn.disabled = true
  
      // Simulate API call
      await new Promise((resolve) => setTimeout(resolve, 2000))
  
      // Remove loading state
      resetBtn.classList.remove("loading")
      resetBtn.disabled = false
  
      // Animate transition to success screen
      showSuccessScreen()
  
      console.log("Password reset requested for:", email)
    })
  
    // Show success screen with animation
    function showSuccessScreen() {
      // Slide out the form
      forgotPasswordForm.classList.add("slide-out-up")
  
      setTimeout(() => {
        // Hide form and show success screen
        forgotPasswordForm.style.display = "none"
        successScreen.style.display = "block"
        successScreen.classList.add("slide-in-right")
  
        // Re-initialize icons for success screen
        if (window.lucide) {
          window.lucide.createIcons()
        }
  
        setTimeout(() => {
          // Slide success screen to center
          successScreen.classList.remove("slide-in-right")
          successScreen.classList.add("slide-in-center")
  
          // Add success animation to icon
          const iconCircle = successScreen.querySelector(".icon-circle")
          iconCircle.classList.add("success-animation")
        }, 50)
      }, 500)
    }
  
    // Handle resend link
    if (resendLink) {
      resendLink.addEventListener("click", (e) => {
        e.preventDefault()
  
        // Add loading state to resend link
        resendLink.style.opacity = "0.5"
        resendLink.style.pointerEvents = "none"
  
        setTimeout(() => {
          resendLink.style.opacity = "1"
          resendLink.style.pointerEvents = "auto"
          resendLink.textContent = "Link Sent!"
  
          setTimeout(() => {
            resendLink.textContent = "Resend Link"
          }, 2000)
        }, 1000)
      })
    }
  })
  