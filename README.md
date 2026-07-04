# Ascent: From the Abyss to the Cosmos
### An Interactive Vertical Parallax Scrolling Journey

Ascent is a highly engaging, gamified vertical scroll experience built on vanilla web technologies (HTML5, CSS3, and JavaScript). The webpage takes the user on an expedition starting at the bottom of the Mariana Trench (-10,000m) all the way up into the Thermosphere orbit of outer space (+500,000m) in a seamless, hardware-accelerated scroll flow.

---

## 📸 Visual Journey Showcase

Here is the visual progression of the explorer's ascent as you scroll:

| 1. Deep Abyssal Trench (-10,000m) | 2. Climbing the Reef and Forest Canopy | 3. Cosmos Space Orbit (+400,000m) |
| :---: | :---: | :---: |
| ![Abyssal Floor](media/initial_page_load.png) | ![Ocean and Canopy Ascent](media/scroll_progress.png) | ![Space Cosmos Orbit](media/cosmos_view.png) |

---

## 📐 Project Architecture & Workflow

The page uses a lightweight JavaScript game loop powered by `requestAnimationFrame` to manage smooth coordinate transformations, interactive masking, vector morphing, audio oscillators, and dynamic canvas rendering.

### Rendering Cycle Flowchart
```mermaid
flowchart TD
    A[User Scroll / Auto-Navigation] --> B[Window Scroll Event]
    B --> C[Read raw window.scrollY]
    C --> D[Target Coordinate Buffer]
    
    subgraph LERP Engine [Smooth Linear Interpolation Loop]
        D --> E[Interpolate current scroll position: LERP 12%]
        E --> F[Calculate Speed Velocity: currentScrollY - previousScrollY]
        F --> G[Calculate Altitude: -10,000m to +500,000m]
    end

    E --> H[Transform Parallax Layers translate3d]
    F --> I[Apply Velocity Stretch scaleY & Blur]
    G --> J[Update HUD Alt Counter & Side Timeline Dot]
    G --> K[Switch Avatar Morph & Trigger Achievements]
    
    subgraph Environment Renderers
        G --> L[Update Canvas Particles: Bubbles/Leaves/Stars]
        G --> M[Cross-fade Web Audio Synth Oscillator Gains]
        N[Mouse Coordinates] --> O[Update spotlight mask & 3D Card Tilts]
    end
```

### Altitude Zones Structure
```mermaid
graph TD
    cosmos[6. THE COSMOS: +100,000m to +500,000m<br>Astronaut morph / Space hum synth / Twinkling star field / Nebulae]
    karman[5. THE KARMAN LINE: +20,000m to +100,000m<br>Rocket morph / Stratosphere auroras / Thin stardust particles]
    clouds[4. THE TROPOSPHERE: +2,000m to +20,000m<br>Hot Air Balloon morph / Wind sweep noise / Drift cumulus clouds]
    canopy[3. THE CANOPY: 0m to +2,000m<br>Eagle morph / Forest wind / Falling leaves / Fireflies]
    reef[2. THE REEF: -4,000m to 0m<br>Diver morph / Bubble swells / Leaping marine life]
    abyss[1. THE ABYSS: -10,000m to -4,000m<br>Submarine morph / Hydrothermal smoke vents / Bioluminescent Jellyfish]

    cosmos --> karman --> clouds --> canopy --> reef --> abyss
```

---

## 🚀 Key Features & Animation Details

### 1. Scroll-Smoothing (LERP Physics)
To eliminate the jagged, clicky scrolling typical of trackpads and scroll wheels, Ascent routes coordinates through a linear interpolation filter. The actual camera position catches up with the user's scroll location at a rate of 12% per frame, creating a buttery-smooth movement flow.

### 2. Velocity-Sensitive Motion Warp
Scrolling rapidly triggers a speed stretch. JavaScript measures scroll velocity and dynamically sets CSS variable properties:
- Fast movements vertically stretch the active parallax elements (`scaleY(1.25)`) and apply a light CSS warp filter blur.
- When scrolling stops, the elements compress and snap back to their default shape.

### 3. Dynamic Web Audio Soundscape Synthesizer
Rather than streaming large audio files (which might cause loading lag), Ascent features a procedural audio generator powered by the browser's **Web Audio API**:
- **Abyss**: A low-frequency sine-wave oscillator (60Hz) creates a pressure rumble, combined with automatic 880Hz sonar pings with exponential gain decay.
- **Canopy / Clouds**: A white noise buffer node passed through a sweeping Bandpass filter simulates wind rustles, modulating its frequency in real time based on scroll speed.
- **Space Cosmos**: Multi-harmonic triangle-wave detuned oscillators (55Hz, 110Hz, 165Hz) are lowpassed together to formulate a chorusing deep-space hum.
*All generators automatically cross-fade their channel gains seamlessly as your altitude transforms.*

### 4. HTML5 Canvas Particle Overlays
A full-width, non-blocking viewport `<canvas>` matches environmental dust, pollen, and stars to your current zone:
- **Abyss**: Floating air bubbles wiggling on a sine-wave side-drift.
- **Canopy**: Green/brown deciduous leaf vectors falling and rotating alongside glowing yellow fireflies.
- **Troposphere**: Puffy mist cloud clusters moving horizontally.
- **Cosmos**: White pin-point stars and asteroids drifting outwards, which speed up during scrolling to simulate warping.

### 5. Morphing Avatar Explorer
The player's travel avatar is locked in the center-left. As sections slide by, JavaScript checks boundaries and triggers a morphing transition. The vehicle fades and scales down, updates its vector paths, and bounces back up:
- Submarine (complete with spinning propeller) $\rightarrow$ Scuba Diver $\rightarrow$ Soaring Eagle $\rightarrow$ Hot Air Balloon $\rightarrow$ Space Rocket (triggers thruster flame animation when scrolling is active) $\rightarrow$ Floating Astronaut (waves hand).

### 6. Interactive Flashlight Spotlight
In the dark environments (The Ocean Abyss and Deep Space), a full-screen masking overlay hides background assets. The page captures mouse movements and paints a transparent radial spotlight focal point, creating a flashlight searchlight effect.

### 7. Glassmorphic 3D Tilting Telemetry Cards
Informative data panels feature scientific telemetry for each zone. Hovering your cursor over the cards reads its relative container boundaries to compute yaw and pitch offsets, causing the cards to rotate in 3D space (`rotateX`, `rotateY`, and `translateZ`).

---

## 📁 Repository Structure

```
├── media/                     # Project visual showcase screenshots
│   ├── initial_page_load.png
│   ├── scroll_progress.png
│   └── cosmos_view.png
├── index.html                 # DOM Layout markup structure
├── style.css                  # UI Layout styling & CSS variable animations
├── app.js                     # JavaScript logic, sound synthesizers, LERP scroll loop
└── README.md                  # Project documentation & guidelines
```

---

## 🛠️ Local Development & Setup

To run this project locally, simply clone the repository and run a local static file server.

### 1. Clone the repository
```bash
git clone https://github.com/deepbisen-06/interactive-parallax-scrolling-page.git
cd interactive-parallax-scrolling-page
```

### 2. Start a local server
Because Web Audio API synthesizers and certain asset scripts require standard browser CORS policies, the project should be served from a local port.

**Using python (any platform):**
```bash
python -m http.server 8080
```

**Using Node.js (via npx):**
```bash
npx http-server -p 8080
```

### 3. Open in Browser
Navigate to `http://localhost:8080` in your web browser. Enable sound by clicking **SOUND OFF** in the header HUD, and press **LAUNCH** to start the autopilot tour!
