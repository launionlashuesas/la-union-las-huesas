(() => {
  const status = document.getElementById('status');
  const loginBox = document.getElementById('loginBox');
  const panel = document.getElementById('panel');
  const key = window.SUPABASE_ANON_KEY;
  if (!window.supabase || !window.SUPABASE_URL || !key || key.includes('PENDIENTE')) {
    status.textContent = 'Falta terminar la conexión segura con Supabase. La página principal sigue funcionando; esta zona privada todavía no está activada.';
    return;
  }
  const db = window.supabase.createClient(window.SUPABASE_URL, key);
  const el = id => document.getElementById(id);
  const say = msg => { status.textContent = msg; };
  const safe = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  async function checkAdmin() {
    const { data: { user } } = await db.auth.getUser();
    if (!user) { loginBox.classList.remove('hidden'); panel.classList.add('hidden'); return; }
    const { data, error } = await db.from('admin_users').select('user_id').eq('user_id', user.id).maybeSingle();
    if (error || !data) { await db.auth.signOut(); loginBox.classList.remove('hidden'); panel.classList.add('hidden'); say('Este correo todavía no tiene permiso de administración.'); return; }
    loginBox.classList.add('hidden'); panel.classList.remove('hidden'); say('Sesión iniciada correctamente.'); await refreshAll();
  }
  el('loginForm').addEventListener('submit', async e => {
    e.preventDefault(); say('Comprobando acceso…');
    const { error } = await db.auth.signInWithPassword({email:el('email').value.trim(),password:el('password').value});
    if (error) { say('No se pudo iniciar sesión. Comprueba el correo y la contraseña.'); return; }
    await checkAdmin();
  });
  el('logout').addEventListener('click', async () => { await db.auth.signOut(); await checkAdmin(); say('Has cerrado la sesión.'); });
  document.querySelectorAll('[data-tab]').forEach(btn => btn.addEventListener('click', () => {
    document.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('active',b===btn));
    ['news','activities','photos','signups'].forEach(t=>el('tab-'+t).classList.toggle('hidden',t!==btn.dataset.tab));
  }));
  async function refreshAll(){ await Promise.all([loadNews(),loadActivities(),loadPhotos(),loadSignups()]); }
  async function loadNews(){
    const {data,error}=await db.from('news').select('*').order('sort_order').order('created_at',{ascending:false});
    if(error){el('newsList').textContent='No se pudieron cargar las noticias.';return;}
    el('newsList').innerHTML=(data||[]).map(x=>'<div class="admin-item"><div><b>'+safe(x.title)+'</b><p>'+safe(x.category)+' · '+(x.published?'Publicado':'Oculto')+'</p></div><div class="admin-actions"><button type="button" data-edit-news="'+x.id+'">Editar</button><button type="button" class="danger" data-delete-news="'+x.id+'">Borrar</button></div></div>').join('')||'<p class="muted">Todavía no hay noticias guardadas.</p>';
    el('newsList').querySelectorAll('[data-edit-news]').forEach(b=>b.onclick=()=>{const x=data.find(a=>a.id===b.dataset.editNews);el('newsId').value=x.id;el('newsTitle').value=x.title;el('newsCategory').value=x.category;el('newsBody').value=x.body;el('newsPublished').checked=x.published;window.scrollTo({top:0,behavior:'smooth'});});
    el('newsList').querySelectorAll('[data-delete-news]').forEach(b=>b.onclick=async()=>{if(confirm('¿Borrar esta noticia?')){await db.from('news').delete().eq('id',b.dataset.deleteNews);loadNews();}});
  }
  el('newsForm').addEventListener('submit',async e=>{e.preventDefault();const row={title:el('newsTitle').value.trim(),category:el('newsCategory').value,body:el('newsBody').value.trim(),published:el('newsPublished').checked,updated_at:new Date().toISOString()};const id=el('newsId').value;const q=id?db.from('news').update(row).eq('id',id):db.from('news').insert(row);const {error}=await q;if(error){say('No se pudo guardar la noticia.');return;}el('newsForm').reset();el('newsId').value='';el('newsPublished').checked=true;say('Noticia guardada.');loadNews();});
  el('newsClear').onclick=()=>{el('newsForm').reset();el('newsId').value='';};
  async function loadActivities(){
    const {data,error}=await db.from('activities').select('*').order('activity_date').order('sort_order');
    if(error){el('activityList').textContent='No se pudieron cargar las actividades.';return;}
    el('activityList').innerHTML=(data||[]).map(x=>'<div class="admin-item"><div><b>'+safe(x.title)+'</b><p>'+safe(x.activity_date||'Sin fecha')+' · '+(x.published?'Publicado':'Oculto')+'</p></div><div class="admin-actions"><button type="button" data-edit-act="'+x.id+'">Editar</button><button type="button" class="danger" data-delete-act="'+x.id+'">Borrar</button></div></div>').join('')||'<p class="muted">Todavía no hay actividades guardadas.</p>';
    el('activityList').querySelectorAll('[data-edit-act]').forEach(b=>b.onclick=()=>{const x=data.find(a=>a.id===b.dataset.editAct);el('activityId').value=x.id;el('activityTitle').value=x.title;el('activityDetails').value=x.details;el('activityDate').value=x.activity_date||'';el('activityStart').value=x.start_time||'';el('activityEnd').value=x.end_time||'';el('activityPublished').checked=x.published;});
    el('activityList').querySelectorAll('[data-delete-act]').forEach(b=>b.onclick=async()=>{if(confirm('¿Borrar esta actividad?')){await db.from('activities').delete().eq('id',b.dataset.deleteAct);loadActivities();}});
  }
  el('activityForm').addEventListener('submit',async e=>{e.preventDefault();const row={title:el('activityTitle').value.trim(),details:el('activityDetails').value.trim(),activity_date:el('activityDate').value||null,start_time:el('activityStart').value||null,end_time:el('activityEnd').value||null,published:el('activityPublished').checked,updated_at:new Date().toISOString()};const id=el('activityId').value;const q=id?db.from('activities').update(row).eq('id',id).select('id,title'):db.from('activities').insert(row).select('id,title');const {data,error}=await q;if(error){say('No se pudo guardar la actividad. Comprueba la conexión e inténtalo de nuevo.');return;}if(!data||data.length===0){say('No se ha encontrado la actividad que intentas modificar. Vuelve a pulsar Editar y prueba otra vez.');return;}el('activityForm').reset();el('activityId').value='';el('activityPublished').checked=true;say('Actividad guardada.');await loadActivities();});
  el('activityClear').onclick=()=>{el('activityForm').reset();el('activityId').value='';};
  async function loadPhotos(){
    const {data,error}=await db.from('gallery_photos').select('*').order('sort_order').order('created_at',{ascending:false});
    if(error){el('photoList').textContent='No se pudieron cargar las fotografías.';return;}
    el('photoList').innerHTML=(data||[]).map(x=>'<div class="admin-item"><div><b>'+safe(x.title||'Fotografía')+'</b><p>'+(x.published?'Visible':'Oculta')+'</p></div><button type="button" class="danger" data-delete-photo="'+x.id+'" data-path="'+safe(x.image_path)+'">Borrar</button></div>').join('')||'<p class="muted">Todavía no hay fotografías.</p>';
    el('photoList').querySelectorAll('[data-delete-photo]').forEach(b=>b.onclick=async()=>{if(!confirm('¿Borrar esta fotografía?'))return;await db.storage.from('gallery').remove([b.dataset.path]);await db.from('gallery_photos').delete().eq('id',b.dataset.deletePhoto);loadPhotos();});
  }
  el('photoForm').addEventListener('submit',async e=>{e.preventDefault();const file=el('photoFile').files[0];if(!file)return;if(file.size>8*1024*1024){say('La fotografía supera 8 MB. Elige una más pequeña.');return;}const ext=(file.name.split('.').pop()||'jpg').toLowerCase().replace(/[^a-z0-9]/g,'');const path=Date.now()+'-'+Math.random().toString(36).slice(2)+'.'+ext;say('Subiendo fotografía…');const up=await db.storage.from('gallery').upload(path,file,{upsert:false,contentType:file.type});if(up.error){say('No se pudo subir la fotografía.');return;}const {error}=await db.from('gallery_photos').insert({title:el('photoTitle').value.trim(),image_path:path,published:el('photoPublished').checked});if(error){await db.storage.from('gallery').remove([path]);say('Se subió el archivo, pero no se pudo guardar en la galería.');return;}el('photoForm').reset();say('Fotografía subida correctamente.');loadPhotos();});
  async function loadSignups(){
    const {data,error}=await db.from('signups').select('*').order('created_at',{ascending:false});
    if(error){el('signupList').textContent='No se pudieron cargar las solicitudes.';return;}
    el('signupList').innerHTML=(data||[]).map(x=>'<div class="admin-item"><div><b>'+safe(x.full_name)+'</b><p>'+safe(x.phone)+' · '+safe(x.email||'Sin correo')+'<br>'+safe((x.activities||[]).join(', '))+'<br>'+safe(x.comments)+'</p></div><button type="button" class="danger" data-delete-signup="'+x.id+'">Borrar solicitud</button></div>').join('')||'<p class="muted">No hay solicitudes todavía.</p>';
    el('signupList').querySelectorAll('[data-delete-signup]').forEach(b=>b.onclick=async()=>{
      const signup=data.find(item=>item.id===b.dataset.deleteSignup);
      if(!signup || !confirm('¿Borrar definitivamente la solicitud de '+signup.full_name+'? Esta acción no se puede deshacer.'))return;
      b.disabled=true;
      const {data:deleted,error:deleteError}=await db.from('signups').delete().eq('id',b.dataset.deleteSignup).select('id');
      if(deleteError || !deleted || !deleted.length){b.disabled=false;say('No se pudo borrar la solicitud. Comprueba la conexión e inténtalo de nuevo.');return;}
      say('Solicitud eliminada correctamente.');
      await loadSignups();
    });
  }
  checkAdmin();
})();