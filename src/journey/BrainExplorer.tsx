import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { care, clamp, motion, pad } from "./story";

// Pointer hover is strictly a reading interaction. Only deliberate input
// changes the orientation shared with the WebGL scene.
export const turn = {
  yaw: 0,
  pitch: 0,
  renderedYaw: 0,
  renderedPitch: 0,
  dragging: false,
  pins: [] as (HTMLButtonElement | null)[],
};

export function CareGuide({ item }: { item: (typeof care)[number] }) {
  return (
    <div className="care-guide">
      <p>{item.context}</p>
      <div className="care-now">
        <h3 className="micro">Try this now</h3>
        <p>{item.now}</p>
      </div>
      <h3 className="micro">Over time</h3>
      <p>{item.later}</p>
    </div>
  );
}

function holdPose() {
  turn.yaw = turn.renderedYaw;
  turn.pitch = turn.renderedPitch;
}

export function BrainExplorer({ open }: { open: (index: number) => void }) {
  const pointer = useRef<{ id: number; x: number; y: number; yaw: number; pitch: number } | null>(null);
  const moved = useRef(false);
  const hoverBlockedUntil = useRef(0);
  const [changed, setChanged] = useState(() => Math.abs(Math.sin(turn.yaw / 2)) > 0.001 || !!turn.pitch);
  const [dragging, setDragging] = useState(false);
  const [preview, setPreview] = useState<number | null>(null);
  const timer = useRef(0);
  const cancelClose = () => window.clearTimeout(timer.current);
  function hide() {
    cancelClose();
    setPreview(null);
  }
  function scheduleClose() {
    cancelClose();
    // Allow crossing the small gap between the model and the reading area.
    timer.current = window.setTimeout(() => setPreview(null), 450);
  }
  function show(index: number) {
    if (turn.dragging || pointer.current || motion.position > 0.18) return;
    cancelClose();
    setPreview(index);
  }
  useEffect(() => {
    motion.draw();
    function dismiss(e: Event) {
      if (e.type === "scroll") {
        // Scrolling can move a pin under a stationary pointer.
        hoverBlockedUntil.current = performance.now() + 150;
        hide();
      } else if ("key" in e && e.key === "Escape") hide();
    }
    window.addEventListener("scroll", dismiss, { passive: true });
    window.addEventListener("keydown", dismiss);
    return () => {
      cancelClose();
      turn.dragging = false;
      window.removeEventListener("scroll", dismiss);
      window.removeEventListener("keydown", dismiss);
    };
  }, []);

  function reset() {
    hide();
    turn.yaw = Math.round(turn.renderedYaw / (2 * Math.PI)) * 2 * Math.PI;
    turn.pitch = 0;
    setChanged(false);
    motion.draw();
  }
  function down(e: PointerEvent<HTMLDivElement>) {
    if (!e.isPrimary || e.button !== 0 || motion.position > 0.46) return;
    if (e.pointerType === "mouse" && e.target === e.currentTarget)
      e.currentTarget.setPointerCapture(e.pointerId);
    moved.current = false;
    pointer.current = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      yaw: turn.renderedYaw,
      pitch: turn.renderedPitch,
    };
  }
  function move(e: PointerEvent<HTMLDivElement>) {
    const start = pointer.current;
    if (!start || e.pointerId !== start.id || motion.position > 0.46) return;
    const pad = e.currentTarget;
    const dx = e.clientX - start.x,
      dy = e.clientY - start.y;
    if (!moved.current) {
      if (Math.hypot(dx, dy) < 6) return;
      hide();
      pad.setPointerCapture(e.pointerId);
      moved.current = turn.dragging = true;
      setDragging(true);
      setChanged(true);
    }
    turn.yaw = start.yaw + (dx * Math.PI * 2) / pad.clientWidth;
    turn.pitch = clamp(start.pitch + (dy * Math.PI) / pad.clientHeight, -1.54, 1.54);
    motion.draw();
  }
  function release(e: PointerEvent<HTMLDivElement>) {
    if (e.type === "lostpointercapture" && e.target !== e.currentTarget) return;
    if (e.pointerId !== pointer.current?.id) return;
    pointer.current = null;
    if (turn.dragging) {
      hoverBlockedUntil.current = performance.now() + 180;
      turn.renderedYaw = turn.yaw;
      turn.renderedPitch = turn.pitch;
      turn.dragging = false;
      setDragging(false);
      motion.draw();
    }
  }
  function key(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key !== "Home" && !e.key.startsWith("Arrow")) return;
    e.currentTarget.focus({ preventScroll: true });
    if (e.key === "Home") reset();
    else {
      hide();
      turn.yaw += e.key === "ArrowRight" ? 0.42 : e.key === "ArrowLeft" ? -0.42 : 0;
      turn.pitch = clamp(
        turn.pitch + (e.key === "ArrowUp" ? -0.28 : e.key === "ArrowDown" ? 0.28 : 0),
        -1.54,
        1.54,
      );
      setChanged(true);
      motion.draw();
    }
    e.preventDefault();
    e.stopPropagation();
  }
  return (
    <div className="brain-explorer" role="group" aria-label="Areas of care">
      <div
        className="brain-pad"
        role="group"
        tabIndex={0}
        aria-label="Rotate brain with the arrow keys. Home resets the view. Tab to explore areas of care."
        data-dragging={dragging}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={release}
        onPointerCancel={release}
        onLostPointerCapture={release}
        onPointerEnter={cancelClose}
        onPointerLeave={(e) => {
          if (!turn.dragging && !e.currentTarget.hasPointerCapture(e.pointerId)) pointer.current = null;
          scheduleClose();
        }}
        onDoubleClick={(e) => {
          if (e.target === e.currentTarget && !moved.current) reset();
        }}
        onKeyDown={key}
      >
        <div className="brain-pins">
          {care.map((item, i) => (
            <button
              key={item.slug}
              className="brain-pin"
              aria-label={item.title}
              aria-haspopup="dialog"
              aria-describedby={preview === i ? "guide-text" : undefined}
              data-active={preview === i}
              ref={(el) => {
                turn.pins[i] = el;
              }}
              onPointerEnter={(e) => {
                // A marker passing under the pointer during reset is not a hover.
                if (
                  e.pointerType !== "touch" &&
                  !e.buttons &&
                  performance.now() >= hoverBlockedUntil.current &&
                  turn.yaw === turn.renderedYaw &&
                  turn.pitch === turn.renderedPitch
                )
                  show(i);
              }}
              onFocus={(e) => {
                if (e.currentTarget.matches(":focus-visible")) show(i);
              }}
              onBlur={(e) => {
                if (!e.relatedTarget?.closest(".care-preview")) hide();
              }}
              onClick={(e) => {
                if (e.detail && moved.current) return;
                holdPose();
                hide();
                open(i);
              }}
            >
              <span aria-hidden="true">{pad(i + 1)}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="turn-hint micro">
        {changed ? <button onClick={reset}>Reset view</button> : <span>Drag to turn</span>}
        <span>Explore a point</span>
      </div>
      {preview !== null && (
        <section
          key={preview}
          className="care-preview"
          aria-label={care[preview].title}
          onPointerEnter={cancelClose}
          onPointerLeave={scheduleClose}
          onBlur={hide}
          data-lenis-prevent=""
        >
          <div className="micro care-index">
            Area of care{" "}
            <span>
              {pad(preview + 1)} / {pad(care.length)}
            </span>
            <button
              type="button"
              aria-label="Close care guide"
              onPointerDown={(e) => e.preventDefault()}
              onClick={hide}
            >
              ×
            </button>
          </div>
          <h2>{care[preview].title}</h2>
          <div id="guide-text" aria-live="polite">
            <CareGuide item={care[preview]} />
          </div>
        </section>
      )}
    </div>
  );
}
