/* ===== LIMON DENTAL - Main Application JS ===== */

'use strict';

// ===== STATE =====
let currentUploadTarget = null;
let lightboxItems = [];
let lightboxIndex = 0;

// Storage key prefix
const STORAGE_KEY = 'limondental_media_';

// ===== INIT =====
document.addEventListener('DOMContentLoaded', () => {
  loadAllMedia();
  updateSubmitBtn();
});

// ===== PAGE NAVIGATION =====
function openSettings() {
  document.getElementById('mainPage').style.display = 'none';
  document.getElementById('settingsPage').style.display = 'block';
  window.scrollTo(0, 0);
}

function closeSettings() {
  document.getElementById('settingsPage').style.display = 'none';
  document.getElementById('mainPage').style.display = 'block';
  window.scrollTo(0, 0);
}

// ===== SETTINGS TABS =====
function showTab(tabId, btn) {
  // Remove active from all nav items
  document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
  // Hide all tab panels
  document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
  // Activate clicked
  btn.classList.add('active');
  document.getElementById('tab-' + tabId).classList.add('active');
}

// ===== TOGGLE BUTTONS =====
function selectToggle(btn) {
  const field = btn.dataset.field;
  const value = btn.dataset.value;
  // Deactivate siblings with same field
  document.querySelectorAll(`.toggle-btn[data-field="${field}"]`).forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  // Update hidden input
  const hiddenInput = document.querySelector(`input[name="${field}"]`);
  if (hiddenInput) hiddenInput.value = value;
}

// ===== MEDIA UPLOAD - GRID SECTIONS =====
function triggerUpload(gridId, placeholderEl) {
  currentUploadTarget = { gridId, placeholderEl };
  const input = document.getElementById('globalFileInput');
  input.value = '';
  input.click();
}

function handleGlobalUpload(input) {
  if (!input.files || !input.files.length) return;
  const { gridId, placeholderEl } = currentUploadTarget;
  const grid = placeholderEl.closest('.media-grid');
  if (!grid) return;

  Array.from(input.files).forEach(file => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target.result;
      const isVideo = file.type.startsWith('video/');
      addMediaItem(grid, dataUrl, isVideo, gridId);
      saveMediaItem(gridId, dataUrl, isVideo);
    };
    reader.readAsDataURL(file);
  });
  input.value = '';
}

function addMediaItem(grid, src, isVideo, gridId) {
  const item = document.createElement('div');
  item.className = 'media-item';
  item.dataset.src = src;
  item.dataset.isVideo = isVideo ? 'true' : 'false';

  if (isVideo) {
    item.innerHTML = `
      <video src="${src}" muted playsinline></video>
      <div class="media-overlay"><i class="fas fa-play play-icon"></i></div>
      <button class="delete-btn" onclick="deleteMediaItem(this, '${gridId}')"><i class="fas fa-times"></i></button>
    `;
  } else {
    item.innerHTML = `
      <img src="${src}" alt="" loading="lazy" />
      <div class="media-overlay"></div>
      <button class="delete-btn" onclick="deleteMediaItem(this, '${gridId}')"><i class="fas fa-times"></i></button>
    `;
  }

  item.addEventListener('click', (e) => {
    if (e.target.closest('.delete-btn')) return;
    openLightboxForGrid(grid, item);
  });

  // Insert before placeholder
  const placeholder = grid.querySelector('.media-placeholder');
  if (placeholder) {
    grid.insertBefore(item, placeholder);
  } else {
    grid.appendChild(item);
  }
}

function deleteMediaItem(btn, gridId) {
  const item = btn.closest('.media-item');
  const src = item.dataset.src;
  item.remove();
  removeMediaFromStorage(gridId, src);
  showToast('Silindi');
}

// ===== LIGHTBOX =====
function openLightboxForGrid(grid, clickedItem) {
  const items = Array.from(grid.querySelectorAll('.media-item'));
  lightboxItems = items.map(it => ({
    src: it.dataset.src,
    isVideo: it.dataset.isVideo === 'true'
  }));
  lightboxIndex = items.indexOf(clickedItem);
  showLightbox(lightboxIndex);
}

function showLightbox(index) {
  const lb = document.getElementById('lightbox');
  const img = document.getElementById('lightboxImg');
  const vid = document.getElementById('lightboxVideo');

  lb.classList.add('open');
  document.body.style.overflow = 'hidden';

  const item = lightboxItems[index];
  if (!item) return;

  if (item.isVideo) {
    img.style.display = 'none';
    vid.style.display = 'block';
    vid.src = item.src;
    vid.play();
  } else {
    vid.pause();
    vid.src = '';
    vid.style.display = 'none';
    img.style.display = 'block';
    img.src = item.src;
  }

  lightboxIndex = index;
}

function closeLightbox() {
  const lb = document.getElementById('lightbox');
  const vid = document.getElementById('lightboxVideo');
  lb.classList.remove('open');
  vid.pause();
  vid.src = '';
  document.body.style.overflow = '';
}

function lightboxNav(dir, e) {
  e.stopPropagation();
  const newIndex = lightboxIndex + dir;
  if (newIndex < 0 || newIndex >= lightboxItems.length) return;
  showLightbox(newIndex);
}

// Keyboard navigation for lightbox
document.addEventListener('keydown', (e) => {
  const lb = document.getElementById('lightbox');
  if (!lb.classList.contains('open')) return;
  if (e.key === 'Escape') closeLightbox();
  if (e.key === 'ArrowLeft') lightboxNav(-1, e);
  if (e.key === 'ArrowRight') lightboxNav(1, e);
});

// ===== FORM FILE UPLOAD =====
const formFiles = [];

function triggerFormUpload() {
  document.getElementById('formFileInput').click();
}

function handleFormFiles(input) {
  if (!input.files || !input.files.length) return;
  const preview = document.getElementById('formFilePreview');

  Array.from(input.files).forEach(file => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target.result;
      const isVideo = file.type.startsWith('video/');
      formFiles.push({ dataUrl, name: file.name, isVideo });

      const div = document.createElement('div');
      div.className = 'file-preview-item';
      if (isVideo) {
        div.innerHTML = `<video src="${dataUrl}"></video><span class="remove-file" onclick="removeFormFile(this, '${file.name}')"><i class="fas fa-times"></i></span>`;
      } else {
        div.innerHTML = `<img src="${dataUrl}" alt="" /><span class="remove-file" onclick="removeFormFile(this, '${file.name}')"><i class="fas fa-times"></i></span>`;
      }
      preview.appendChild(div);
    };
    reader.readAsDataURL(file);
  });
  input.value = '';
  updateSubmitBtn();
}

function removeFormFile(btn, name) {
  const idx = formFiles.findIndex(f => f.name === name);
  if (idx > -1) formFiles.splice(idx, 1);
  btn.closest('.file-preview-item').remove();
}

// ===== FORM SUBMISSION (Email via Mailto fallback) =====
function updateSubmitBtn() {
  const btn = document.querySelector('.submit-btn');
  if (btn) btn.classList.add('ready');
}

function sendServiceForm(e) {
  e.preventDefault();
  const form = document.getElementById('serviceForm');
  const data = new FormData(form);

  const fullname = data.get('fullname') || '';
  const countryCode = data.get('countryCode') || '+994';
  const phone = data.get('phone') || '';
  const email = data.get('email') || '';
  const deviceName = data.get('deviceName') || '';
  const brandModel = data.get('brandModel') || '';
  const serialNumber = data.get('serialNumber') || '';
  const purchaseDate = data.get('purchaseDate') || '';
  const warranty = data.get('warranty') || '';
  const problemDesc = data.get('problemDesc') || '';
  const problemStart = data.get('problemStart') || '';
  const prevService = data.get('prevService') || '';

  const subject = encodeURIComponent(`Yeni Servis Müraciəti - ${deviceName} - ${fullname}`);
  const body = encodeURIComponent(
    `AVADANLIQ QƏBUL FORMU\n` +
    `========================\n\n` +
    `1. MÜŞTƏRİ MƏLUMATI\n` +
    `Ad, Soyad: ${fullname}\n` +
    `Telefon: ${countryCode} ${phone}\n` +
    `Email: ${email}\n\n` +
    `2. AVADANLIQ MƏLUMATI\n` +
    `Avadanlığın adı: ${deviceName}\n` +
    `Marka / Model: ${brandModel}\n` +
    `Seriya nömrəsi: ${serialNumber}\n` +
    `Alınma tarixi: ${purchaseDate}\n` +
    `Zəmanət var?: ${warranty}\n\n` +
    `3. PROBLEM MƏLUMATI\n` +
    `Problemin təsviri: ${problemDesc}\n` +
    `Problem başlama tarixi: ${problemStart}\n` +
    `Əvvəl servis olunub?: ${prevService}\n\n` +
    `---\n` +
    `Limon Dental - limondental.az`
  );

  const mailtoLink = `mailto:zaur.mikayilov@limondental.az?subject=${subject}&body=${body}`;
  window.location.href = mailtoLink;

  showToast('Mesaj göndərilir...');

  // Reset form after short delay
  setTimeout(() => {
    form.reset();
    document.getElementById('formFilePreview').innerHTML = '';
    formFiles.length = 0;
    // Reset toggles
    document.querySelectorAll('.toggle-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelectorAll('.toggle-btn[data-value="Bəli"]').forEach(btn => btn.classList.add('active'));
    document.querySelectorAll('input[name="warranty"]').forEach(i => i.value = 'Bəli');
    document.querySelectorAll('input[name="prevService"]').forEach(i => i.value = 'Bəli');
    showToast('Form sıfırlandı');
  }, 2500);
}

// ===== LOCAL STORAGE PERSISTENCE =====
function saveMediaItem(gridId, src, isVideo) {
  const key = STORAGE_KEY + gridId;
  let items = [];
  try {
    items = JSON.parse(localStorage.getItem(key) || '[]');
  } catch(e) { items = []; }
  items.push({ src, isVideo });
  try {
    localStorage.setItem(key, JSON.stringify(items));
  } catch(e) {
    // Storage quota exceeded - skip saving
    console.warn('LocalStorage quota exceeded, media not persisted');
  }
}

function removeMediaFromStorage(gridId, src) {
  const key = STORAGE_KEY + gridId;
  let items = [];
  try {
    items = JSON.parse(localStorage.getItem(key) || '[]');
  } catch(e) { items = []; }
  items = items.filter(it => it.src !== src);
  try {
    localStorage.setItem(key, JSON.stringify(items));
  } catch(e) {}
}

function loadAllMedia() {
  const grids = {
    products: document.getElementById('productsGrid'),
    certs: document.getElementById('certsGrid'),
    zubler: document.getElementById('zublerGrid'),
    tdss: document.getElementById('tdssGrid'),
    eighteeth: document.getElementById('eighteethGrid'),
    philden: document.getElementById('phildenGrid'),
    satis: document.getElementById('satisGrid'),
    servis: document.getElementById('servisGrid'),
    xidmetler: document.getElementById('xidmetlerGrid'),
    catdirilma: document.getElementById('catdirilmaGrid')
  };

  Object.entries(grids).forEach(([gridId, grid]) => {
    if (!grid) return;
    let items = [];
    try {
      items = JSON.parse(localStorage.getItem(STORAGE_KEY + gridId) || '[]');
    } catch(e) { items = []; }
    items.forEach(({ src, isVideo }) => {
      addMediaItem(grid, src, isVideo, gridId);
    });
  });
}

// ===== TOAST =====
function showToast(msg, isError = false) {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.className = 'toast show' + (isError ? ' error' : '');
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => {
    toast.className = 'toast';
  }, 2800);
}
