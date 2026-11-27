
const nav = document.getElementById('nav');

document.getElementById('menuBtn').addEventListener('click', () => {
  nav.classList.toggle('open');
});

nav.querySelectorAll('a').forEach(a => {
  a.addEventListener('click', () => nav.classList.remove('open'));
});

const signupForm = document.getElementById('signupForm');

signupForm.addEventListener('submit', e => {
  e.preventDefault();

  const datos = new FormData(signupForm);

  const asunto = encodeURIComponent('Nueva solicitud de inscripción');
  const cuerpo = encodeURIComponent(
    `Nombre: ${datos.get('nombre')}\n` +
    `Teléfono: ${datos.get('telefono')}\n` +
    `Correo: ${datos.get('email') || 'No indicado'}\n` +
    `Actividad: ${datos.get('actividad')}\n` +
    `Comentarios: ${datos.get('comentarios') || 'Sin comentarios'}`
  );

  document.getElementById('formMsg').textContent =
    'Se va a abrir tu correo para enviar la solicitud. Recuerda pulsar Enviar.';

  window.location.href =
    `mailto:launionlashuesas@gmail.com?subject=${asunto}&body=${cuerpo}`;
});

document.getElementById('loginBtn').addEventListener('click', () => {
  document.getElementById('loginMsg').textContent =
    'El acceso privado está pendiente de configurar.';
});

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}s


