/* Vericover Shared Frontend Utilities */

window.Vericover = {
  formatINR(value) {
    const num = Number(value) || 0;
    return "₹ " + num.toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  },

  escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str == null ? "" : String(str);
    return div.innerHTML;
  },

  async downloadLiveReport(payload) {
    const res = await fetch("/api/report", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      throw new Error("Could not generate PDF report.");
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "vericover-estimate-report.pdf";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },
};

document.addEventListener("DOMContentLoaded", () => {
  const toggleBtn = document.getElementById("vcMobileToggle");
  const header = document.getElementById("vcHeader");
  if (toggleBtn && header) {
    toggleBtn.addEventListener("click", () => {
      const isOpen = header.classList.toggle("is-open");
      toggleBtn.setAttribute("aria-expanded", String(isOpen));
    });
  }
});
