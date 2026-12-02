// Istanbul Disaster Preparedness Map
// Points were fetched from OpenStreetMap via the Overpass API and stored in data/points.json,
// so the map loads fast without depending on an external server.

const LAYERS = [
  { id: "hospital", label: "Hospitals", singular: "Hospital", color: "#e11d48" },
  { id: "fire", label: "Fire stations", singular: "Fire station", color: "#ea580c" },
  { id: "assembly", label: "Emergency assembly points", singular: "Assembly point", color: "#16a34a" },
];

const DATA_URL = "data/points.json";

const map = L.map("map").setView([41.015, 28.979], 11);
L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19,
  attribution: "&copy; OpenStreetMap contributors",
}).addTo(map);

const data = {};      // id -> [{lat, lon, name}]
const groups = {};    // id -> L.markerClusterGroup
let selection = null; // selected point + connecting lines

async function loadData() {
  const res = await fetch(DATA_URL);
  if (!res.ok) throw new Error(`Could not load data file: ${res.status}`);
  return res.json();
}

function icon(color, size = 14) {
  return L.divIcon({
    className: "",
    html: `<div class="pin" style="width:${size}px;height:${size}px;background:${color}"></div>`,
    iconSize: [size, size],
  });
}

function render(points) {
  LAYERS.forEach((l) => (data[l.id] = []));
  for (const p of points) {
    const layer = LAYERS.find((l) => l.id === p.t);
    if (!layer) continue;
    data[p.t].push({ lat: p.lat, lon: p.lon, name: p.name || layer.singular });
  }

  const layersEl = document.getElementById("layers");
  for (const l of LAYERS) {
    const group = L.markerClusterGroup({ showCoverageOnHover: false, maxClusterRadius: 40 });
    for (const p of data[l.id]) {
      L.marker([p.lat, p.lon], { icon: icon(l.color) })
        .bindPopup(`<b>${escapeHtml(p.name)}</b><br>${l.singular}`)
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
      ${l.singular}<br><span class="name">${escapeHtml(n.name)}</span>`;
    li.style.cursor = "pointer";
    li.addEventListener("click", () => map.setView([n.lat, n.lon], 16));
    list.appendChild(li);
  }
  document.getElementById("nearest").hidden = false;

  const utm = Geo.toUTM(lat, lon);
  document.getElementById("c-dd").textContent = `${lat.toFixed(6)}, ${lon.toFixed(6)}`;
  document.getElementById("c-dms").textContent = `${Geo.toDMS(lat, "N", "S")}  ${Geo.toDMS(lon, "E", "W")}`;
  document.getElementById("c-utm").textContent =
    `Zone ${utm.zone}${utm.hemisphere}  E: ${utm.easting.toFixed(2)} m  N: ${utm.northing.toFixed(2)} m`;
  document.getElementById("coords").hidden = false;
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

map.on("click", (e) => select(e.latlng.lat, e.latlng.lng));

document.getElementById("locate").addEventListener("click", () => {
  if (!navigator.geolocation) return alert("Your browser does not support geolocation.");
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      const { latitude, longitude } = pos.coords;
      map.setView([latitude, longitude], 14);
      select(latitude, longitude);
    },
    () => alert("Could not get your location. You can also click on the map to pick a point.")
  );
});

const statusEl = document.getElementById("status");
loadData()
  .then((json) => {
    render(json.points);
    statusEl.textContent = `Data loaded (OpenStreetMap, ${json.date}). Click anywhere on the map.`;
  })
  .catch((err) => {
    console.error(err);
    statusEl.textContent = "Could not load data. Please refresh the page.";
  });
