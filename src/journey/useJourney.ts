import { useEffect } from "react";
import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { care, clamp, end, gallery, lab, motion, step } from "./story";

gsap.registerPlugin(ScrollTrigger);

export function useJourney(lite: boolean, setStop: (n: number) => void, open: (id: number) => void) {
  useEffect(() => {
    const root = document.documentElement;
    const cursor = document.querySelector<HTMLElement>(".cursor")!;
    const lenis = new Lenis({ lerp: 0.105, smoothWheel: !lite, autoRaf: true, gestureOrientation: "both" });
    let timer = 0;
    let stopped = false;
    let anchor: number | null = null;
    const lock = () => {
      stopped = !!document.querySelector("dialog[open]");
      if (stopped) {
        window.clearTimeout(timer);
        anchor = null;
        lenis.stop();
      } else lenis.start();
    };
    const watch = new MutationObserver(lock);
    watch.observe(document.body, { subtree: true, attributes: true, attributeFilter: ["open"] });
    function update(fraction: number) {
      const p = fraction * end;
      if (motion.position !== p) {
        motion.position = p;
        motion.draw();
      }
      setStop(Math.round(p));
      root.style.setProperty("--progress", fraction.toString());
      root.style.setProperty("--reveal", step(0.49, 0.86, p).toString());
      root.style.setProperty("--intro", (1 - step(0.08, 0.46, p)).toString());
      root.style.setProperty("--exit", (1 - step(1.05, 1.47, p)).toString());
    }
    const trigger = ScrollTrigger.create({
      start: 0,
      end: "max",
      onUpdate: (self) => update(self.progress),
      onRefresh: (self) => update(self.progress),
    });
    // Only a wheel or touch gesture can arm a snap. A navigation animation,
    // scrollbar drag or restored position must never start a second animation.
    lenis.on("virtual-scroll", ({ event, deltaX, deltaY }) => {
      if (lite || stopped || event.ctrlKey) return;
      window.clearTimeout(timer);
      if (deltaX || deltaY) anchor ??= motion.position;
      if (event.type === "touchend") settle();
    });
    lenis.on("scroll", () => {
      ScrollTrigger.update();
      if (!lenis.isScrolling) settle();
    });
    motion.navigate = (n) => {
      anchor = null;
      const dest = clamp(n, 0, end);
      window.clearTimeout(timer);
      lenis.scrollTo((dest / end) * lenis.limit, {
        immediate: lite,
        duration: Math.min(1.7, 0.82 + Math.abs(dest - motion.position) * 0.119),
        easing: (v) => 1 - (1 - v) ** 4,
      });
    };
    motion.open = open;
    function settle() {
      if (anchor === null) return;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        const n = motion.position;
        // A slow frame or a touch held still is not the end of a gesture.
        if (stopped || anchor === null || lenis.isTouching || lenis.isScrolling) return;
        // A short wheel notch should advance one panel, not bounce back forever.
        const shift = n - anchor;
        let dest = Math.round(n);
        const inOrbit = n > gallery - 0.2 && n < lab - 0.55;
        if (
          inOrbit &&
          Math.abs(shift) > 0.095 &&
          Math.abs(shift) < 0.5 &&
          Math.abs(anchor - Math.round(anchor)) < 0.01
        ) {
          dest = Math.round(anchor) + Math.sign(shift);
        }
        anchor = null;
        if (inOrbit && Math.abs(dest - n) > 0.004) motion.navigate(dest);
      }, 85);
    }
    function key(e: KeyboardEvent) {
      if (stopped || e.altKey || e.metaKey || e.ctrlKey) return;
      const stop = Math.round(motion.position);
      const map: Record<string, number> = {
        Home: 0,
        End: end,
        ArrowRight: stop + 1,
        ArrowLeft: stop - 1,
        ArrowDown: stop + 1,
        ArrowUp: stop - 1,
        PageDown: stop + 1,
        PageUp: stop - 1,
      };
      if (e.key in map) {
        e.preventDefault();
        motion.navigate(map[e.key]);
      }
      if (e.target === document.body && e.key === "Enter" && stop >= gallery && stop < lab)
        open(stop - gallery);
    }
    function point(e: PointerEvent) {
      if (e.pointerType !== "mouse" || lite) return;
      motion.x = (e.clientX / window.innerWidth) * 2 - 1;
      motion.y = 1 - (e.clientY / window.innerHeight) * 2;
      const target = (e.target as Element).closest("button,a,canvas.hot");
      const rect = target?.getBoundingClientRect();
      const magnet = rect && rect.width < 200 ? 0.23 : 0;
      const x = e.clientX + (rect ? rect.left + rect.width * 0.5 - e.clientX : 0) * magnet;
      const y = e.clientY + (rect ? rect.top + rect.height * 0.5 - e.clientY : 0) * magnet;
      cursor.classList.toggle("over", !!target);
      cursor.style.opacity = stopped ? "0" : "1";
      gsap.to(cursor, { x, y, duration: 0.24, overwrite: true });
    }
    function leave() {
      cursor.style.opacity = "0";
    }
    function route() {
      const id = location.hash.slice(1);
      if (!id) return;
      const links: Record<string, number> = {
        top: 0,
        main: 0,
        approach: 1,
        services: gallery,
        explore: gallery,
        about: lab,
        expect: lab,
        contact: end,
        booking: end,
        faq: lab,
      };
      const i = care.findIndex((c) => c.slug === id);
      if (i >= 0 || Object.hasOwn(links, id)) {
        lenis.scrollTo(((i >= 0 ? i + gallery : links[id]) / end) * lenis.limit, { immediate: true });
        if (id === "booking") open(-2);
        if (id === "faq") open(-1);
      }
    }
    route();
    window.addEventListener("keydown", key);
    window.addEventListener("hashchange", route);
    window.addEventListener("pointermove", point);
    document.addEventListener("mouseleave", leave);
    return () => {
      watch.disconnect();
      trigger.kill();
      lenis.destroy();
      window.clearTimeout(timer);
      window.removeEventListener("keydown", key);
      window.removeEventListener("hashchange", route);
      window.removeEventListener("pointermove", point);
      document.removeEventListener("mouseleave", leave);
    };
  }, [lite, open, setStop]);
}
