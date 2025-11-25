document.getElementById('year').textContent = new Date().getFullYear();

// Lightweight fatal reporter (used before main helpers are installed)
function reportFatal(err){
  try{
    const se = document.getElementById('status');
    const msg = (err && err.message) ? err.message : String(err);
    if(se){ se.textContent = 'Erreur critique: ' + msg; se.style.background = 'rgba(80,10,10,0.6)'; }
    console.error('FATAL:', err);
  }catch(e){ console.error('Erreur dans reportFatal', e); }
}

// Nav toggle (works on all pages)
(function(){
  const navToggle = document.querySelector('.nav-toggle');
  if(navToggle){
    navToggle.addEventListener('click', ()=> document.body.classList.toggle('nav-open'));
  }
})();

// Only initialize gallery logic on pages that contain the #gallery element
try{
  const gallery = document.getElementById('gallery');
  if(gallery){
  const filtersEl = document.getElementById('filters');
  const statusEl = document.getElementById('status');

  function setStatus(msg, isError){
    if(statusEl){
      statusEl.textContent = msg;
      statusEl.style.color = isError ? '#ffb4b4' : '';
      statusEl.style.background = isError ? 'rgba(80,10,10,0.6)' : '';
    }
    console.log('STATUS:', msg);
  }

  // Global error handlers to show issues when console is not visible
  window.addEventListener('error', function(e){
    setStatus('Erreur JavaScript: ' + (e.message || e.toString()), true);
  });
  window.addEventListener('unhandledrejection', function(e){
    setStatus('Erreur promise non gérée: ' + (e.reason && e.reason.message ? e.reason.message : String(e.reason)), true);
  });
  const lightbox = document.getElementById('lightbox');
  const lbImg = document.getElementById('lb-img');
  const lbCaption = document.getElementById('lb-caption');

  let images = [];
  let filtered = [];
  let currentIndex = 0;

  function fetchImages(){
    if(statusEl) statusEl.textContent = 'Chargement des images...';
    let fetchCompleted = false;
    fetch('js/images.json')
      .then(r => r.json())
      .then(data => {
        fetchCompleted = true;
        images = data.images || [];
        if(statusEl) statusEl.textContent = `images.json chargé (${images.length} images)`;
        console.log('images.json chargé, nombre d\'images =', images.length);
        initFilters();
      })
      .catch(err => {
        fetchCompleted = true;
        console.warn("Impossible de charger 'js/images.json' — tentative d'utilisation des données inline 'images-data'", err);
        if(statusEl) statusEl.textContent = 'Impossible de charger js/images.json — tentative du fallback inline';
        const el = document.getElementById('images-data');
        if(el){
          try{
            const data = JSON.parse(el.textContent);
            images = data.images || [];
            if(statusEl) statusEl.textContent = `Fallback inline utilisé (${images.length} images)`;
            console.log('Utilisation du fallback inline, nombre d\'images =', images.length);
            initFilters();
            return;
          }catch(e){
            console.error("Impossible d'analyser les données inline 'images-data'", e);
            if(statusEl) statusEl.textContent = 'Erreur: fallback inline invalide';
          }
        }
        renderGallery([]);
      });

    // If fetch doesn't complete (e.g. blocked on file://), try the inline fallback after a short timeout
    setTimeout(()=>{
      if(fetchCompleted) return;
      try{
        // If current page has no inline fallback, try fetching index.html and extract its images-data block
        const el = document.getElementById('images-data');
          if(el){
          const data = JSON.parse(el.textContent);
          images = data.images || [];
          if(statusEl) statusEl.textContent = `Fallback inline utilisé (${images.length} images)`;
          console.log('Timeout fallback: utilisation du fallback inline, nombre d\'images =', images.length);
          initFilters();
          fetchCompleted = true;
          return;
        }
        // try loading index.html and parse its inline script
        fetch('index.html').then(r=>r.text()).then(txt=>{
          const marker = '<script id="images-data" type="application/json">';
          const i = txt.indexOf(marker);
          if(i !== -1){
            const start = i + marker.length;
            const end = txt.indexOf('</script>', start);
            if(end !== -1){
              const jsonText = txt.slice(start, end).trim();
              try{
                const data = JSON.parse(jsonText);
                images = data.images || [];
                if(statusEl) statusEl.textContent = `Fallback index.html utilisé (${images.length} images)`;
                console.log('Index fallback used, images =', images.length);
                initFilters();
                fetchCompleted = true;
                return;
                fetchCompleted = true;
                return;
              }catch(e){
                console.warn('Index fallback parse failed', e);
              }
            }
          }
        }).catch(e=>{
          console.warn('Failed to fetch index.html for fallback', e);
        });
      }catch(e){
        console.error('Timeout fallback failed', e);
        if(statusEl) statusEl.textContent = 'Erreur: fallback timeout invalide';
      }
    }, 700);
  }

  function initFilters(){
    const cats = Array.from(new Set(images.map(i => i.category || 'Uncategorized')));
    filtersEl.innerHTML = '';
    const allBtn = document.createElement('button');
    allBtn.className = 'filter-btn active';
    allBtn.textContent = 'Tous';
    allBtn.dataset.category = 'all';
    allBtn.addEventListener('click', ()=>applyFilter('all', allBtn));
    filtersEl.appendChild(allBtn);
    cats.forEach(c =>{
      const b = document.createElement('button');
      b.className = 'filter-btn';
      b.textContent = c;
      b.dataset.category = c;
      b.addEventListener('click', ()=>applyFilter(c, b));
      filtersEl.appendChild(b);
    });
    // On initial setup, show all but in randomized order
    applyFilter('all', allBtn);
  }

  function applyFilter(category, btn){
    filtersEl.querySelectorAll('.filter-btn').forEach(b=>b.classList.remove('active'));
    btn.classList.add('active');
    // mark gallery with a class so CSS can target the 'Tous' state
    if(category === 'all'){
      gallery.classList.add('filter-all');
      filtered = shuffleArray(images);
    } else {
      gallery.classList.remove('filter-all');
      filtered = images.filter(i => (i.category || 'Uncategorized') === category);
    }
    renderGallery(filtered);
  }

  function shuffleArray(arr){
    const a = arr.slice();
    for(let i = a.length - 1; i > 0; i--){
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function renderGallery(list){
    // clear gallery and build cards
    gallery.innerHTML = '';
    const cards = list.map((item, i) =>{
      const card = document.createElement('div');
      card.className = 'card';
      card.setAttribute('data-index', i);
      const src = item.thumb || item.src;
      card.innerHTML = `
        <img loading="lazy" src="${src}" alt="${item.name}">
        <div class="meta">
          <div class="caption">${item.name}</div>
        </div>
      `;
      card.addEventListener('click', ()=> openLightbox(i));
      return { item, card };
    });

    // Append all cards immediately so thumbnails are visible quickly
    const mainRow = document.createElement('div');
    mainRow.className = 'row mixed';
    gallery.appendChild(mainRow);
    cards.forEach((c, idx) => {
      // apply entrance animation with slight stagger
      c.card.classList.add('fade-in');
      c.card.style.animationDelay = (idx * 30) + 'ms';
      mainRow.appendChild(c.card);
    });

    // Start loaders to detect orientation and mark classes when images load
    const loaders = cards.map(({item, card}) => new Promise(resolve =>{
      const img = card.querySelector('img');
      if(img.complete && img.naturalWidth){
        const orient = img.naturalHeight > img.naturalWidth ? 'portrait' : (img.naturalWidth > img.naturalHeight ? 'landscape' : 'square');
        card.classList.add(orient);
        resolve({card, orient});
        return;
      }
      img.addEventListener('load', ()=>{
        const orient = img.naturalHeight > img.naturalWidth ? 'portrait' : (img.naturalWidth > img.naturalHeight ? 'landscape' : 'square');
        card.classList.add(orient);
        resolve({card, orient});
      });
      img.addEventListener('error', ()=>{
        card.classList.add('landscape');
        resolve({card, orient: 'landscape'});
      });
    }));

    Promise.all(loaders).then(results =>{
      // diagnostics and basic logging
      const count = gallery.querySelectorAll('.card').length;
      if(count === 0){
        const msg = document.createElement('p');
        msg.className = 'gallery-empty';
        msg.textContent = "Aucune image trouvée. Vérifiez que 'js/images.json' existe ou que le fallback inline contient des images.";
        gallery.appendChild(msg);
        console.warn('renderGallery: aucune image ajoutée au DOM');
      } else {
        console.log('renderGallery: rendu', count, 'cartes');
      }
    });
  }

  function openLightbox(index){
    currentIndex = index;
    const item = (filtered && filtered.length) ? filtered[currentIndex] : images[currentIndex];
    if(!item) return;
    lbImg.src = item.src;
    lbCaption.textContent = item.name + (item.category ? ' — ' + item.category : '');
    lightbox.setAttribute('aria-hidden','false');
  }

  function closeLightbox(){
    lightbox.setAttribute('aria-hidden','true');
    lbImg.src = '';
  }

  function next(){
    const list = (filtered && filtered.length) ? filtered : images;
    if(!list.length) return;
    currentIndex = (currentIndex + 1) % list.length;
    lbImg.src = list[currentIndex].src;
    lbCaption.textContent = list[currentIndex].name + (list[currentIndex].category ? ' — ' + list[currentIndex].category : '');
  }

  function prev(){
    const list = (filtered && filtered.length) ? filtered : images;
    if(!list.length) return;
    currentIndex = (currentIndex - 1 + list.length) % list.length;
    lbImg.src = list[currentIndex].src;
    lbCaption.textContent = list[currentIndex].name + (list[currentIndex].category ? ' — ' + list[currentIndex].category : '');
  }

  // Bind buttons safely
  const lbClose = document.getElementById('lb-close');
  const lbNext = document.getElementById('lb-next');
  const lbPrev = document.getElementById('lb-prev');
  if(lbClose) lbClose.addEventListener('click', closeLightbox);
  if(lbNext) lbNext.addEventListener('click', next);
  if(lbPrev) lbPrev.addEventListener('click', prev);
  if(lightbox) lightbox.addEventListener('click', (e)=>{ if(e.target === lightbox) closeLightbox(); });
  document.addEventListener('keydown', (e)=>{
    if(lightbox && lightbox.getAttribute('aria-hidden') === 'false'){
      if(e.key === 'Escape') closeLightbox();
      if(e.key === 'ArrowRight') next();
      if(e.key === 'ArrowLeft') prev();
    }
  });

  fetchImages();
  }
} catch(err){
  reportFatal(err);
}
