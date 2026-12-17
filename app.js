document.addEventListener("DOMContentLoaded", () => {
  // Menú de navegación
  const menuButton = document.querySelector("#menuBtn");
  const nav = document.querySelector("nav");

  if (menuButton && nav) {
    menuButton.addEventListener("click", () => {
      nav.classList.toggle("open");
    });
  }

  // Formulario de inscripción
  const form = document.getElementById("signupForm");
  if (form) {
    form.addEventListener("submit", async (event) => {
      event.preventDefault();

      const datos = new FormData(form);
      const nombre = String(datos.get("nombre") || "").trim();
      const telefono = String(datos.get("telefono") || "").trim();
      const email = String(datos.get("email") || "").trim();
      const actividades = datos.getAll("actividad").map(String);
      const comentarios = String(datos.get("comentarios") || "").trim();
      const mensaje = document.getElementById("formMsg");
      const boton = form.querySelector('button[type="submit"]');

      if (!form.querySelector('[name="privacidad"]').checked) {
        if (mensaje) mensaje.textContent = "Debes aceptar la información de privacidad para enviar la solicitud.";
        return;
      }

      // Si Supabase está conectado, guardamos la solicitud para que la asociación
      // pueda verla en la zona privada. La tabla solo permite lectura a administradores.
      const supabaseDisponible =
        window.supabase &&
        window.SUPABASE_URL &&
        window.SUPABASE_ANON_KEY &&
        !window.SUPABASE_ANON_KEY.includes("PENDIENTE");

      if (supabaseDisponible) {
        if (boton) boton.disabled = true;
        if (mensaje) mensaje.textContent = "Enviando tu inscripción…";

        try {
          const db = window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY);
          const { error } = await db.from("signups").insert({
            full_name: nombre,
            phone: telefono,
            email: email || null,
            activities: actividades,
            comments: comentarios
          });

          if (error) throw error;

          form.reset();
          if (mensaje) mensaje.textContent = "¡Gracias! Tu solicitud se ha enviado correctamente a la asociación.";
        } catch (error) {
          if (mensaje) mensaje.textContent = "No se pudo enviar la solicitud. Comprueba tu conexión e inténtalo de nuevo. Si el problema continúa, contacta con la asociación por teléfono o correo.";
        } finally {
          if (boton) boton.disabled = false;
        }
        return;
      }

      // Respaldo mientras la conexión esté pendiente: abre el correo del visitante.
      const asunto = "Nueva solicitud de inscripción - La Unión Las Huesas";
      const cuerpo = [
        "Nueva solicitud de inscripción:",
        "",
        "Nombre: " + nombre,
        "Teléfono: " + telefono,
        "Correo: " + email,
        "Actividad: " + actividades.join(", "),
        "Comentarios: " + comentarios
      ].join("\n");

      const correo = "launionlashuesas@gmail.com";
      const enlace = "mailto:" + correo +
        "?subject=" + encodeURIComponent(asunto) +
        "&body=" + encodeURIComponent(cuerpo);

      alert("Se va a abrir tu correo para enviar la solicitud. Recuerda pulsar Enviar.");
      window.location.href = enlace;
    });
  }

  // Registro del servicio de la web
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }
});
