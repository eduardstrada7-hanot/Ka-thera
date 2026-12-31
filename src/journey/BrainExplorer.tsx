import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { care, clamp, motion, pad } from "./story";

// Input targets are read by the existing WebGL loop. Only the controls update
// React state, so dragging never recreates the canvas or its materials.
export const turn = {
  yaw: 0,
  pitch: 0,
  renderedYaw: 0,
  renderedPitch: 0,
  hoverX: 0,
  hoverY: 0,
  spin: 0,
  dragging: false,
  paused: false,
  pins: [] as (HTMLButtonElement | null)[],
};

function stopHover() {
  turn.hoverX = turn.hoverY = turn.spin = 0;
}

export function BrainExplorer({ open }: { open: (index: number) => void }) {
  const pointer = useRef<{ id: number; x: number; y: number; yaw: number; pitch: number } | null>(null);
  const moved = useRef(false);
  const [changed, setChanged] = useState(() => Math.abs(Math.sin(turn.yaw / 2)) > 0.001 || !!turn.pitch);
  const [dragging, setDragging] = useState(false);

  useEffect(
    () => () => {
      stopHover();
      turn.dragging = turn.paused = false;
    },
    [],
  );

  function reset() {
    turn.paused = false;
    stopHover();
    // Take the shortest way home, even after several complete turns.
    turn.yaw = Math.round(turn.yaw / (2 * Math.PI)) * 2 * Math.PI;
    turn.pitch = 0;
    setChanged(false);
  }
  function down(e: PointerEvent<HTMLDivElement>) {
    if (!e.isPrimary || e.button !== 0 || motion.position > 0.46) return;
    if (e.pointerType === "mouse" && e.target === e.currentTarget)
      e.currentTarget.setPointerCapture(e.pointerId);
    moved.current = false;
    turn.spin = 0;
    pointer.current = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      yaw: turn.renderedYaw,
      pitch: turn.renderedPitch,
    };
  }
  function move(e: PointerEvent<HTMLDivElement>) {
    if (!e.isPrimary || motion.position > 0.46) return;
    const pad = e.currentTarget;
    const start = pointer.current;
    if (start && e.pointerId === start.id) {
      const dx = e.clientX - start.x,
        dy = e.clientY - start.y;
      if (!moved.current && Math.hypot(dx, dy) < 6) return;
      if (!moved.current) {
        pad.setPointerCapture(e.pointerId);
        moved.current = turn.dragging = true;
        turn.paused = false;
        setDragging(true);
        setChanged(true);
        stopHover();
      }
      turn.yaw = start.yaw + (dx * Math.PI * 2) / pad.clientWidth;
      turn.pitch = clamp(start.pitch + (dy * Math.PI) / pad.clientHeight, -1.54, 1.54);
      return;
    }
    if (e.pointerType !== "mouse" || e.buttons || e.target !== pad) return;
    // Closing a dialog restores focus to its pin. A new mouse movement over
    // the model should still turn it without needing an extra click.
    turn.paused = false;
    const r = pad.getBoundingClientRect();
    const x = clamp((e.clientX - r.left) / r.width) * 2 - 1;
    const y = clamp((e.clientY - r.top) / r.height) * 2 - 1;
    turn.hoverX = x * 0.38;
    turn.hoverY = y * 0.23;
    // Hover near either edge to keep turning without holding a button.
    turn.spin = Math.sign(x) * clamp((Math.abs(x) - 0.64) / 0.25) * 1.1;
    if (turn.spin) setChanged(true);
  }
  function release(e: PointerEvent<HTMLDivElement>) {
    if (e.type === "lostpointercapture" && e.target !== e.currentTarget) return;
    if (e.pointerId !== pointer.current?.id) return;
    pointer.current = null;
    turn.dragging = false;
    setDragging(false);
  }
  function key(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === "Home" || e.key.startsWith("Arrow")) {
      e.currentTarget.focus({ preventScroll: true });
      turn.paused = false;
    }
    if (e.key === "Home") reset();
    else if (e.key.startsWith("Arrow")) {
      stopHover();
      turn.yaw += e.key === "ArrowRight" ? 0.42 : e.key === "ArrowLeft" ? -0.42 : 0;
      turn.pitch = clamp(
        turn.pitch + (e.key === "ArrowUp" ? -0.28 : e.key === "ArrowDown" ? 0.28 : 0),
        -1.54,
        1.54,
      );
      setChanged(true);
    } else return;
    e.preventDefault();
    e.stopPropagation();
  }
  function hold() {
    if (turn.dragging) return;
    turn.spin = 0;
    turn.paused = true;
  }
  function resume() {
    turn.paused = false;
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
        onPointerLeave={(e) => {
          if (!turn.dragging && !e.currentTarget.hasPointerCapture(e.pointerId)) pointer.current = null;
          if (!pointer.current) stopHover();
        }}
        onDoubleClick={(e) => {
          if (e.target === e.currentTarget && !moved.current) reset();
        }}
        onKeyDown={key}
      >
        {care.map((item, i) => (
          <button
            key={item.slug}
            className="brain-pin"
            aria-label={item.title}
            ref={(el) => {
              turn.pins[i] = el;
            }}
            onPointerEnter={hold}
            onPointerLeave={resume}
            onFocus={hold}
            onBlur={resume}
            onClick={(e) => {
              if (e.detail && moved.current) return;
              // Pin the current angle while the dialog owns focus.
              turn.yaw = turn.renderedYaw;
              turn.pitch = turn.renderedPitch;
              stopHover();
              if (Math.abs(Math.sin(turn.yaw / 2)) > 0.001 || Math.abs(turn.pitch) > 0.001) setChanged(true);
              open(i);
            }}
          >
            <span aria-hidden="true">{pad(i + 1)}</span>
            <strong aria-hidden="true">{item.title}</strong>
          </button>
        ))}
      </div>
      <div className="turn-hint micro">
        {changed ? <button onClick={reset}>Reset view</button> : <span>Drag to turn</span>}
        <span>Choose a point</span>
      </div>
    </div>
  );
}
