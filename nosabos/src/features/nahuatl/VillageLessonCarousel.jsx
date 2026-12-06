import { useCallback, useEffect, useRef, useState } from "react";
import { cue } from "./villageAudio.js";
import VillageScroll, { ScrollClose } from "./VillageScroll.jsx";

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

function isEditableTarget(target) {
  if (!(target instanceof Element)) return false;
  return Boolean(target.closest("input, textarea, select, [contenteditable=''], [contenteditable='true']"));
}

// Turns a codex lesson note into bite-sized, swipeable slides with an
// Instagram-style counter, pagination dots, keyboard arrows, and footer controls.
export default function VillageLessonCarousel({ label, kicker, title, slides, locale, copy, onClose }) {
  const [index, setIndex] = useState(0);
  const trackRef = useRef(null);
  const slideRefs = useRef([]);
  const rafRef = useRef(0);
  const settlingRef = useRef(null);
  const settlingTimerRef = useRef(0);

  const count = slides.length;
  const activeIndex = Math.min(index, Math.max(0, count - 1));
  const currentSlide = slides[activeIndex];
  const isFirst = activeIndex === 0;
  const isLast = activeIndex === count - 1;
  const isRtl = locale.pageDirection === "rtl";

  const clearSettling = useCallback(() => {
    settlingRef.current = null;
    window.clearTimeout(settlingTimerRef.current);
  }, []);

  const syncIndexFromScroll = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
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
    if (settlingRef.current !== null) {
      if (closest === settlingRef.current) clearSettling();
      return;
    }
    setIndex((current) => (current === closest ? current : closest));
  }, [clearSettling, count]);

  const goTo = useCallback((nextIndex, { silent = false } = {}) => {
    const clamped = Math.max(0, Math.min(count - 1, nextIndex));
    const track = trackRef.current;
    const slide = slideRefs.current[clamped];
    if (!silent && clamped !== activeIndex) cue("select");
    setIndex(clamped);
    if (!track || !slide) return;
    const delta = slide.getBoundingClientRect().left - track.getBoundingClientRect().left;
    if (Math.abs(delta) < 1) {
      clearSettling();
      return;
    }
    settlingRef.current = clamped;
    window.clearTimeout(settlingTimerRef.current);
    settlingTimerRef.current = window.setTimeout(clearSettling, 480);
    track.scrollBy({
      left: delta,
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });
  }, [activeIndex, clearSettling, count]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return undefined;
    const handleScrollEnd = () => {
      clearSettling();
      syncIndexFromScroll();
    };
    track.addEventListener("scrollend", handleScrollEnd);
    return () => {
      track.removeEventListener("scrollend", handleScrollEnd);
      window.cancelAnimationFrame(rafRef.current);
      window.clearTimeout(settlingTimerRef.current);
    };
  }, [clearSettling, syncIndexFromScroll]);

  function handleScroll() {
    window.cancelAnimationFrame(rafRef.current);
    rafRef.current = window.requestAnimationFrame(syncIndexFromScroll);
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
    <VillageScroll label={label} dir={locale.pageDirection} className="village-scroll--note" tone="gold"
      onClose={onClose}>
      <div className="village-note-carousel" onKeyDown={handleKeyDown}>
        <header className="village-note-header">
          <div className="village-note-meta">
            <p className="codex-kicker">{kicker}</p>
            <span className="village-carousel-counter" aria-live="polite" aria-atomic="true">
              {activeIndex + 1} / {count}
            </span>
          </div>
          <h2 tabIndex={-1} data-scroll-focus>{title}</h2>
          <ScrollClose label={locale.translations.close} onClose={onClose} />
        </header>

        <div
          ref={trackRef}
          className="village-carousel-track"
          role="region"
          aria-roledescription="carousel"
          aria-label={title}
          onScroll={handleScroll}
        >
          {slides.map((slide, slideIndex) => {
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
            {slides.map((slide, slideIndex) => {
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
                onClick={onClose}
              >
                {copy.done}
              </button>
            )}
          </div>
        </footer>
      </div>
    </VillageScroll>
  );
}
