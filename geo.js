// Jeodezik yardımcı fonksiyonlar (kütüphane kullanmadan).
const Geo = (() => {
  const R = 6371008.8; // Ortalama yer yarıçapı (m)
  const rad = (d) => (d * Math.PI) / 180;

  // İki nokta arası büyük daire mesafesi (Haversine), metre.
  function haversine(lat1, lon1, lat2, lon2) {
    const dLat = rad(lat2 - lat1);
    const dLon = rad(lon2 - lon1);
    const a = Math.sin(dLat / 2) ** 2 +
      Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(a));
  }

  // Ondalık dereceyi derece-dakika-saniyeye çevirir.
  function toDMS(deg, pos, neg) {
    const h = deg >= 0 ? pos : neg;
    const a = Math.abs(deg);
    const d = Math.floor(a);
    const mFloat = (a - d) * 60;
    const m = Math.floor(mFloat);
    const s = (mFloat - m) * 60;
    return `${d}° ${String(m).padStart(2, "0")}′ ${s.toFixed(2).padStart(5, "0")}″ ${h}`;
  }

  // WGS84 enlem/boylamdan UTM'ye dönüşüm (Snyder, USGS PP 1395 formülleri).
  function toUTM(lat, lon) {
    const a = 6378137.0;
    const f = 1 / 298.257223563;
    const k0 = 0.9996;
    const e2 = f * (2 - f);
    const ep2 = e2 / (1 - e2);

    const zone = Math.floor((lon + 180) / 6) + 1;
    const lon0 = rad((zone - 1) * 6 - 180 + 3);
    const phi = rad(lat);
    const lam = rad(lon);

    const N = a / Math.sqrt(1 - e2 * Math.sin(phi) ** 2);
    const T = Math.tan(phi) ** 2;
    const C = ep2 * Math.cos(phi) ** 2;
    const A = Math.cos(phi) * (lam - lon0);

    const M = a * (
      (1 - e2 / 4 - (3 * e2 ** 2) / 64 - (5 * e2 ** 3) / 256) * phi -
      ((3 * e2) / 8 + (3 * e2 ** 2) / 32 + (45 * e2 ** 3) / 1024) * Math.sin(2 * phi) +
      ((15 * e2 ** 2) / 256 + (45 * e2 ** 3) / 1024) * Math.sin(4 * phi) -
      ((35 * e2 ** 3) / 3072) * Math.sin(6 * phi)
    );

    const easting = k0 * N * (
      A + ((1 - T + C) * A ** 3) / 6 +
      ((5 - 18 * T + T ** 2 + 72 * C - 58 * ep2) * A ** 5) / 120
    ) + 500000;

    let northing = k0 * (M + N * Math.tan(phi) * (
      A ** 2 / 2 + ((5 - T + 9 * C + 4 * C ** 2) * A ** 4) / 24 +
      ((61 - 58 * T + T ** 2 + 600 * C - 330 * ep2) * A ** 6) / 720
    ));
    if (lat < 0) northing += 10000000;

    return { zone, hemisphere: lat >= 0 ? "N" : "S", easting, northing };
  }

  function formatDistance(m) {
    return m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(2)} km`;
  }

  return { haversine, toDMS, toUTM, formatDistance };
})();

if (typeof module !== "undefined") module.exports = Geo;
