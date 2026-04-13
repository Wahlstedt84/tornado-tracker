# Tornado Tracker

A real-time tornado tracking web app built with Next.js, displaying live NOAA NWS alerts and SPC storm reports on an interactive map.

> Built for my son, who finds tornadoes fascinating.

## Features

- Live tornado warnings, watches, and emergencies from NOAA NWS
- Confirmed tornado reports from the Storm Prediction Center (SPC)
- Interactive map with clickable alert polygons
- Animated wind overlay powered by Open-Meteo
- Radar / precipitation overlay
- Auto-refreshes every 60 seconds
- Test mode with sample data for development

## Tech Stack

- [Next.js 14](https://nextjs.org/) (App Router)
- [React Leaflet](https://react-leaflet.js.org/) for the interactive map
- [Tailwind CSS](https://tailwindcss.com/) for styling
- NOAA NWS API & SPC for storm data
- Docker support for self-hosting

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Docker

```bash
docker compose up
```

## Data Sources

- **NOAA NWS** — active tornado warnings and watches
- **SPC (Storm Prediction Center)** — confirmed tornado reports

Coverage is US-only.
