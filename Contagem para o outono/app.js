(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const numberFormat = new Intl.NumberFormat("pt-BR", { minimumIntegerDigits: 2, useGrouping: false });
  const percentFormat = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const dateFormat = new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo", day: "numeric", month: "long", year: "numeric"
  });
  const hourFormat = new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit", hourCycle: "h23"
  });
  const nextFormat = new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo", day: "numeric", month: "long", year: "numeric",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23"
  });
  let lastKey = "";
  let timeoutId;
  function render() {
    clearTimeout(timeoutId);
    try {
      const state = Outono.stateAt();
      const {target, celebrating} = state;
      const key = target.year + "-" + celebrating;
      $("error").hidden = true;
      $("countdown").hidden = celebrating;
      $("celebration").hidden = !celebrating;
      if (key !== lastKey) {
        $("year").textContent = target.year;
        $("countdown-heading").textContent = celebrating ? "Bem-vindo à nova estação" : "Tempo restante";
        $("state-label").textContent = celebrating ? "Chegou!" : "Em contagem";
        $("target-date").textContent = dateFormat.format(target.timestamp);
        $("target-date").dateTime = new Date(target.timestamp).toISOString();
        $("target-hour").textContent = (target.estimated ? "≈ " : "") + hourFormat.format(target.timestamp);
        $("target-hour").title = target.estimated ? "Horário astronômico estimado" : "Horário astronômico publicado, arredondado ao minuto";
        if (celebrating && target.year < Outono.LAST_YEAR) {
          const next = Outono.event(target.year + 1);
          $("next").textContent = "Próximo outono: " + nextFormat.format(next.timestamp) + (next.estimated ? " (estimativa)." : ".");
        } else {
          $("next").textContent = "";
        }
        lastKey = key;
      }
      for (const name of ["days", "hours", "minutes", "seconds"]) {
        const value = name === "days" ? String(state[name]) : numberFormat.format(state[name]);
        if ($(name).textContent !== value) $(name).textContent = value;
      }
      // Nunca arredonde 99,96% para 100% antes do equinócio.
      const displayedProgress = celebrating ? 100 : Math.min(99.9, Math.floor(state.progress * 10) / 10);
      const label = percentFormat.format(displayedProgress) + "%";
      $("percent").textContent = label;
      $("progress").setAttribute("aria-valuenow", String(displayedProgress));
      $("progress").setAttribute("aria-valuetext", label);
      $("progress-fill").style.width = state.progress + "%";
    } catch (error) {
      $("error").hidden = false;
      $("countdown").hidden = true;
      $("celebration").hidden = true;
      $("year").textContent = "—";
      $("target-date").textContent = "—";
      $("target-date").removeAttribute("datetime");
      $("target-hour").textContent = "—";
      $("percent").textContent = "—";
      $("state-label").textContent = "Indisponível";
      $("progress").setAttribute("aria-valuenow", "0");
      $("progress").removeAttribute("aria-valuetext");
      $("progress-fill").style.width = "0%";
      lastKey = "";
      console.warn("Contagem indisponível:", error.message);
    }
    // Não acumula segundos: sempre recalcula a partir do relógio do aparelho.
    timeoutId = setTimeout(render, 1000 - (Date.now() % 1000) + 20);
  }
  render();
  document.addEventListener("visibilitychange", () => { if (!document.hidden) render(); });
  window.addEventListener("pageshow", render);

  let installPrompt = null;
  const installButton = $("install");
  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    installPrompt = event;
    installButton.hidden = false;
  });
  installButton.addEventListener("click", async () => {
    if (!installPrompt) return;
    const prompt = installPrompt;
    installPrompt = null;
    installButton.hidden = true;
    try { await prompt.prompt(); } catch (error) { console.warn("Instalação indisponível:", error.message); }
  });
  window.addEventListener("appinstalled", () => {
    installButton.hidden = true;
    installPrompt = null;
  });
  if (window.matchMedia("(display-mode: standalone)").matches) {
    $("install-help").textContent = "O aplicativo está instalado. Depois da primeira visita completa, a contagem funciona também sem internet.";
  }

  if ("serviceWorker" in navigator && window.isSecureContext) {
    let controlled = Boolean(navigator.serviceWorker.controller);
    let reloading = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (controlled && !reloading) {
        reloading = true;
        window.location.reload();
      }
      controlled = true;
    });
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("service-worker.js")
        .then(registration => registration.update().catch(() => {}))
        .catch(error => console.warn("Modo offline indisponível:", error.message));
    });
  }
})();
