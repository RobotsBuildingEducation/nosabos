import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { cue } from "./villageAudio.js";
import { AlternateSpellings } from "./VillageLessonParts.jsx";
import VillageScroll, { ScrollClose } from "./VillageScroll.jsx";

const SLIDE_TRANSITION_MS = 160;

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

function isEditableTarget(target) {
  if (!(target instanceof Element)) return false;
  return Boolean(target.closest("input, textarea, select, [contenteditable=''], [contenteditable='true']"));
}

// Turns a codex lesson note into bite-sized, swipeable slides with
// pagination dots, keyboard arrows, and footer controls. Other pages use it
// too: tone and className style the page, and the last slide's button
// (finishLabel) calls onFinish, or closes.
export default function VillageLessonCarousel({
  label, kicker, title, slides, locale, copy, onClose, initialSlide = null, onSlide, spellings,
  tone = "gold", className = "village-scroll--note", onFinish = onClose, finishLabel = copy.done,
}) {
  const allSlides = spellings
    ? (() => {
      const refSlide = { id: "spellings", content: <AlternateSpellings {...spellings} /> };
      const beforeSubmit = slides.length > 0 && slides.at(-1)?.hideNext;
      return beforeSubmit ? [...slides.slice(0, -1), refSlide, slides.at(-1)] : [...slides, refSlide];
    })()
    : slides;
  const initialIndex = initialSlide ? Math.max(0, allSlides.findIndex((slide) => slide.id === initialSlide)) : 0;
  const [index, setIndex] = useState(initialIndex);
  const trackRef = useRef(null);
  const slideRefs = useRef([]);
  const scrollRafRef = useRef(0);
  const slideRafRef = useRef(0);
  const animatingRef = useRef(false);

  useLayoutEffect(() => {
    if (initialIndex <= 0) return;
    const track = trackRef.current;
    const slide = slideRefs.current[initialIndex];
    if (!track || !slide) return;
    // The dialog unfolds with a transform. Measure in layout coordinates
    // so the animation cannot pull a late starting slide one page short.
    track.scrollLeft = slide.offsetLeft - slideRefs.current[0].offsetLeft;
  }, [initialIndex]);

  const count = allSlides.length;
  const activeIndex = Math.min(index, Math.max(0, count - 1));
  const currentSlide = allSlides[activeIndex];
  const slideId = currentSlide?.id;
  useEffect(() => { if (slideId) onSlide?.(slideId); }, [onSlide, slideId]);
  const isFirst = activeIndex === 0;
  const isLast = activeIndex === count - 1;
  const isRtl = locale.pageDirection === "rtl";

  const stopAnimation = useCallback(() => {
    window.cancelAnimationFrame(slideRafRef.current);
    slideRafRef.current = 0;
    animatingRef.current = false;
    trackRef.current?.classList.remove("is-animating");
  }, []);

  const syncIndexFromScroll = useCallback(() => {
    const track = trackRef.current;
    if (!track || animatingRef.current) return;
    const trackRect = track.getBoundingClientRect();
    const trackCenter = trackRect.left + trackRect.width / 2;
    let closest = 0;
    let bestDistance = Infinity;
    for (let i = 0; i < count; i += 1) {
      const slide = slideRefs.current[i];
      if (!slide) continue;
      const rect = slide.getBoundingClientRect();
      const distance = Math.abs(rect.left + rect.width / 2 - trackCenter);
      if (distance < bestDistance) {
        bestDistance = distance;
        closest = i;
      }
    }
    setIndex((current) => (current === closest ? current : closest));
  }, [count]);

  const goTo = useCallback((nextIndex, { silent = false } = {}) => {
    const clamped = Math.max(0, Math.min(count - 1, nextIndex));
    const track = trackRef.current;
    const slide = slideRefs.current[clamped];
    if (!silent && clamped !== activeIndex) cue("select");
    setIndex(clamped);
    if (!track || !slide) return;
    stopAnimation();
    const targetLeft = slide.offsetLeft - slideRefs.current[0].offsetLeft;
    const delta = targetLeft - track.scrollLeft;
    if (Math.abs(delta) < 1) return;
    if (prefersReducedMotion()) {
      track.scrollLeft += delta;
      return;
    }
    const startLeft = track.scrollLeft;
    const startTime = performance.now();
    animatingRef.current = true;
    track.classList.add("is-animating");

    function step(now) {
      const progress = Math.min(1, (now - startTime) / SLIDE_TRANSITION_MS);
      const eased = 1 - (1 - progress) ** 3;
      track.scrollLeft = startLeft + delta * eased;
      if (progress < 1) {
        slideRafRef.current = window.requestAnimationFrame(step);
      } else {
        track.scrollLeft = targetLeft;
        stopAnimation();
      }
    }

    slideRafRef.current = window.requestAnimationFrame(step);
  }, [activeIndex, count, stopAnimation]);

  useEffect(() => () => {
    window.cancelAnimationFrame(scrollRafRef.current);
    stopAnimation();
  }, [stopAnimation]);

  function handleScroll() {
    if (animatingRef.current) return;
    window.cancelAnimationFrame(scrollRafRef.current);
    scrollRafRef.current = window.requestAnimationFrame(syncIndexFromScroll);
  }

  function handleKeyDown(event) {
    if (event.metaKey || event.ctrlKey || event.altKey || isEditableTarget(event.target)) return;
    if (event.key === "ArrowRight") {
      event.preventDefault();
      goTo(activeIndex + (isRtl ? -1 : 1));
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      goTo(activeIndex + (isRtl ? 1 : -1));
    }
  }

  return (
    <VillageScroll label={label} dir={locale.pageDirection} className={className} tone={tone} onClose={onClose}>
      <div className="village-note-carousel" onKeyDown={handleKeyDown}>
        <header className="village-note-header">
          {kicker && (
            <div className="village-note-meta">
              <p className="codex-kicker">{kicker}</p>
            </div>
          )}
          <h2 tabIndex={-1} data-scroll-focus>{title}</h2>
          <ScrollClose label={locale.translations.close} onClose={onClose} />
        </header>

        <div
          ref={trackRef}
          className="village-carousel-track"
          role="region"
          aria-roledescription="carousel"
          aria-label={title}
          onPointerDown={stopAnimation}
          onWheel={stopAnimation}
          onScroll={handleScroll}
        >
          {allSlides.map((slide, slideIndex) => {
            const active = slideIndex === activeIndex;
            return (
              <div
                key={slide.id}
                ref={(node) => { slideRefs.current[slideIndex] = node; }}
                className="village-carousel-slide"
                role="group"
                aria-roledescription="slide"
                aria-label={`${slideIndex + 1} / ${count}`}
                aria-hidden={!active}
                inert={!active}
              >
                <div className="village-carousel-slide-inner">
                  {slide.content}
                </div>
              </div>
            );
          })}
        </div>

        <footer className="village-carousel-footer">
          <div className="village-carousel-slot village-carousel-slot--start">
            {!isFirst && (
              <button
                type="button"
                className="village-back village-carousel-prev"
                aria-label={copy.back}
                onClick={() => goTo(activeIndex - 1)}
              >
                <span className="village-back-arrow" aria-hidden="true">←</span>
                <span className="village-carousel-btn-label">{copy.back}</span>
              </button>
            )}
          </div>

          <div className="village-carousel-dots" role="tablist" aria-label={title}>
            {allSlides.map((slide, slideIndex) => {
              const active = slideIndex === activeIndex;
              return (
                <button
                  key={slide.id}
                  type="button"
                  role="tab"
                  className={`village-carousel-dot${active ? " is-active" : ""}`}
                  aria-selected={active}
                  aria-label={`${slideIndex + 1} / ${count}`}
                  onClick={() => goTo(slideIndex)}
                >
                  <i aria-hidden="true" />
                </button>
              );
            })}
          </div>

          <div className="village-carousel-slot village-carousel-slot--end">
            {!isLast ? (
              <button
                type="button"
                className="codex-action village-carousel-next"
                onClick={() => goTo(activeIndex + 1)}
              >
                <span>{copy.next}</span>
                <span className="village-next-arrow" aria-hidden="true">→</span>
              </button>
            ) : !currentSlide?.hideNext && (
              <button
                type="button"
                className="codex-action village-carousel-next"
                onClick={onFinish}
              >
                {finishLabel}
              </button>
            )}
          </div>
        </footer>
      </div>
    </VillageScroll>
  );
}
