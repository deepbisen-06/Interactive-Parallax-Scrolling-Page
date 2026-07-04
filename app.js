/* ==========================================================================
   ASCENT MAIN LOGIC ENGINE
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
    // ----------------------------------------------------------------------
    // 1. STATE & DOM REFERENCES
    // ----------------------------------------------------------------------
    const canvas = document.getElementById('particle-canvas');
    const ctx = canvas.getContext('2d');
    
    const altimeterNum = document.getElementById('altitude-number');
    const activeZoneLabel = document.getElementById('active-zone-label');
    const sideNavFill = document.getElementById('nav-scroll-fill');
    const sideNavNodes = document.querySelectorAll('.nav-node');
    
    const avatar = document.getElementById('explorer-avatar');
    const avatarIcon = document.getElementById('avatar-icon');
    const avatarThruster = document.getElementById('avatar-thruster');
    
    const spotlight = document.getElementById('cursor-spotlight');
    
    const btnAutopilot = document.getElementById('btn-autopilot');
    const autopilotSpeedInput = document.getElementById('autopilot-speed');
    
    const btnAudio = document.getElementById('btn-audio');
    const eqCanvas = document.getElementById('sound-eq-canvas');
    const eqCtx = eqCanvas.getContext('2d');
    
    const toast = document.getElementById('achievement-toast');
    const toastDesc = document.getElementById('achievement-text');
    const toastIcon = toast.querySelector('.toast-icon');

    // Scroll Physics LERP state
    let targetScrollY = window.scrollY;
    let currentScrollY = window.scrollY;
    let previousScrollY = window.scrollY;
    let velocity = 0;
    let scrollPercent = 0;
    let isScrolling = false;
    let scrollStopTimeout;

    // Autopilot state
    let autopilotActive = false;
    let autopilotSpeed = parseInt(autopilotSpeedInput.value, 10);

    // Audio synthesizer state
    let audioCtx = null;
    let synthRunning = false;
    let masterGainNode = null;
    let abyssRumble = null;
    let sonarInterval = null;
    let forestWind = null;
    let forestWindFilter = null;
    let spaceDrone = null;
    let spaceDroneOscs = [];
    let noiseBufferNode = null;
    let eqAnimationId = null;

    // Morphing Vehicle state
    let activeVehicleZone = 0; // 0 to 5

    // SVG graphics for the vehicle transitions
    const VEHICLE_SVGs = [
        // Zone 0: Abyss (Submarine)
        `<svg class="vehicle-svg active" viewBox="0 0 100 100">
            <path d="M20,50 C20,35 40,35 60,35 C75,35 85,42 85,50 C85,58 75,65 60,65 C40,65 20,65 20,50 Z" fill="var(--color-cyan)" opacity="0.9"/>
            <path d="M50,35 L50,20 L58,20 L58,24" stroke="var(--color-cyan)" stroke-width="4" fill="none" stroke-linecap="round"/>
            <circle cx="58" cy="20" r="3" fill="var(--color-cyan-glow)"/>
            <circle cx="35" cy="50" r="4" fill="#030712"/>
            <circle cx="50" cy="50" r="4" fill="#030712"/>
            <circle cx="65" cy="50" r="4" fill="#030712"/>
            <path d="M18,43 L10,38 L10,62 L18,57 Z" fill="var(--color-cyan-dark)"/>
            <path class="propeller-spin" d="M7,43 L7,57" stroke="var(--color-cyan-glow)" stroke-width="3" stroke-linecap="round"/>
        </svg>`,
        // Zone 1: Reef (Scuba Diver)
        `<svg class="vehicle-svg active" viewBox="0 0 100 100">
            <!-- Scuba Diver body -->
            <ellipse cx="50" cy="35" rx="10" ry="16" fill="var(--color-emerald)" opacity="0.9"/>
            <circle cx="50" cy="15" r="8" fill="#1f2937"/>
            <rect cx="46" cy="12" width="8" height="5" fill="var(--color-cyan)"/>
            <!-- Air Tank -->
            <rect x="35" y="25" width="8" height="22" rx="3" fill="#fff" stroke="#9ca3af" stroke-width="1"/>
            <!-- Flippers flapping -->
            <path d="M46,51 L40,75 L32,82" stroke="var(--color-emerald)" stroke-width="4" stroke-linecap="round" fill="none"/>
            <path d="M54,51 L58,75 L66,82" stroke="var(--color-emerald)" stroke-width="4" stroke-linecap="round" fill="none"/>
            <!-- Arms swimming -->
            <path d="M40,30 C30,30 25,40 22,48" stroke="var(--color-emerald)" stroke-width="3.5" stroke-linecap="round" fill="none"/>
            <path d="M60,30 C70,30 75,40 78,48" stroke="var(--color-emerald)" stroke-width="3.5" stroke-linecap="round" fill="none"/>
        </svg>`,
        // Zone 2: Canopy (Forest Eagle)
        `<svg class="vehicle-svg active" viewBox="0 0 100 100">
            <path class="wing-flap" d="M10,40 Q50,0 90,40" fill="none" stroke="var(--color-emerald)" stroke-width="4" stroke-linecap="round"/>
            <path class="wing-flap-delayed" d="M10,40 Q50,80 90,40" fill="none" stroke="var(--color-emerald-dark)" stroke-width="3" stroke-linecap="round"/>
            <!-- Bird structure -->
            <ellipse cx="50" cy="40" rx="16" ry="8" fill="#78350f"/>
            <circle cx="64" cy="40" r="5" fill="#f59e0b"/>
            <polygon points="68,40 74,36 71,44" fill="#fbbf24"/>
            <polygon points="34,40 26,45 30,35" fill="#78350f"/>
        </svg>`,
        // Zone 3: Clouds (Hot Air Balloon)
        `<svg class="vehicle-svg active" viewBox="0 0 100 100">
            <!-- Balloon -->
            <path d="M50,5 C25,5 15,30 15,48 C15,70 40,85 50,90 C60,85 85,70 85,48 C85,30 75,5 50,5 Z" fill="var(--color-orange)" opacity="0.9"/>
            <path d="M50,5 C38,5 32,30 32,48 C32,70 46,85 50,90" fill="none" stroke="#fff" stroke-width="4"/>
            <path d="M50,5 C62,5 68,30 68,48 C68,70 54,85 50,90" fill="none" stroke="#fff" stroke-width="4"/>
            <!-- Ropes -->
            <line x1="38" y1="84" x2="44" y2="94" stroke="#78350f" stroke-width="1.5"/>
            <line x1="62" y1="84" x2="56" y2="94" stroke="#78350f" stroke-width="1.5"/>
            <!-- Basket -->
            <rect x="43" y="93" width="14" height="7" rx="1.5" fill="#d97706"/>
        </svg>`,
        // Zone 4: Karman Line (High Altitude Rocket)
        `<svg class="vehicle-svg active" viewBox="0 0 100 100">
            <!-- Nose cone -->
            <path d="M50,15 C50,15 63,35 63,55 L37,55 C37,35 50,15 50,15 Z" fill="#fff" stroke="#d1d5db" stroke-width="1.5"/>
            <!-- Fuselage -->
            <rect x="37" y="55" width="26" height="25" fill="#e5e7eb" stroke="#d1d5db" stroke-width="1.5"/>
            <!-- Window -->
            <circle cx="50" cy="45" r="5" fill="var(--color-cyan)" stroke="#9ca3af" stroke-width="1"/>
            <!-- Fin wings -->
            <path d="M37,70 L25,82 L37,80 Z" fill="var(--color-indigo)"/>
            <path d="M63,70 L75,82 L63,80 Z" fill="var(--color-indigo)"/>
            <!-- Base rocket nozzle -->
            <rect x="45" y="80" width="10" height="4" fill="#4b5563"/>
        </svg>`,
        // Zone 5: Cosmos (Astronaut)
        `<svg class="vehicle-svg active" viewBox="0 0 100 100">
            <!-- Suit body -->
            <circle cx="50" cy="30" r="14" fill="#fff" stroke="#d1d5db" stroke-width="1.5"/>
            <rect x="38" y="44" width="24" height="28" rx="6" fill="#fff" stroke="#d1d5db" stroke-width="1.5"/>
            <ellipse cx="50" cy="27" rx="9" ry="6" fill="#1e293b" stroke="var(--color-violet)" stroke-width="1.5"/>
            <ellipse cx="48" cy="25" rx="3" ry="1.5" fill="#fff" opacity="0.6"/>
            <!-- Backpack -->
            <rect x="32" y="44" width="6" height="22" rx="1" fill="#e5e7eb"/>
            <!-- Hand waving -->
            <path class="astronaut-wave" d="M38,50 Q22,35 18,40" stroke="#fff" stroke-width="7" stroke-linecap="round" fill="none"/>
            <path d="M62,50 Q78,56 82,46" stroke="#fff" stroke-width="7" stroke-linecap="round" fill="none"/>
            <!-- Moving legs -->
            <path d="M43,72 Q40,90 35,95" stroke="#fff" stroke-width="7" stroke-linecap="round" fill="none"/>
            <path d="M57,72 Q60,90 65,95" stroke="#fff" stroke-width="7" stroke-linecap="round" fill="none"/>
        </svg>`
    ];

    // Altimeter coordinates milestones
    const MILESTONES = [
        { alt: -10000, name: "The Challenger Abyssal Floor reached!", icon: "⚓", reached: false },
        { alt: -3800, name: "Passed the wreck of the Titanic (-3,800m)", icon: "🚢", reached: false },
        { alt: -200, name: "Entered the Ocean Photonic Light Zone", icon: "🐠", reached: false },
        { alt: 0, name: "Ocean Surface reached (Sea Level)", icon: "🌊", reached: false },
        { alt: 500, name: "Ascended into Redwood Canopy height", icon: "🌲", reached: false },
        { alt: 8848, name: "Summit of Mount Everest cleared (+8,848m)", icon: "🏔️", reached: false },
        { alt: 37000, name: "Passed peak altitude of Weather Balloons", icon: "🎈", reached: false },
        { alt: 100000, name: "Crossed the Karman Line! Welcome to Space!", icon: "🚀", reached: false },
        { alt: 400000, name: "Orbit of the International Space Station", icon: "🛰️", reached: false }
    ];

    // ----------------------------------------------------------------------
    // 2. PARALLAX CORE RENDER LOOP
    // ----------------------------------------------------------------------
    function initScrollEngine() {
        // Track raw scroll events
        window.addEventListener('scroll', () => {
            if (!autopilotActive) {
                targetScrollY = window.scrollY;
            }
            isScrolling = true;
            avatarThruster.classList.add('firing');
            
            // Clear scroll stop timeout
            clearTimeout(scrollStopTimeout);
            scrollStopTimeout = setTimeout(() => {
                isScrolling = false;
                avatarThruster.classList.remove('firing');
            }, 150);
        });

        // Run linear interpolation tick loop
        function tick() {
            // Apply LERP scrolling physics
            if (autopilotActive) {
                const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
                targetScrollY = Math.min(targetScrollY + autopilotSpeed, maxScroll);
                window.scrollTo(0, targetScrollY);
                if (targetScrollY >= maxScroll) {
                    toggleAutopilot(false);
                }
            }

            // Smooth scroll coordinate calculation
            currentScrollY += (targetScrollY - currentScrollY) * 0.12;
            velocity = currentScrollY - previousScrollY;
            previousScrollY = currentScrollY;

            // Apply warp velocity effects
            const absVelocity = Math.abs(velocity);
            const warpY = 1 + Math.min(absVelocity * 0.012, 0.25);
            const warpX = 1 - Math.min(absVelocity * 0.005, 0.1);
            document.documentElement.style.setProperty('--scroll-velocity', absVelocity);
            document.documentElement.style.setProperty('--warp-scale', warpY);
            
            // Apply slight rotation tilt to explorer based on scrolling direction
            if (absVelocity > 0.5) {
                let tiltAngle = velocity * 0.4; // Tilt angle based on speed
                // Max tilt bounds
                tiltAngle = Math.max(Math.min(tiltAngle, 12), -12);
                avatar.style.transform = `translate(-50%, -50%) rotate(${tiltAngle}deg) scale(${warpX}, ${warpY})`;
            } else {
                avatar.style.transform = 'translate(-50%, -50%) rotate(0deg) scale(1)';
            }

            // Process current layout height details
            const totalHeight = document.documentElement.scrollHeight - window.innerHeight;
            scrollPercent = totalHeight > 0 ? currentScrollY / totalHeight : 0;

            // Altimeter scale: maps scrollPercent [0, 1] to altitude [-10000, 500000]
            const minAlt = -10000;
            const maxAlt = 500000;
            const currentAltitude = Math.round(minAlt + scrollPercent * (maxAlt - minAlt));
            
            // Format number with commas
            altimeterNum.textContent = currentAltitude.toLocaleString();

            // Check achievements
            checkMilestones(currentAltitude);

            // Side nav tracker update
            sideNavFill.style.height = `${scrollPercent * 100}%`;

            // Process layout transformations for parallax layers inside viewport
            updateParallaxLayers();

            requestAnimationFrame(tick);
        }

        requestAnimationFrame(tick);
    }

    // Process parallax layers using scroll offsets
    function updateParallaxLayers() {
        const sections = document.querySelectorAll('.zone-section');
        const viewHeight = window.innerHeight;

        sections.forEach((section, index) => {
            const rect = section.getBoundingClientRect();
            const top = rect.top;
            const height = rect.height;

            // Is the section visible or nearby?
            if (top < viewHeight && top + height > 0) {
                // Compute scroll fraction specifically for this section:
                // 0 means section is just entering bottom of screen
                // 1 means section is leaving top of screen
                const sectionProgress = (viewHeight - top) / (viewHeight + height);
                const scrollOffset = top; // relative to viewport

                // Highlight side nav marker when active
                if (top < viewHeight / 2 && top + height > viewHeight / 2) {
                    updateActiveHUDZone(index, section.id);
                }

                // Update cards reveal
                const revealCard = section.querySelector('.scroll-reveal');
                if (revealCard && top < viewHeight * 0.7) {
                    revealCard.classList.add('revealed');
                }

                // Transform children layers
                const layers = section.querySelectorAll('.parallax-layer');
                layers.forEach(layer => {
                    const speed = parseFloat(layer.getAttribute('data-speed')) || 0.5;
                    // Compute travel offset: background moves slower, foreground moves faster
                    const yOffset = scrollOffset * (1 - speed) * 0.45;
                    layer.style.setProperty('--parallax-offset', `${yOffset}px`);
                });
            }
        });
    }

    // ----------------------------------------------------------------------
    // 3. TELEMETRY & ZONE MANAGEMENT
    // ----------------------------------------------------------------------
    const ZONE_NAMES = [
        "THE OCEAN ABYSS",
        "THE SUNLIT REEF",
        "THE REDWOOD CANOPY",
        "THE TROPOSPHERE",
        "THE KARMAN LINE",
        "THE COSMOS"
    ];

    function updateActiveHUDZone(index, zoneId) {
        // Update Altimeter label text
        activeZoneLabel.textContent = ZONE_NAMES[index];
        
        // Highlight active side navigation dot
        sideNavNodes.forEach(node => {
            if (node.getAttribute('data-target') === zoneId) {
                node.classList.add('active');
            } else {
                node.classList.remove('active');
            }
        });

        // Set color theme of HUD Altimeter panel border based on active section
        const altPanel = document.querySelector('.altimeter-panel');
        const altColors = [
            'var(--color-cyan)',
            'var(--color-emerald)',
            'var(--color-emerald)',
            'var(--color-orange)',
            'var(--color-indigo)',
            'var(--color-violet)'
        ];
        altPanel.style.borderColor = altColors[index];
        activeZoneLabel.style.color = altColors[index];

        // Trigger explorer vehicle morphing if changed
        if (activeVehicleZone !== index) {
            morphVehicle(index);
        }

        // Adjust ambient lighting constraints in dark regions
        // Spotlight mask is only active in Abyss (index 0) and Cosmos (index 5)
        if (index === 0 || index === 5) {
            spotlight.style.opacity = '1';
            document.documentElement.style.setProperty('--ambient-light', '0.15');
        } else {
            spotlight.style.opacity = '0';
            document.documentElement.style.setProperty('--ambient-light', '1');
        }

        // Adjust synthesized audio channel mixes
        updateAudioSynthMix(index);
    }

    // Morph the explorer avatar with scale transition
    function morphVehicle(newZoneIndex) {
        activeVehicleZone = newZoneIndex;

        // Animate scale down
        avatarIcon.style.opacity = '0';
        avatarIcon.style.transform = 'scale(0.3) rotate(-20deg)';

        setTimeout(() => {
            // Update SVG
            avatarIcon.innerHTML = VEHICLE_SVGs[newZoneIndex];
            
            // Re-apply propeller animations if it's the sub
            if (newZoneIndex === 0) {
                const propeller = avatarIcon.querySelector('.propeller-spin');
                if (propeller) propeller.style.animation = 'spin 0.2s linear infinite';
            }

            // Animate scale back up
            avatarIcon.style.opacity = '1';
            avatarIcon.style.transform = 'scale(1) rotate(0deg)';
        }, 300);
    }

    // ----------------------------------------------------------------------
    // 4. CANVAS DYNAMIC PARTICLE SYSTEM
    // ----------------------------------------------------------------------
    let particles = [];
    const MAX_PARTICLES = 65;

    class Particle {
        constructor() {
            this.reset();
        }

        reset(fromBottom = false) {
            this.x = Math.random() * canvas.width;
            // Spawn at bottom/top/random depending on active scroll movement
            if (fromBottom) {
                this.y = canvas.height + 20;
            } else {
                this.y = Math.random() * canvas.height;
            }
            
            this.size = Math.random() * 4 + 1;
            this.speedY = 0;
            this.speedX = 0;
            this.alpha = Math.random() * 0.5 + 0.1;
            this.color = '';
            this.type = 'bubble'; // bubble, leaf, lightRay, spaceStar, solarWind
            this.angle = Math.random() * Math.PI * 2;
            this.spinSpeed = Math.random() * 0.05 - 0.025;
            
            this.initTypeProperties();
        }

        initTypeProperties() {
            // Determine particle profile by mapping current scroll height
            if (scrollPercent < 0.17) {
                // Abyss: Bubbles rising up quickly
                this.type = 'bubble';
                this.size = Math.random() * 4 + 2;
                this.speedY = -(Math.random() * 2 + 1);
                this.speedX = Math.random() * 0.6 - 0.3;
                this.color = `rgba(34, 211, 238, ${this.alpha})`;
            } else if (scrollPercent < 0.33) {
                // Reef: Blue/Green water specs
                this.type = 'waterSpec';
                this.size = Math.random() * 3 + 1;
                this.speedY = -(Math.random() * 0.8 + 0.2);
                this.speedX = Math.random() * 0.4 - 0.2;
                this.color = `rgba(16, 185, 129, ${this.alpha * 0.8})`;
            } else if (scrollPercent < 0.5) {
                // Canopy: Green leaves drifting down, yellow fireflies
                if (Math.random() > 0.4) {
                    this.type = 'leaf';
                    this.size = Math.random() * 5 + 3;
                    this.speedY = Math.random() * 0.6 + 0.4;
                    this.speedX = Math.random() * 1 - 0.5;
                    this.color = Math.random() > 0.5 ? '#10b981' : '#047857';
                } else {
                    this.type = 'firefly';
                    this.size = Math.random() * 3 + 1;
                    this.speedY = Math.random() * 0.4 - 0.2;
                    this.speedX = Math.random() * 0.8 - 0.4;
                    this.color = '#fbbf24';
                }
            } else if (scrollPercent < 0.66) {
                // Clouds: White mist clouds passing horizontally
                this.type = 'cloudSpec';
                this.size = Math.random() * 15 + 10;
                this.speedY = Math.random() * 0.2 - 0.1;
                this.speedX = -(Math.random() * 1.5 + 0.5);
                this.color = `rgba(255, 255, 255, ${this.alpha * 0.4})`;
            } else if (scrollPercent < 0.83) {
                // Karman Line: Glowing stardust particles falling slowly
                this.type = 'stardust';
                this.size = Math.random() * 3 + 1;
                this.speedY = Math.random() * 0.3 + 0.1;
                this.speedX = Math.random() * 0.4 - 0.2;
                this.color = `rgba(14, 165, 233, ${this.alpha})`;
            } else {
                // Cosmos: Twinkling stardust/stars drifting outwards
                this.type = 'spaceStar';
                this.size = Math.random() * 2 + 0.5;
                this.speedY = Math.random() * 0.2 + 0.05;
                this.speedX = Math.random() * 0.2 - 0.1;
                this.color = `rgba(255, 255, 255, ${Math.random() * 0.8 + 0.2})`;
            }
        }

        update() {
            // Apply velocity physics
            this.y += this.speedY;
            this.x += this.speedX;

            // Apply scroll-warp velocity bias to particles to look speeded up
            const absVelocity = Math.abs(velocity);
            if (absVelocity > 0.5) {
                // If ascending, particles should fly downwards faster
                if (velocity > 0) {
                    this.y += absVelocity * 0.5 * (this.type === 'spaceStar' || this.type === 'cloudSpec' ? 1.5 : 1);
                } else {
                    // If descending, particles fly upwards
                    this.y -= absVelocity * 0.5 * (this.type === 'spaceStar' || this.type === 'cloudSpec' ? 1.5 : 1);
                }
            }

            // Custom type behavior animations
            if (this.type === 'leaf') {
                this.angle += this.spinSpeed;
                this.x += Math.sin(this.angle) * 0.3; // sway
            } else if (this.type === 'firefly') {
                this.angle += 0.05;
                this.alpha = Math.max(0.1, Math.min(1, this.alpha + Math.sin(this.angle) * 0.05));
            } else if (this.type === 'bubble') {
                this.x += Math.sin(this.angle) * 0.25;
                this.angle += 0.02;
            }

            // Check boundary collisions to recycle
            if (this.y < -20 || this.y > canvas.height + 20 || this.x < -20 || this.x > canvas.width + 20) {
                // If scrolling rapidly down (ascending in alt), reset at the bottom of the viewport
                const scrollingFast = Math.abs(velocity) > 2;
                this.reset(scrollingFast && velocity > 0);
            }
        }

        draw() {
            ctx.beginPath();
            
            if (this.type === 'leaf') {
                // Draw leaf path shape
                ctx.save();
                ctx.translate(this.x, this.y);
                ctx.rotate(this.angle);
                ctx.fillStyle = this.color;
                ctx.globalAlpha = this.alpha;
                ctx.ellipse(0, 0, this.size, this.size / 2, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            } else if (this.type === 'firefly' || this.type === 'stardust') {
                // Draw circular glow particle
                const gradient = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.size * 2);
                gradient.addColorStop(0, this.color);
                gradient.addColorStop(1, 'transparent');
                ctx.fillStyle = gradient;
                ctx.globalAlpha = this.alpha;
                ctx.arc(this.x, this.y, this.size * 2, 0, Math.PI * 2);
                ctx.fill();
            } else {
                // Standard circle draw
                ctx.fillStyle = this.color;
                ctx.globalAlpha = this.alpha;
                ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
                ctx.fill();
            }
        }
    }

    function initCanvasParticles() {
        function handleResize() {
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
            // Re-generate particles
            particles = [];
            for (let i = 0; i < MAX_PARTICLES; i++) {
                particles.push(new Particle());
            }
        }
        
        window.addEventListener('resize', handleResize);
        handleResize();

        // Canvas render loop
        function render() {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            
            // Draw background atmospheric dark tint on dark sections
            if (activeVehicleZone === 0 || activeVehicleZone === 5) {
                ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
                ctx.fillRect(0, 0, canvas.width, canvas.height);
            }

            particles.forEach(p => {
                p.update();
                p.draw();
            });

            requestAnimationFrame(render);
        }
        requestAnimationFrame(render);
    }

    // ----------------------------------------------------------------------
    // 5. INTERACTIVE MOUSE SPOTLIGHT (FLASHLIGHT EFFECT)
    // ----------------------------------------------------------------------
    window.addEventListener('mousemove', (e) => {
        const x = e.clientX;
        const y = e.clientY;
        
        // Pass mouse coords as CSS variables for card rotation and parallax
        document.documentElement.style.setProperty('--mouse-x', (x / window.innerWidth) - 0.5);
        document.documentElement.style.setProperty('--mouse-y', (y / window.innerHeight) - 0.5);

        // Update radial spotlight gradient focus
        if (activeVehicleZone === 0 || activeVehicleZone === 5) {
            spotlight.style.background = `radial-gradient(circle 200px at ${x}px ${y}px, rgba(0, 0, 0, 0) 0%, rgba(3, 7, 18, 0.95) 100%)`;
        }
    });

    // ----------------------------------------------------------------------
    // 6. GLASS CARD 3D TILT EFFECT
    // ----------------------------------------------------------------------
    const glassCards = document.querySelectorAll('.glass-card');
    glassCards.forEach(card => {
        card.addEventListener('mousemove', (e) => {
            const rect = card.getBoundingClientRect();
            const x = e.clientX - rect.left; // x position within element
            const y = e.clientY - rect.top;  // y position within element
            
            const centerX = rect.width / 2;
            const centerY = rect.height / 2;
            
            const rotateY = ((x - centerX) / centerX) * 15; // Max 15 deg
            const rotateX = -((y - centerY) / centerY) * 15; // Max 15 deg
            
            card.style.transform = `rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateZ(10px)`;
        });

        card.addEventListener('mouseleave', () => {
            card.style.transform = 'rotateX(0deg) rotateY(0deg) translateZ(0)';
        });
    });

    // ----------------------------------------------------------------------
    // 7. AMBIENT AUDIO SYNTHESIZER (WEB AUDIO API)
    // ----------------------------------------------------------------------
    function createNoiseBuffer() {
        const bufferSize = audioCtx.sampleRate * 2; // 2 seconds
        const noiseBuffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
        const output = noiseBuffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            output[i] = Math.random() * 2 - 1;
        }
        return noiseBuffer;
    }

    function initAudioSynth() {
        if (audioCtx) return;
        
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        masterGainNode = audioCtx.createGain();
        masterGainNode.gain.setValueAtTime(0.3, audioCtx.currentTime);
        masterGainNode.connect(audioCtx.destination);

        // 1. ABYSS SYNTH: Low-frequency rumble + ping
        // Low low drone
        abyssRumble = audioCtx.createOscillator();
        abyssRumble.type = 'sine';
        abyssRumble.frequency.setValueAtTime(60, audioCtx.currentTime);
        
        const abyssFilter = audioCtx.createBiquadFilter();
        abyssFilter.type = 'lowpass';
        abyssFilter.frequency.setValueAtTime(80, audioCtx.currentTime);
        
        const abyssGain = audioCtx.createGain();
        abyssGain.gain.setValueAtTime(0, audioCtx.currentTime); // Starts silent, crossfaded by scroll
        
        abyssRumble.connect(abyssFilter);
        abyssFilter.connect(abyssGain);
        abyssGain.connect(masterGainNode);
        abyssRumble.start();

        // Periodic Sonar ping synth sound
        sonarInterval = setInterval(() => {
            // Sonar is only heard when user is near bottom zones
            if (activeVehicleZone > 1 || !synthRunning) return;

            const pingOsc = audioCtx.createOscillator();
            const pingGain = audioCtx.createGain();
            const pingFilter = audioCtx.createBiquadFilter();
            
            pingOsc.type = 'sine';
            // Scale frequency based on zone (lower depth = lower pitch sonar)
            const freq = activeVehicleZone === 0 ? 680 : 880;
            pingOsc.frequency.setValueAtTime(freq, audioCtx.currentTime);
            
            pingFilter.type = 'bandpass';
            pingFilter.frequency.setValueAtTime(freq, audioCtx.currentTime);
            pingFilter.Q.setValueAtTime(10, audioCtx.currentTime);

            // Scale volume based on depth
            const volume = activeVehicleZone === 0 ? 0.35 : 0.15;
            pingGain.gain.setValueAtTime(volume, audioCtx.currentTime);
            pingGain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 2.5);

            pingOsc.connect(pingFilter);
            pingFilter.connect(pingGain);
            pingGain.connect(masterGainNode);
            
            pingOsc.start();
            pingOsc.stop(audioCtx.currentTime + 3.0);
        }, 5500);

        // 2. FOREST WIND SYNTH: Noise generator with sweep filter
        const noiseBuffer = createNoiseBuffer();
        noiseBufferNode = audioCtx.createBufferSource();
        noiseBufferNode.buffer = noiseBuffer;
        noiseBufferNode.loop = true;

        forestWindFilter = audioCtx.createBiquadFilter();
        forestWindFilter.type = 'bandpass';
        forestWindFilter.frequency.setValueAtTime(350, audioCtx.currentTime);
        forestWindFilter.Q.setValueAtTime(2.0, audioCtx.currentTime);

        const forestWindGain = audioCtx.createGain();
        forestWindGain.gain.setValueAtTime(0, audioCtx.currentTime);

        noiseBufferNode.connect(forestWindFilter);
        forestWindFilter.connect(forestWindGain);
        forestWindGain.connect(masterGainNode);
        noiseBufferNode.start();

        // 3. SPACE COSMIC DRONE: Detuned harmonic oscillators
        const spaceGain = audioCtx.createGain();
        spaceGain.gain.setValueAtTime(0, audioCtx.currentTime);

        const spaceBaseFreqs = [55, 110, 165, 220];
        spaceBaseFreqs.forEach((freq) => {
            const osc = audioCtx.createOscillator();
            osc.type = 'triangle';
            // Slightly detune to create thick chorus chorus drone
            osc.frequency.setValueAtTime(freq + (Math.random() * 1.5 - 0.75), audioCtx.currentTime);
            
            const oscGain = audioCtx.createGain();
            oscGain.gain.setValueAtTime(0.12, audioCtx.currentTime);
            
            osc.connect(oscGain);
            oscGain.connect(spaceGain);
            osc.start();
            
            spaceDroneOscs.push(osc);
        });

        const spaceFilter = audioCtx.createBiquadFilter();
        spaceFilter.type = 'lowpass';
        spaceFilter.frequency.setValueAtTime(140, audioCtx.currentTime);
        spaceFilter.Q.setValueAtTime(1, audioCtx.currentTime);

        spaceGain.connect(spaceFilter);
        spaceFilter.connect(masterGainNode);

        // Save node references
        abyssRumble.gainRef = abyssGain;
        forestWind = forestWindGain;
        spaceDrone = spaceGain;

        // Start visual EQ renderer
        runAudioEQVisualizer();
        
        // Trigger initial mix
        updateAudioSynthMix(activeVehicleZone);
    }

    // Cross-fade synth volumes depending on active zone coordinate index
    function updateAudioSynthMix(zoneIndex) {
        if (!audioCtx) return;
        const t = audioCtx.currentTime + 1.0; // 1-second transition sweep

        // Abyss (0) & Reef (1) -> Abyss Rumble active
        const abyssVol = zoneIndex <= 1 ? (zoneIndex === 0 ? 0.3 : 0.1) : 0;
        // Canopy (2) & Clouds (3) -> Wind sweeps active
        const windVol = zoneIndex === 2 || zoneIndex === 3 ? (zoneIndex === 3 ? 0.25 : 0.15) : 0;
        // Karman (4) & Cosmos (5) -> Deep Space Triangle drone active
        const spaceVol = zoneIndex >= 4 ? (zoneIndex === 5 ? 0.28 : 0.12) : 0;

        abyssRumble.gainRef.gain.linearRampToValueAtTime(abyssVol, t);
        forestWind.gain.linearRampToValueAtTime(windVol, t);
        spaceDrone.gain.linearRampToValueAtTime(spaceVol, t);
    }

    // Modulate wind sweep resonance frequency when scrolling speed peaks
    window.addEventListener('scroll', () => {
        if (!audioCtx || !synthRunning) return;
        const absVel = Math.min(Math.abs(velocity), 15);
        if (forestWindFilter) {
            // Modulate filter frequency based on scroll velocity (wind gust)
            const targetFreq = 300 + (absVel * 45);
            forestWindFilter.frequency.setTargetAtTime(targetFreq, audioCtx.currentTime, 0.2);
        }
    });

    // Toggle master Audio status
    function toggleAudio() {
        if (!audioCtx) {
            initAudioSynth();
        }

        if (audioCtx.state === 'suspended') {
            audioCtx.resume();
        }

        if (synthRunning) {
            // Mute
            masterGainNode.gain.setTargetAtTime(0, audioCtx.currentTime, 0.15);
            btnAudio.classList.add('muted');
            btnAudio.querySelector('span').textContent = "SOUND OFF";
            btnAudio.querySelector('svg').innerHTML = `<path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM19 12c0 3.28-2.16 6.03-5.14 7v2.06c4.1-.92 7.14-4.54 7.14-8.87S17.94 3.88 13.86 3v2.06c2.98.97 5.14 3.72 5.14 6.94zM3 9v6h4l5 5V4L7 9H3z"/>`;
            synthRunning = false;
        } else {
            // Unmute
            masterGainNode.gain.setTargetAtTime(0.35, audioCtx.currentTime, 0.25);
            btnAudio.classList.remove('muted');
            btnAudio.querySelector('span').textContent = "SOUND ON";
            btnAudio.querySelector('svg').innerHTML = `<path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z"/>`;
            synthRunning = true;
        }
    }

    btnAudio.addEventListener('click', toggleAudio);

    // Dynamic moving EQ bar chart visualizer
    function runAudioEQVisualizer() {
        const barCount = 7;
        const bars = Array(barCount).fill(0).map(() => Math.random() * 10 + 2);

        function drawEQ() {
            eqCtx.clearRect(0, 0, eqCanvas.width, eqCanvas.height);
            
            for (let i = 0; i < barCount; i++) {
                // If sound is running, animate height randomly
                if (synthRunning) {
                    const velocityFactor = 1 + Math.min(Math.abs(velocity) * 0.15, 2.5);
                    const targetHeight = Math.random() * (eqCanvas.height - 2) * (0.4 + (activeVehicleZone * 0.1)) * velocityFactor;
                    bars[i] += (targetHeight - bars[i]) * 0.25;
                } else {
                    bars[i] += (1 - bars[i]) * 0.15; // Smooth drop to zero flatline
                }

                // Choose visual color based on active zone
                const colors = ['#22d3ee', '#10b981', '#10b981', '#f97316', '#6366f1', '#8b5cf6'];
                eqCtx.fillStyle = colors[activeVehicleZone];

                const w = 5;
                const gap = 3;
                const x = i * (w + gap) + 4;
                const y = eqCanvas.height - bars[i];
                eqCtx.fillRect(x, y, w, bars[i]);
            }
            eqAnimationId = requestAnimationFrame(drawEQ);
        }
        drawEQ();
    }

    // ----------------------------------------------------------------------
    // 8. AUTOPILOT NAVIGATION ENGINE
    // ----------------------------------------------------------------------
    function toggleAutopilot(forceState = null) {
        autopilotActive = forceState !== null ? forceState : !autopilotActive;

        if (autopilotActive) {
            btnAutopilot.classList.add('active');
            btnAutopilot.querySelector('span').textContent = "NAV ACTIVE";
            btnAutopilot.querySelector('svg').innerHTML = `<path d="M6 19h12v-2H6v2zM6 5v2h12V5H6zm0 7h12v-2H6v2z"/>`;
            // Trigger thrusters
            avatarThruster.classList.add('firing');
        } else {
            btnAutopilot.classList.remove('active');
            btnAutopilot.querySelector('span').textContent = "LAUNCH";
            btnAutopilot.querySelector('svg').innerHTML = `<path d="M8 5v14l11-7z"/>`;
            avatarThruster.classList.remove('firing');
        }
    }

    btnAutopilot.addEventListener('click', () => {
        toggleAutopilot();
    });

    autopilotSpeedInput.addEventListener('input', (e) => {
        autopilotSpeed = parseInt(e.target.value, 10);
    });

    // Disable autopilot if user manually intervenes with wheel
    window.addEventListener('wheel', () => {
        if (autopilotActive) toggleAutopilot(false);
    }, { passive: true });

    window.addEventListener('touchstart', () => {
        if (autopilotActive) toggleAutopilot(false);
    }, { passive: true });

    // ----------------------------------------------------------------------
    // 9. NARRATIVE MILESTONES & ACHIEVEMENTS TOAST
    // ----------------------------------------------------------------------
    let activeToastTimeout;

    function checkMilestones(altitude) {
        MILESTONES.forEach((m) => {
            // Trigger threshold check
            // Check if user is within 100 meters of alt node (or crossed it)
            if (!m.reached) {
                // If scrolling downwards (positive coordinates change) or upwards, cross check
                // Ocean levels have a negative/positive transition boundary
                const crossed = (altitude >= m.alt && altitude - m.alt < 5000);
                if (crossed && isScrolling) {
                    triggerAchievement(m);
                }
            }
        });
    }

    function triggerAchievement(milestone) {
        milestone.reached = true;
        
        toastIcon.textContent = milestone.icon;
        toastDesc.textContent = milestone.name;
        toast.classList.add('show');

        // Play brief high-pitch chirp sound if synth is active
        if (audioCtx && synthRunning) {
            const chirp = audioCtx.createOscillator();
            const chirpGain = audioCtx.createGain();
            chirp.type = 'sine';
            chirp.frequency.setValueAtTime(1200, audioCtx.currentTime);
            chirp.frequency.exponentialRampToValueAtTime(2400, audioCtx.currentTime + 0.15);
            
            chirpGain.gain.setValueAtTime(0.08, audioCtx.currentTime);
            chirpGain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.35);
            
            chirp.connect(chirpGain);
            chirpGain.connect(masterGainNode);
            chirp.start();
            chirp.stop(audioCtx.currentTime + 0.4);
        }

        clearTimeout(activeToastTimeout);
        activeToastTimeout = setTimeout(() => {
            toast.classList.remove('show');
        }, 3600);
    }

    // ----------------------------------------------------------------------
    // 10. TIMELINE NAV DOT CLICKS
    // ----------------------------------------------------------------------
    sideNavNodes.forEach(node => {
        node.addEventListener('click', (e) => {
            e.preventDefault();
            const targetId = node.getAttribute('data-target');
            const targetSection = document.getElementById(targetId);
            
            if (targetSection) {
                // Terminate active autopilot when manually warping
                toggleAutopilot(false);

                // Smooth scroll directly to section element position
                const targetY = targetSection.offsetTop;
                targetScrollY = targetY;
                
                window.scrollTo({
                    top: targetY,
                    behavior: 'smooth'
                });
            }
        });
    });

    // ----------------------------------------------------------------------
    // 11. INTERACTIVE ELEMENT REACTIONS (CLICK SVG CREATURES)
    // ----------------------------------------------------------------------
    window.triggerCreatureReaction = function(element) {
        // Apply physically squash reaction
        element.style.transform = 'scale(0.7) rotate(15deg)';
        
        // Spawn temporary localized bubble rings or sparkles in canvas
        const rect = element.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;

        for (let i = 0; i < 8; i++) {
            const p = new Particle();
            p.x = centerX + (Math.random() * 20 - 10);
            p.y = centerY + (Math.random() * 20 - 10);
            p.speedY = (Math.random() * 4 - 2);
            p.speedX = (Math.random() * 4 - 2);
            p.alpha = 1.0;
            p.size = Math.random() * 3 + 2;
            
            if (scrollPercent < 0.33) {
                p.color = '#22d3ee';
                p.type = 'bubble';
            } else if (scrollPercent < 0.5) {
                p.color = '#fbbf24';
                p.type = 'firefly';
            } else {
                p.color = '#e5e7eb';
                p.type = 'stardust';
            }
            particles.push(p);
            // Cap particles
            if (particles.length > MAX_PARTICLES + 15) {
                particles.shift();
            }
        }

        // Trigger synth chirp reaction
        if (audioCtx && synthRunning) {
            const reactionOsc = audioCtx.createOscillator();
            const reactionGain = audioCtx.createGain();
            reactionOsc.type = 'triangle';
            
            const startPitch = 300 + Math.random() * 600;
            reactionOsc.frequency.setValueAtTime(startPitch, audioCtx.currentTime);
            reactionOsc.frequency.exponentialRampToValueAtTime(startPitch * 1.5, audioCtx.currentTime + 0.25);
            
            reactionGain.gain.setValueAtTime(0.08, audioCtx.currentTime);
            reactionGain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.3);
            
            reactionOsc.connect(reactionGain);
            reactionGain.connect(masterGainNode);
            reactionOsc.start();
            reactionOsc.stop(audioCtx.currentTime + 0.35);
        }

        setTimeout(() => {
            element.style.transform = 'scale(1.0) rotate(0deg)';
        }, 300);
    };

    // ----------------------------------------------------------------------
    // 12. INITIALIZATION
    // ----------------------------------------------------------------------
    initScrollEngine();
    initCanvasParticles();
});
