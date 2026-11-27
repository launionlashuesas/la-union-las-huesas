
document.addEventListener("DOMContentLoaded", () => {
  // Menú de navegación
  const menuButton = document.querySelector(".menu-toggle");
  const nav = document.querySelector("nav");

  if (menuButton && nav) {
    menuButton.addEventListener("click", () => {
      nav.classList.toggle("open");
    });
  }

  // Formulario de inscripción
  const forms = document.querySelectorAll("form");

  forms.forEach((form) => {
    const nombre = form.querySelector('[name="nombre"]');

    if (!nombre) return;

    form.addEventListener("submit", (event) => {
      event.preventDefault();

      const datos = new FormData(form);
      const asunto = "Nueva solicitud de inscripción - La Unión Las Huesas";

      const mensaje = [
        "Nueva solicitud de inscripción:",
        "",
        "Nombre: " + (datos.get("nombre") || ""),
        "Teléfono: " + (datos.get("telefono") || ""),
        "Correo: " + (datos.get("email") || ""),
        "Actividad: " + (datos.get("actividad") || ""),
        "Comentarios: " + (datos.get("comentarios") || "")
      ].join("\n");

      const correo = "launionlashuesas@gmail.com";
      const enlace = "mailto:" + correo +
        "?subject=" + encodeURIComponent(asunto) +
        "&body=" + encodeURIComponent(mensaje);

      alert("Se va a abrir tu correo para enviar la solicitud. Recuerda pulsar Enviar.");
      window.location.href = enlace;
    });
  });

  // Acceso de socios: todavía pendiente de configurar
  const loginForms = document.querySelectorAll("form");

  loginForms.forEach((form) => {
    if (form.querySelector('[name="nombre"]')) return;

    if (form.querySelector('[type="password"]')) {
      form.addEventListener("submit", (event) => {
        event.preventDefault();
        alert("El acceso privado de socios todavía está pendiente de configurar.");
      });
    }
  });

  // Registro del servicio de la web
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }
});
