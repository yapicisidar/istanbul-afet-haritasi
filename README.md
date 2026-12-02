# Istanbul Disaster Preparedness Map

An interactive web map that answers the first question after an earthquake in one click: *"Where is the nearest hospital, fire station and emergency assembly point?"*

🔗 **Live demo:** https://yapicisidar.github.io/istanbul-afet-haritasi/

## Features

- **Open data:** 437 hospitals, 129 fire stations and 220 emergency assembly points collected from OpenStreetMap (Overpass API) and stored in `data/points.json`, so the map loads fast without depending on an external server.
- **Nearest-facility analysis:** For a clicked point or the user's location, the nearest facilities are found with the Haversine formula, listed with distances and connected on the map.
- **Coordinate conversion:** The selected point is shown in WGS84 decimal degrees, degrees-minutes-seconds and **UTM** (zone, easting, northing). The UTM conversion is implemented from scratch with Snyder's (USGS) formulas, without a library, and verified against the Krüger series to millimetre level.
- **Layer control:** Layers can be toggled; markers are clustered in dense areas.
- **Mobile friendly**, no installation, runs entirely in the browser.

## Tech stack

| Area | Technology |
|---|---|
| Mapping | [Leaflet](https://leafletjs.com/), Leaflet.markercluster |
| Data | OpenStreetMap, Overpass API |
| Geodesy | Haversine distance, WGS84 → UTM (Transverse Mercator) |
| Frontend | HTML, CSS, JavaScript |

## Project structure

```
index.html        Page layout
style.css         Styling
geo.js            Geodetic calculations (distance, DMS, UTM)
app.js            Map, data loading and nearest-facility analysis
data/points.json  Points compiled from OpenStreetMap
```

## Running locally

Clone the repository and serve `index.html` with any local web server, or simply use the live demo.

## Disclaimer

OpenStreetMap is built by volunteers and its data may be incomplete. To find your official emergency assembly point in Türkiye, use the [e-Devlet / AFAD lookup](https://www.turkiye.gov.tr/afet-ve-acil-durum-yonetimi-acil-toplanma-alani-sorgulama).

## Author

Sidar Muhammed Yapıcı, Geomatics Engineering, Yıldız Technical University

Data: © OpenStreetMap contributors, ODbL.
