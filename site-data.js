(() => {
  if (!window.supabase || !window.SUPABASE_ANON_KEY || window.SUPABASE_ANON_KEY.includes('PENDIENTE')) return;
  const db=window.supabase.createClient(window.SUPABASE_URL,window.SUPABASE_ANON_KEY);
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  async function renderNews(){
    const box=document.querySelector('#noticias .cards');if(!box)return;
    const {data,error}=await db.from('news').select('id,category,title,body').eq('published',true).order('sort_order').order('created_at',{ascending:false});
    if(error||!data?.length)return;
    box.innerHTML=data.map(n=>'<article class="card"><div class="card-art art1">✦</div><div class="card-body"><span class="date">'+esc(n.category)+'</span><h3>'+esc(n.title)+'</h3><p>'+esc(n.body).replace(/\n/g,'<br>')+'</p></div></article>').join('');
  }
  async function renderActivities(){
    const box=document.querySelector('#agenda .event');if(!box)return;
    const {data,error}=await db.from('activities').select('*').eq('published',true).order('activity_date').order('sort_order');
    if(error||!data?.length)return;
    box.innerHTML=data.map(a=>'<div class="event-info"><h3>'+esc(a.title)+'</h3><p>'+esc(a.details)+(a.activity_date?' · '+esc(a.activity_date):'')+(a.start_time?' · '+esc(a.start_time.slice(0,5)):'')+(a.end_time?'–'+esc(a.end_time.slice(0,5)):'')+'</p></div><a href="#inscripcion" class="text-link">Apuntarme →</a>').join('');
  }
  async function renderGallery(){
    const box=document.querySelector('#galeria .gallery');if(!box)return;
    const {data,error}=await db.from('gallery_photos').select('*').eq('published',true).order('sort_order').order('created_at',{ascending:false});
    if(error||!data?.length)return;
    box.innerHTML=data.map(p=>{const url=db.storage.from('gallery').getPublicUrl(p.image_path).data.publicUrl;return '<figure class="gallery-tile" style="margin:0;padding:0;overflow:hidden"><img src="'+esc(url)+'" alt="'+esc(p.title)+'" loading="lazy" style="width:100%;height:100%;min-height:175px;object-fit:cover"><figcaption style="position:absolute;left:-9999px">'+esc(p.title)+'</figcaption></figure>';}).join('');
  }
  document.addEventListener('DOMContentLoaded',()=>{renderNews();renderActivities();renderGallery();});
})();