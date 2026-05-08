document.addEventListener("DOMContentLoaded", () => {

    // Navbar burger & mobile menu
    const burger = document.getElementById("burger")
    const mobileMenu = document.getElementById("mobileMenu")
    const mobileClose = document.getElementById("mobileClose")

    burger.addEventListener("click", () => {
        burger.classList.toggle("active")
        mobileMenu.classList.toggle("active")
    })

    if(mobileClose){
        mobileClose.addEventListener("click", () => {
            burger.classList.remove("active")
            mobileMenu.classList.remove("active")
        })
    }

    // Panels click (mobile overlay)
    const panels = document.querySelectorAll(".panel")

    panels.forEach(panel => {
        panel.addEventListener("click", () => {
            if(window.innerWidth < 970){
                panel.classList.toggle("active")
            }
        })
    })

    // Close button inside overlay
    const closes = document.querySelectorAll(".panel-overlay .close")
    closes.forEach(close => {
        close.addEventListener("click", e => {
            e.stopPropagation()
            close.closest(".panel").classList.remove("active")
        })
    })

})

//Car.html description slider
// Close if user clicks the X or the dark background
window.onclick = function(event) {
    if (event.target.classList.contains('drawer-overlay') || event.target.classList.contains('close-drawer')) {
        // Find the active tab and close it
        const activeTab = document.querySelector('.tab-slider.active');
        if (activeTab) activeTab.classList.remove('active');
        
        // Stop the click from re-opening the tab immediately
        event.stopPropagation();
    }
};





