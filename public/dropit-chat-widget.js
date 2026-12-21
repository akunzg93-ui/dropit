(() => {
  if (window.__dropitGuidedChatLoaded) return;
  window.__dropitGuidedChatLoaded = true;

  const script = document.currentScript;
  const apiBase = (script?.dataset.apiBase || new URL(script?.src || window.location.href).origin).replace(/\/$/, "");
  const source = script?.dataset.source === "app" ? "app" : "landing";
  const bookingUrl = script?.dataset.bookingUrl || "";

  const host = document.createElement("div");
  host.id = "dropit-guided-chat";
  host.style.position = "fixed";
  host.style.zIndex = "2147483000";
  host.style.right = "16px";
  host.style.bottom = "16px";
  host.style.fontFamily = "Arial, Helvetica, sans-serif";
  document.body.appendChild(host);

  const root = host.attachShadow({ mode: "open" });
  root.innerHTML = `
    <style>
      * { box-sizing: border-box; }
      .launcher { border: 0; border-radius: 999px; padding: 14px 18px; color: white; background: #155eef; box-shadow: 0 8px 24px #102a5633; font-size: 15px; font-weight: 700; cursor: pointer; }
      .panel { display: none; position: fixed; right: 16px; bottom: 76px; width: min(370px, calc(100vw - 24px)); max-height: min(650px, calc(100dvh - 100px)); overflow: hidden; border: 1px solid #dbe3ef; border-radius: 18px; background: #fff; box-shadow: 0 18px 50px #0f172a2b; color: #0f172a; }
      .panel.open { display: flex; flex-direction: column; }
      .head { display: flex; align-items: center; justify-content: space-between; padding: 15px 16px; color: #fff; background: #174ea6; }
      .brand { font-size: 16px; font-weight: 700; }
      .close { width: 34px; height: 34px; border: 0; border-radius: 50%; color: #fff; background: #ffffff22; font-size: 22px; cursor: pointer; }
      .body { overflow-y: auto; padding: 15px; }
      .bubble { margin: 0 0 10px; padding: 11px 13px; border-radius: 13px; background: #f1f5f9; font-size: 14px; line-height: 1.45; white-space: pre-wrap; }
      .options { display: grid; gap: 8px; margin: 10px 0 4px; }
      .option, .link { display: block; width: 100%; border: 1px solid #cbd5e1; border-radius: 10px; padding: 10px 12px; color: #174ea6; background: #fff; font-size: 14px; font-weight: 600; text-align: left; text-decoration: none; cursor: pointer; }
      .option:hover, .link:hover { background: #eff6ff; }
      .form { display: grid; gap: 9px; margin-top: 10px; }
      .form label { display: grid; gap: 4px; color: #334155; font-size: 12px; font-weight: 600; }
      .form input { width: 100%; border: 1px solid #cbd5e1; border-radius: 9px; padding: 10px; color: #0f172a; background: #fff; font: inherit; font-size: 14px; }
      .consent { display: flex !important; grid-template-columns: auto 1fr; align-items: start; gap: 8px !important; font-size: 12px !important; font-weight: 400 !important; line-height: 1.4; }
      .consent input { width: auto; margin: 2px 0 0; }
      .submit { border: 0; border-radius: 10px; padding: 11px; color: white; background: #155eef; font-size: 14px; font-weight: 700; cursor: pointer; }
      .submit:disabled { opacity: .6; cursor: wait; }
      .small { margin: 4px 0 0; color: #64748b; font-size: 11px; line-height: 1.4; }
      @media (max-width: 480px) {
        .panel { right: 8px; bottom: 72px; width: calc(100vw - 16px); max-height: calc(100dvh - 90px); }
        .launcher { padding: 13px 16px; }
      }
    </style>
    <button class="launcher" type="button" aria-expanded="false" aria-controls="dropit-chat-panel">Más información</button>
    <section id="dropit-chat-panel" class="panel" role="dialog" aria-label="Asistente Dropit" aria-modal="false">
      <header class="head"><span class="brand">Dropit te ayuda</span><button class="close" type="button" aria-label="Cerrar">×</button></header>
      <div class="body" aria-live="polite"></div>
    </section>
  `;

  const launcher = root.querySelector(".launcher");
  const panel = root.querySelector(".panel");
  const body = root.querySelector(".body");

  const answers = {
    about: "Dropit conecta a emprendedores con establecimientos de su zona para que sus clientes recojan pedidos cerca de casa.",
    how: "Así funciona: 1) Creas tu cuenta y eliges un punto disponible. 2) Dejas el paquete en ese establecimiento. 3) Tu cliente lo recoge ahí.",
    pricing: "El paquete pequeño cuesta $60 MXN y el mediano $90 MXN. Pequeño: hasta 3 kg y 40 cm por lado. Mediano: hasta 10 kg y 70 cm por lado. Consulta los términos antes de enviar.",
    zones: "Por ahora operamos en CDMX y el área metropolitana. Si todavía no hay un punto cerca de ti, déjanos tus datos y te contactamos cuando tengamos cobertura.",
    pickup: "Cuando el paquete está listo, avisamos al cliente con la dirección del punto y su código de recolección. El plazo vigente y las condiciones se consultan en los términos de Dropit.",
    safety: "Hay artículos que no se pueden enviar y el establecimiento puede rechazar un paquete según su contenido. Revisa la lista vigente en los términos antes de crear el pedido.",
    vendor: "Para enviar paquetes, crea tu cuenta de emprendedor en la app Dropit. Si te atoras en el registro, puedes pedir ayuda desde aquí.",
    establishment: "Si tienes un negocio, podemos orientarte para convertirlo en punto de entrega. Primero déjanos tus datos y después eliges horario para una llamada de onboarding de 30 minutos."
  };

  function addMessage(text) {
    const item = document.createElement("p");
    item.className = "bubble";
    item.textContent = text;
    body.appendChild(item);
    body.scrollTop = body.scrollHeight;
  }

  function addOptions(options) {
    const group = document.createElement("div");
    group.className = "options";
    for (const option of options) {
      const button = document.createElement("button");
      button.className = "option";
      button.type = "button";
      button.textContent = option.label;
      button.addEventListener("click", option.onClick);
      group.appendChild(button);
    }
    body.appendChild(group);
    body.scrollTop = body.scrollHeight;
  }

  function showMenu() {
    addMessage("¡Hola! 👋 Soy el asistente de Dropit. ¿Qué te gustaría saber?");
    addOptions([
      { label: "¿Qué es Dropit?", onClick: () => showAnswer(answers.about) },
      { label: "¿Cómo funciona?", onClick: () => showAnswer(answers.how) },
      { label: "Precios y tamaños", onClick: () => showAnswer(answers.pricing) },
      { label: "Zonas y puntos", onClick: () => showAnswer(answers.zones) },
      { label: "¿Cómo recoge mi cliente?", onClick: () => showAnswer(answers.pickup) },
      { label: "¿Qué no puedo enviar?", onClick: () => showAnswer(answers.safety) },
      { label: "Quiero enviar como emprendedor", onClick: showVendor },
      { label: "Tengo un negocio", onClick: showEstablishment },
      { label: "Hablar con el equipo", onClick: () => showLeadForm("general") }
    ]);
  }

  function showAnswer(text) {
    addMessage(text);
    addOptions([
      { label: "Volver al menú", onClick: showMenu },
      { label: "Hablar con el equipo", onClick: () => showLeadForm("general") }
    ]);
  }

  function showVendor() {
    addMessage(answers.vendor);
    addOptions([
      { label: "Crear cuenta en la app", onClick: () => window.open("https://app.dropitt.net/vendedor/register", "_blank", "noopener,noreferrer") },
      { label: "Necesito ayuda", onClick: () => showLeadForm("vendor") },
      { label: "Volver al menú", onClick: showMenu }
    ]);
  }

  function showEstablishment() {
    addMessage(answers.establishment);
    addOptions([
      { label: "Dejar mis datos y agendar", onClick: () => showLeadForm("establishment") },
      { label: "Volver al menú", onClick: showMenu }
    ]);
  }

  function showLeadForm(profile) {
    addMessage(profile === "establishment"
      ? "Déjanos estos datos. Los guardaremos en el CRM y enseguida podrás elegir horario."
      : "Déjanos tus datos para que el equipo pueda responderte.");
    const form = document.createElement("form");
    form.className = "form";
    form.innerHTML = `
      <label>Nombre completo<input name="name" autocomplete="name" required maxlength="120"></label>
      <label>Correo<input name="email" type="email" autocomplete="email" required maxlength="254"></label>
      <label>WhatsApp<input name="phone" type="tel" autocomplete="tel" required maxlength="30"></label>
      ${profile === "establishment" ? '<label>Nombre del negocio<input name="businessName" autocomplete="organization" required maxlength="120"></label>' : ""}
      <label class="consent"><input name="consent" type="checkbox" required><span>Acepto el <a href="https://app.dropitt.net/privacidad" target="_blank" rel="noopener noreferrer">Aviso de Privacidad</a> y autorizo a Dropit a contactarme sobre esta solicitud.</span></label>
      <input name="website" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px">
      <button class="submit" type="submit">Enviar mis datos</button>
      <p class="small">Usaremos estos datos para atender tu solicitud y, si eres establecimiento, coordinar tu llamada de onboarding.</p>
    `;
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const submit = form.querySelector(".submit");
      const data = new FormData(form);
      submit.disabled = true;
      submit.textContent = "Enviando…";
      try {
        const response = await fetch(apiBase + "/api/public/chat-lead", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: String(data.get("name") || "").trim(),
            email: String(data.get("email") || "").trim(),
            phone: String(data.get("phone") || "").trim(),
            businessName: String(data.get("businessName") || "").trim(),
            profile,
            source,
            consent: data.get("consent") === "on",
            website: String(data.get("website") || "")
          })
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok || !result.ok) throw new Error(result.error || "No pudimos guardar tus datos.");
        form.remove();
        addMessage(result.alreadyExists
          ? "Ya teníamos tus datos. Puedes continuar a la agenda."
          : "Listo, guardamos tus datos.");
        const nextBookingUrl = result.bookingUrl || bookingUrl;
        if (profile === "establishment" && nextBookingUrl) {
          const link = document.createElement("a");
          link.className = "link";
          link.href = nextBookingUrl;
          link.target = "_blank";
          link.rel = "noopener noreferrer";
          link.textContent = "Elegir horario para mi onboarding";
          body.appendChild(link);
        } else if (profile === "establishment") {
          addMessage("La agenda todavía no está conectada. El equipo te contactará para coordinar el horario.");
        } else {
          addMessage("Gracias. El equipo de Dropit recibió tu solicitud y te contactará.");
        }
        addOptions([{ label: "Volver al menú", onClick: showMenu }]);
      } catch (error) {
        submit.disabled = false;
        submit.textContent = "Reintentar envío";
        addMessage(error.message || "No pudimos enviar tus datos. Intenta de nuevo o escribe al equipo de Dropit.");
      }
    });
    body.appendChild(form);
    body.scrollTop = body.scrollHeight;
  }

  launcher.addEventListener("click", () => {
    const open = !panel.classList.contains("open");
    panel.classList.toggle("open", open);
    launcher.setAttribute("aria-expanded", String(open));
    if (open && body.childElementCount === 0) showMenu();
  });
  root.querySelector(".close").addEventListener("click", () => {
    panel.classList.remove("open");
    launcher.setAttribute("aria-expanded", "false");
  });
})();