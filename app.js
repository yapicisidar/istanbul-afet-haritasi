// İstanbul Afet Hazırlık Haritası
// Veriler OpenStreetMap'ten Overpass API ile tarayıcıda canlı çekilir.

const LAYERS = [
  { id: "hospital", label: "Hastaneler", color: "#e11d48", filter: '["amenity"="hospital"]' },
  { id: "fire", label: "İtfaiye istasyonları", color: "#ea580c", filter: '["amenity"="fire_station"]' },
  { id: "assembly", label: "Acil toplanma alanları", color: "#16a34a", filter: '["emergency"="assembly_point"]' },
];

// Sunuculardan biri yoğunsa sıradakine geçilir.
const OVERPASS_URLS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
];
const CACHE_KEY = "afet-haritasi-v1";
const CACHE_TTL = 24 * 60 * 60 * 1000; // 1 gün

const map = L.map("map").setView([41.015, 28.979], 11);
L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19,
  attribution: "&copy; OpenStreetMap katkıcıları",
}).addTo(map);

const data = {};      // id -> [{lat, lon, name}]
const groups = {};    // id -> L.markerClusterGroup
let selection = null; // seçilen nokta + çizgiler

function buildQuery() {
  const parts = LAYERS.map((l) => `nwr${l.filter}(area.ist);`).join("\n");
  return `[out:json][timeout:60];
area["name"="İstanbul"]["admin_level"="4"]->.ist;
(
${parts}
);
out center tags;`;
}

async function loadData() {
  const cached = JSON.parse(localStorage.getItem(CACHE_KEY) || "null");
  if (cached && Date.now() - cached.time < CACHE_TTL) return cached.elements;

  let json = null;
  let lastError = null;
  for (const url of OVERPASS_URLS) {
    try {
      const res = await fetch(url, {
        method: "POST",
        body: "data=" + encodeURIComponent(buildQuery()),
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
      });
      if (!res.ok) throw new Error(`Overpass hatası (${url}): ${res.status}`);
      json = await res.json();
      break;
    } catch (err) {
      lastError = err;
      console.warn(err);
    }
  }
  if (!json) throw lastError;
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ time: Date.now(), elements: json.elements }));
  } catch (_) { /* depolama doluysa önbelleği atla */ }
  return json.elements;
}

function classify(tags) {
  if (tags.amenity === "hospital") return "hospital";
  if (tags.amenity === "fire_station") return "fire";
  if (tags.emergency === "assembly_point") return "assembly";
  return null;
}

function icon(color, size = 14) {
  return L.divIcon({
    className: "",
    html: `<div class="pin" style="width:${size}px;height:${size}px;background:${color}"></div>`,
    iconSize: [size, size],
  });
}

function render(elements) {
  LAYERS.forEach((l) => (data[l.id] = []));
  for (const el of elements) {
    const tags = el.tags || {};
    const type = classify(tags);
    const lat = el.lat ?? el.center?.lat;
    const lon = el.lon ?? el.center?.lon;
    if (!type || lat == null) continue;
    const fallback = LAYERS.find((l) => l.id === type).label.replace(/lar$|ler$/, "");
    data[type].push({ lat, lon, name: tags.name || fallback });
  }

  const layersEl = document.getElementById("layers");
  for (const l of LAYERS) {
    const group = L.markerClusterGroup({ showCoverageOnHover: false, maxClusterRadius: 40 });
    for (const p of data[l.id]) {
      L.marker([p.lat, p.lon], { icon: icon(l.color) })
        .bindPopup(`<b>${escapeHtml(p.name)}</b><br>${l.label}`)
        .addTo(group);
    }
    group.addTo(map);
    groups[l.id] = group;

    const row = document.createElement("label");
    row.className = "layer";
    row.innerHTML = `<input type="checkbox" checked>
      <span class="dot" style="background:${l.color}"></span>${l.label}
      <span class="count">${data[l.id].length}</span>`;
    row.querySelector("input").addEventListener("change", (e) => {
      e.target.checked ? group.addTo(map) : map.removeLayer(group);
    });
    layersEl.appendChild(row);
  }
}

function nearest(lat, lon, points) {
  let best = null;
  for (const p of points) {
    const d = Geo.haversine(lat, lon, p.lat, p.lon);
    if (!best || d < best.d) best = { ...p, d };
  }
  return best;
}

function select(lat, lon) {
  if (selection) map.removeLayer(selection);
  selection = L.layerGroup().addTo(map);
  L.marker([lat, lon]).addTo(selection);

  const list = document.getElementById("nearest-list");
  list.innerHTML = "";
  for (const l of LAYERS) {
    const n = nearest(lat, lon, data[l.id] || []);
    if (!n) continue;
    L.polyline([[lat, lon], [n.lat, n.lon]], { color: l.color, weight: 3, dashArray: "6 6" }).addTo(selection);
    L.marker([n.lat, n.lon], { icon: icon(l.color, 20) }).bindPopup(escapeHtml(n.name)).addTo(selection);

    const li = document.createElement("li");
    li.innerHTML = `<span class="dist">${Geo.formatDistance(n.d)}</span>
      <span class="dot" style="display:inline-block;background:${l.color}"></span>
      ${l.label.replace(/lar$|ler$/, "")}<br><span class="name">${escapeHtml(n.name)}</span>`;
    li.style.cursor = "pointer";
    li.addEventListener("click", () => map.setView([n.lat, n.lon], 16));
    list.appendChild(li);
  }
  document.getElementById("nearest").hidden = false;

  const utm = Geo.toUTM(lat, lon);
  document.getElementById("c-dd").textContent = `${lat.toFixed(6)}, ${lon.toFixed(6)}`;
  document.getElementById("c-dms").textContent = `${Geo.toDMS(lat, "K", "G")}  ${Geo.toDMS(lon, "D", "B")}`;
  document.getElementById("c-utm").textContent =
    `Dilim ${utm.zone}${utm.hemisphere}  Sağa: ${utm.easting.toFixed(2)} m  Yukarı: ${utm.northing.toFixed(2)} m`;
  document.getElementById("coords").hidden = false;
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

map.on("click", (e) => select(e.latlng.lat, e.latlng.lng));

document.getElementById("locate").addEventListener("click", () => {
  if (!navigator.geolocation) return alert("Tarayıcınız konum özelliğini desteklemiyor.");
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      const { latitude, longitude } = pos.coords;
      map.setView([latitude, longitude], 14);
      select(latitude, longitude);
    },
    () => alert("Konum alınamadı. Haritaya tıklayarak da nokta seçebilirsiniz.")
  );
});

const statusEl = document.getElementById("status");
loadData()
  .then((elements) => {
    render(elements);
    statusEl.textContent = "Veriler yüklendi. Haritada bir noktaya tıklayın.";
  })
  .catch((err) => {
    console.error(err);
    statusEl.textContent = "Veriler yüklenemedi. Sayfayı yenileyip tekrar deneyin.";
  });
