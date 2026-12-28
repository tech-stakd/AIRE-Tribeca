import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowDown, ArrowRight, ChevronDown, ChevronUp, MapPin, Phone, Clock, Eye } from 'lucide-react';
import { GENERATED_IMAGES, THERMAL_CHAMBERS, TreatmentItem, VERIFIED_BUSINESS } from '../data/businessData';
import { createSpaScene, SpaSceneHandle } from '../three/spaSceneBuilder';

gsap.registerPlugin(ScrollTrigger);

interface SpaScrollExperienceProps {
  treatments: TreatmentItem[];
  reducedMotion: boolean;
  onToggleReducedMotion: () => void;
  onNavigate: (path: string) => void;
}

const SCENE_CHAPTERS = [
  { id: 1, label: 'Entrance', title: '1883 Tribeca Sanctuary' },
  { id: 2, label: 'Architecture', title: 'Enter the Wellness Space' },
  { id: 3, label: 'Experiences', title: 'Treatment Discovery' },
  { id: 4, label: 'Sensory', title: 'Water, Candlelight & Steam' },
  { id: 5, label: 'Reserve', title: 'Begin Your Immersion' },
];

function detectWebGLSupport(): { supported: boolean; isSoftwareGl: boolean } {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return { supported: false, isSoftwareGl: true };
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    const isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return { supported: true, isSoftwareGl };
  } catch {
    return { supported: false, isSoftwareGl: true };
  }
}

export const SpaScrollExperience: React.FC<SpaScrollExperienceProps> = ({
  treatments,
  reducedMotion,
  onToggleReducedMotion,
  onNavigate,
}) => {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const canvasMountRef = useRef<HTMLDivElement>(null);
  const sceneHandleRef = useRef<SpaSceneHandle | null>(null);

  // Mutable refs so React state updates never tear down WebGL
  const scrollProgressRef = useRef(0);
  const pointerRef = useRef({ x: 0, y: 0 });
  const reducedMotionRef = useRef(reducedMotion);
  reducedMotionRef.current = reducedMotion;

  const [activeScene, setActiveScene] = useState(1);
  const [webglAvailable, setWebglAvailable] = useState(true);
  const [selectedChamberId, setSelectedChamberId] = useState('tepidarium');
  const [dockCollapsed, setDockCollapsed] = useState(false);

  const featuredTreatments = treatments.filter((t) => t.active && t.featured).slice(0, 3);
  const activeChamber = THERMAL_CHAMBERS.find((c) => c.id === selectedChamberId) || THERMAL_CHAMBERS[1];

  // Mount Three.js WebGLRenderer once inside isolated ref container
  useEffect(() => {
    const mountEl = canvasMountRef.current;
    if (!mountEl) return;

    const { supported, isSoftwareGl } = detectWebGLSupport();
    if (!supported) {
      setWebglAvailable(false);
      return;
    }

    const isMobile = window.innerWidth < 768;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl && !isMobile,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglAvailable(false);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.28;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, isMobile ? 1.5 : 2));
    renderer.setSize(mountEl.clientWidth || window.innerWidth, mountEl.clientHeight || window.innerHeight);
    renderer.shadowMap.enabled = !isSoftwareGl && !isMobile;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    mountEl.innerHTML = '';
    mountEl.appendChild(renderer.domElement);

    const spaScene = createSpaScene(renderer, isSoftwareGl, isMobile);
    sceneHandleRef.current = spaScene;

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglAvailable(false);
    };
    const handleContextRestored = () => {
      setWebglAvailable(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const handleResize = () => {
      if (!mountEl) return;
      const w = mountEl.clientWidth || window.innerWidth;
      const h = mountEl.clientHeight || window.innerHeight;
      spaScene.camera.aspect = w / h;
      spaScene.camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderer.render(spaScene.scene, spaScene.camera);
    };
    window.addEventListener('resize', handleResize);

    const handlePointerMove = (e: PointerEvent) => {
      pointerRef.current.x = (e.clientX / window.innerWidth - 0.5) * 2;
      pointerRef.current.y = -(e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener('pointermove', handlePointerMove, { passive: true });

    // Software-WebGL-safe frame pacing using fenceSync + afterDraw (never starves CPU)
    let disposed = false;
    let frameId = 0;
    let lastTime = performance.now();
    const startTime = lastTime;

    function afterDraw(cb: () => void) {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 8);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 85);
          }
        };
        frameId = window.setTimeout(poll, 8);
      } else {
        frameId = window.setTimeout(cb, 95);
      }
    }

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const dt = (now - lastTime) / 1000;
      const elapsed = (now - startTime) / 1000;
      lastTime = now;

      spaScene.update(
        elapsed,
        scrollProgressRef.current,
        pointerRef.current.x,
        pointerRef.current.y,
        dt,
        reducedMotionRef.current
      );
      renderer.render(spaScene.scene, spaScene.camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      spaScene.dispose();
      renderer.dispose();
      if (mountEl.contains(renderer.domElement)) {
        mountEl.removeChild(renderer.domElement);
      }
      sceneHandleRef.current = null;
    };
  }, []);

  // GSAP ScrollTrigger scrubbed 5-scene timeline (supports smooth forward & reverse scrolling)
  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: container,
        start: 'top top',
        end: 'bottom bottom',
        scrub: reducedMotion ? false : 0.6,
        onUpdate: (self) => {
          const p = self.progress;
          scrollProgressRef.current = p;

          let nextScene = 1;
          if (p >= 0.8) nextScene = 5;
          else if (p >= 0.6) nextScene = 4;
          else if (p >= 0.38) nextScene = 3;
          else if (p >= 0.16) nextScene = 2;
          else nextScene = 1;

          setActiveScene((prev) => (prev !== nextScene ? nextScene : prev));
        },
      });
    }, container);

    return () => {
      ctx.revert();
    };
  }, [reducedMotion]);

  const handleSelectChamber = (chamberId: string) => {
    setSelectedChamberId(chamberId);
    sceneHandleRef.current?.setChamberMood(chamberId);
  };

  const scrollToChapter = (chapterIndex: number) => {
    const container = scrollContainerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const containerTop = window.scrollY + rect.top;
    const scrollableHeight = Math.max(1, container.offsetHeight - window.innerHeight);
    const targetProgress = chapterIndex / (SCENE_CHAPTERS.length - 1);
    const targetY = containerTop + scrollableHeight * targetProgress;
    window.scrollTo({
      top: targetY,
      behavior: reducedMotion ? 'auto' : 'smooth',
    });
  };

  return (
    <section
      ref={scrollContainerRef}
      aria-label="Interactive 3D Thermal Sanctuary Tour"
      data-testid="spa-3d-story"
      data-active-scene={activeScene}
      className="relative w-full h-[500vh] bg-[#141210]"
    >
      {/* Sticky full-viewport 3D stage */}
      <div className="sticky top-0 left-0 w-full h-screen overflow-hidden">
        {/* Isolated WebGL canvas mount */}
        <div
          ref={canvasMountRef}
          data-testid="spa-webgl-canvas"
          className="absolute inset-0 w-full h-full"
          aria-hidden="true"
        />

        {/* Graceful WebGL fallback when hardware/WebGL is unavailable */}
        {!webglAvailable && (
          <div className="absolute inset-0 w-full h-full bg-[#141210]">
            <img
              src={GENERATED_IMAGES.sanctuary}
              alt="Candlelit ancient thermal bath sanctuary inside the 1883 Tribeca loft"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover opacity-65"
            />
          </div>
        )}

        {/* Directional contrast scrim: keeps editorial typography crisp across desktop & mobile while showcasing 3D architecture */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[#141210]/35 md:bg-transparent md:bg-gradient-to-r md:from-[#141210]/78 md:via-[#141210]/28 md:to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#141210]/80 to-transparent"
        />

        {/* SEMANTIC DOM SCENE OVERLAYS */}
        <div className="relative z-10 w-full h-full max-w-6xl mx-auto px-6 md:px-10 flex flex-col justify-between pt-24 pb-24 pointer-events-none">
          {/* Top quiet chapter locator */}
          <div className="flex items-center justify-between text-xs tracking-wide text-[#D9CEBC]/90">
            <div className="flex items-center gap-2">
              <span>{VERIFIED_BUSINESS.addressLine}</span>
              <span aria-hidden="true">·</span>
              <span>Tribeca, New York</span>
            </div>
            <div className="tabular-nums text-[#D9CEBC]/80">
              <span>Chapter 0{activeScene}</span>
              <span aria-hidden="true"> / </span>
              <span>05</span>
            </div>
          </div>

          {/* Central editorial content transitioning cleanly per scene */}
          <div className="my-auto max-w-2xl">
            {/* SCENE 1 — Cinematic Entrance */}
            {activeScene === 1 && (
              <div className="pointer-events-auto space-y-6 page-transition">
                <p className="text-xs tracking-[0.18em] text-[#D9CEBC]">
                  Restored 1883 Textile Factory · Ancient Thermal Baths
                </p>
                <h1 className="font-serif text-4xl sm:text-5xl md:text-6xl font-normal leading-[1.06] text-[#F6F2EA] tracking-tight">
                  Candlelit stillness beneath historic Tribeca brick.
                </h1>
                <p className="text-sm sm:text-base text-[#E6DDD0]/90 max-w-xl leading-relaxed">
                  {VERIFIED_BUSINESS.name} revives Roman, Greek, and Ottoman thermal bathing traditions across six contrasting mineral chambers lit solely by beeswax candlelight.
                </p>
                <div className="flex flex-wrap items-center gap-4 pt-2">
                  <button
                    type="button"
                    onClick={() => onNavigate('/booking')}
                    className="px-6 py-3 bg-[#F6F2EA] text-[#1C1A17] text-sm font-medium tracking-wide hover:bg-[#EAE3D6] transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Reserve Your Experience</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToChapter(1)}
                    className="px-5 py-3 border border-[#D9CEBC]/45 bg-[#1C1A17]/75 text-[#F6F2EA] text-sm font-medium hover:border-[#F6F2EA] transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Begin 3D Walkthrough</span>
                    <ArrowDown className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* SCENE 2 — Enter the Wellness Space */}
            {activeScene === 2 && (
              <div className="pointer-events-auto space-y-5 page-transition bg-[#141210]/78 p-7 border border-[#D9CEBC]/20 max-w-xl">
                <p className="text-xs tracking-[0.16em] text-[#B89763]">
                  02. Architectural Immersion
                </p>
                <h2 className="font-serif text-3xl sm:text-4xl font-normal text-[#F6F2EA] leading-tight">
                  Cast-iron colonnades and a skylit Tepidarium.
                </h2>
                <p className="text-sm sm:text-base text-[#E6DDD0]/90 leading-relaxed">
                  Step past the bustle of Franklin Street into vaulted nineteenth-century masonry. Time slows across honed travertine ledges, warm marble resting beds, and hushed candlelit water.
                </p>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#D9CEBC] pt-1">
                  <span>1883 Landmark Structure</span>
                  <span aria-hidden="true">·</span>
                  <span>Six Thermal Chambers</span>
                  <span aria-hidden="true">·</span>
                  <span>Phone-Free Sanctuary</span>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('/experience')}
                  className="text-sm text-[#F6F2EA] underline underline-offset-4 hover:text-[#D9CEBC] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <span>Explore the thermal circuit</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* SCENE 3 — Treatment Discovery */}
            {activeScene === 3 && (
              <div className="pointer-events-auto space-y-5 page-transition max-w-4xl">
                <div className="space-y-2 max-w-xl">
                  <p className="text-xs tracking-[0.16em] text-[#B89763]">
                    03. Curated Experiences
                  </p>
                  <h2 className="font-serif text-3xl sm:text-4xl font-normal text-[#F6F2EA]">
                    Thermal immersion, massages, and signature rituals.
                  </h2>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
                  {featuredTreatments.map((item) => (
                    <div
                      key={item.id}
                      className="bg-[#181512]/90 border border-[#D9CEBC]/25 p-5 flex flex-col justify-between gap-4 hover:border-[#B89763] transition-colors"
                    >
                      <div className="space-y-2">
                        <div className="text-xs text-[#D9CEBC]/80 flex items-center gap-2 tabular-nums">
                          <span>{item.category}</span>
                          <span aria-hidden="true">·</span>
                          <span>{item.durationMinutes} min</span>
                        </div>
                        <h3 className="font-serif text-xl text-[#F6F2EA] leading-snug">
                          {item.name}
                        </h3>
                        <p className="text-xs text-[#D9CEBC]/80 line-clamp-2 leading-relaxed">
                          {item.shortDescription}
                        </p>
                      </div>
                      <div className="flex items-center justify-between pt-3 border-t border-[#D9CEBC]/15">
                        <span className="text-sm font-medium text-[#F6F2EA] tabular-nums">
                          {item.isPricePublished ? `$${item.priceUsd}` : `From $${item.priceUsd}`}
                        </span>
                        <button
                          type="button"
                          onClick={() => onNavigate(`/treatments/${item.slug}`)}
                          className="text-xs text-[#D9CEBC] hover:text-[#F6F2EA] inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
                        >
                          <span>Details</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* SCENE 4 — Sensory Experience */}
            {activeScene === 4 && (
              <div className="pointer-events-auto space-y-5 page-transition bg-[#141210]/82 p-7 border border-[#D9CEBC]/25 max-w-2xl">
                <p className="text-xs tracking-[0.16em] text-[#B89763]">
                  04. Sensory Thermal Contrast
                </p>
                <h2 className="font-serif text-3xl sm:text-4xl font-normal text-[#F6F2EA]">
                  {activeChamber.latinName} — {activeChamber.title}
                </h2>
                <p className="text-xs text-[#D9CEBC] tabular-nums">
                  {activeChamber.temperature} · {activeChamber.sensoryNote}
                </p>
                <p className="text-sm text-[#E6DDD0]/90 leading-relaxed">
                  {activeChamber.summary}
                </p>
                <div className="flex flex-wrap gap-2 pt-2" role="tablist" aria-label="Thermal Chamber Atmosphere">
                  {THERMAL_CHAMBERS.slice(0, 5).map((chamber) => (
                    <button
                      key={chamber.id}
                      type="button"
                      role="tab"
                      aria-selected={selectedChamberId === chamber.id}
                      onClick={() => handleSelectChamber(chamber.id)}
                      className={`px-3 py-1.5 text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        selectedChamberId === chamber.id
                          ? 'bg-[#F6F2EA] text-[#1C1A17] font-medium'
                          : 'bg-[#221F1B] text-[#D9CEBC] border border-[#D9CEBC]/25 hover:border-[#D9CEBC]'
                      }`}
                    >
                      {chamber.latinName}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* SCENE 5 — Final Conversion */}
            {activeScene === 5 && (
              <div className="pointer-events-auto space-y-6 page-transition bg-[#141210]/86 p-8 border border-[#D9CEBC]/25 max-w-2xl">
                <p className="text-xs tracking-[0.16em] text-[#B89763]">
                  05. Reserve Your Immersion
                </p>
                <h2 className="font-serif text-3xl sm:text-5xl font-normal text-[#F6F2EA] leading-[1.08]">
                  Step away from the city into quiet water.
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 py-3 border-y border-[#D9CEBC]/20 text-xs text-[#E6DDD0]">
                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5 text-[#B89763]">
                      <MapPin className="w-3.5 h-3.5" />
                      <span>Location</span>
                    </div>
                    <p>{VERIFIED_BUSINESS.addressLine}</p>
                    <p className="text-[#D9CEBC]/80">{VERIFIED_BUSINESS.cityStateZip}</p>
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5 text-[#B89763]">
                      <Clock className="w-3.5 h-3.5" />
                      <span>Opening Hours</span>
                    </div>
                    <p>Mon–Thu: 10 AM – 10 PM</p>
                    <p className="text-[#D9CEBC]/80">Fri–Sun: 8 AM – 11 PM</p>
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5 text-[#B89763]">
                      <Phone className="w-3.5 h-3.5" />
                      <span>Concierge</span>
                    </div>
                    <p className="tabular-nums">{VERIFIED_BUSINESS.phone}</p>
                    <p className="text-[#D9CEBC]/80">{VERIFIED_BUSINESS.email}</p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => onNavigate('/booking')}
                    className="px-6 py-3 bg-[#F6F2EA] text-[#1C1A17] text-sm font-medium hover:bg-[#EAE3D6] transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Book Appointment</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <a
                    href={VERIFIED_BUSINESS.googleMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-5 py-3 border border-[#D9CEBC]/45 text-[#F6F2EA] text-sm hover:border-[#F6F2EA] transition-colors whitespace-nowrap shrink-0"
                  >
                    Google Maps Directions
                  </a>
                </div>
              </div>
            )}
          </div>

          <div className="h-4" aria-hidden="true" />
        </div>

        {/* Collapsible Unified Bottom Scene Control Dock (zero viewport occlusion) */}
        <div className="fixed md:absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center max-w-[94vw]">
          <button
            type="button"
            onClick={() => setDockCollapsed((c) => !c)}
            aria-expanded={!dockCollapsed}
            className="px-3 py-1 bg-[#181512]/90 border border-b-0 border-[#D9CEBC]/25 text-[11px] text-[#D9CEBC] hover:text-[#F6F2EA] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            {dockCollapsed ? (
              <>
                <ChevronUp className="w-3.5 h-3.5" />
                <span>Show 3D Chapters</span>
              </>
            ) : (
              <>
                <ChevronDown className="w-3.5 h-3.5" />
                <span>Hide Controls</span>
              </>
            )}
          </button>

          {!dockCollapsed && (
            <div className="bg-[#181512]/92 border border-[#D9CEBC]/25 px-2 sm:px-3 py-1.5 sm:py-2 flex items-center gap-1 sm:gap-2 max-w-full">
              {SCENE_CHAPTERS.map((chapter, idx) => (
                <button
                  key={chapter.id}
                  type="button"
                  onClick={() => scrollToChapter(idx)}
                  aria-label={`Chapter 0${chapter.id}: ${chapter.label}`}
                  className={`px-2 sm:px-2.5 py-1.5 text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeScene === chapter.id
                      ? 'bg-[#F6F2EA] text-[#1C1A17] font-medium'
                      : 'text-[#D9CEBC]/85 hover:text-[#F6F2EA]'
                  }`}
                >
                  <span className="sm:hidden">0{chapter.id}</span>
                  <span className="hidden sm:inline">0{chapter.id}. {chapter.label}</span>
                </button>
              ))}
              <div className="w-px h-4 bg-[#D9CEBC]/25 mx-0.5 sm:mx-1 shrink-0" aria-hidden="true" />
              <button
                type="button"
                onClick={onToggleReducedMotion}
                aria-pressed={reducedMotion}
                title="Toggle reduced motion"
                className="px-2 sm:px-2.5 py-1.5 text-xs text-[#D9CEBC]/90 hover:text-[#F6F2EA] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
                <span className="sm:hidden">{reducedMotion ? 'Reduced' : 'Smooth'}</span>
                <span className="hidden sm:inline">{reducedMotion ? 'Motion: Reduced' : 'Motion: Smooth'}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
