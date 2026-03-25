# ✦ Voyager — AI Travel Planner

Voyager is a modern **travel planning web application** built using **Vanilla HTML, CSS, and JavaScript** that allows users to explore cities with real-time weather insights, interactive maps, animated UI experiences, and smart hotel recommendations.

The project focuses on delivering a **premium SaaS-level frontend experience** with smooth scrolling, micro-interactions, glassmorphism UI, and secure configuration practices.

---

## 🚀 Features

### 🌤 Real-Time Weather

* Live weather data using OpenWeather API
* Temperature, humidity, wind speed, pressure, visibility
* Sunrise & sunset timing display
* Floating animated weather icon

### 🗺 Interactive Map

* Mapbox integration with smooth fly-to animation
* Animated marker drop
* Dynamic dark/light map theme switching

### 🏨 Hotel Recommendations

* Smart deterministic hotel suggestions based on searched city
* Animated hotel cards with hover zoom
* Skeleton shimmer loading UI

### ❤️ Favourite Destinations

* Save cities using LocalStorage
* Animated heart toggle
* Instant reload from saved destinations

---

## 🎨 Advanced UI / UX

* Ultra smooth scrolling experience
* Scroll progress indicator
* IntersectionObserver scroll reveal animations
* Gradient animated hero background
* Parallax floating orbs
* Ripple click effects
* Fade transitions between search states
* Glassmorphism sticky navbar

---

## 🌗 Theme System

* Dark / Light mode toggle
* Smooth theme transition
* Map style updates automatically

---

## 🔐 Environment Configuration

API keys are **not hardcoded in main logic**.
They are injected via configuration file.

Example:

```
window.ENV = {
  OPENWEATHER_KEY: 'your_key',
  MAPBOX_TOKEN: 'your_token'
};
```

This configuration is loaded by the application at runtime 

---

## 📦 Project Structure

```
index.html
style.css
script.js
config.js
.env
.gitignore
```

* UI layout and sections → 
* Animation system + glass UI styling → 
* App logic, API integration and state management → 
* Runtime environment configuration → 

---

## 🛡 .gitignore

Sensitive and unnecessary files are excluded:

```
.env
node_modules/
config.js
OS files
```

---

## ▶️ Setup & Run

1. Clone repository

```
git clone <repo-url>
```

2. Create config file

```
cp .env.example .env
```

3. Add your API keys

4. Open

```
index.html
```

in browser

---

## 📱 Responsive

* Mobile friendly layout
* Fluid grid design
* Touch optimized interactions

---

## ⭐ Future Improvements

* Real hotel booking API
* Trip itinerary generator
* User authentication
* Backend integration
* AI travel assistant

---

## 👩‍💻 Author

Ananya Shree
Frontend Developer

---
