/* Runs before the page is drawn, so that it never flashes in the wrong colours. The choice stays in this browser. */
document.documentElement.classList.add("js");
try { const look = localStorage.getItem("look"); if (look === "light" || look === "dark") document.documentElement.dataset.theme = look; } catch { /* without storage the device decides */ }
