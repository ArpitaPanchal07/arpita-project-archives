/* Insurix Shared Frontend Utilities, Chart Palette & Lightweight Motion */

window.Insurix = {
  chartPalette: {
    burntOrange: "#D96B35",
    terracotta: "#C98266",
    warmChampagne: "#D8B98C",
    mutedPlum: "#8E7185",
    softLavender: "#B7A7C9",
    warmNeutral: "#E9DFD1",
    charcoal: "#1C1E1D",
    mutedText: "#656760",
    gridLine: "rgba(22, 23, 22, 0.07)",
    tooltipBg: "#141514",
    tooltipFg: "#FAF8F3",
  },

  chartDefaults() {
    const p = this.chartPalette;
    return {
      fontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
      tooltip: {
        backgroundColor: p.tooltipBg,
        titleColor: p.warmChampagne,
        bodyColor: p.tooltipFg,
        borderColor: "rgba(232, 223, 206, 0.18)",
        borderWidth: 1,
        padding: 11,
        cornerRadius: 6,
      },
    };
  },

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

  animateNumber(el, targetValue, formatter, duration = 480) {
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      el.textContent = formatter(targetValue);
      return;
    }
    const startVal = 0;
    const startTime = performance.now();
    function tick(now) {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = formatter(startVal + (targetValue - startVal) * eased);
      if (progress < 1) requestAnimationFrame(tick);
      else el.textContent = formatter(targetValue);
    }
    requestAnimationFrame(tick);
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
    a.download = "insurix-estimate-report.pdf";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },
};

document.addEventListener("DOMContentLoaded", () => {
  if (window.lucide && typeof window.lucide.createIcons === "function") {
    window.lucide.createIcons();
  }

  if (window.Chart) {
    Chart.defaults.font.family = "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif";
    Chart.defaults.color = "#656760";
  }

  const toggleBtn = document.getElementById("ixMobileToggle");
  const header = document.getElementById("ixHeader");
  if (toggleBtn && header) {
    toggleBtn.addEventListener("click", () => {
      const isOpen = header.classList.toggle("is-open");
      toggleBtn.setAttribute("aria-expanded", String(isOpen));
    });
  }

  const revealEls = document.querySelectorAll("[data-reveal]");
  if (revealEls.length > 0 && "IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-revealed");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.06, rootMargin: "0px 0px -20px 0px" }
    );
    revealEls.forEach((el) => observer.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("is-revealed"));
  }
});
