import { useCallback, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { resolveJoystickDirection } from '../engine/walkAnimation';
import type { Direction } from '../types/game';

interface VirtualJoystickProps {
  disabled?: boolean;
  activeDirection: Direction | null;
  onDirectionChange: (dir: Direction | null) => void;
}

/**
 * Translucent analog virtual joystick with Pointer Events + Pointer Capture for multitouch.
 * - Inner knob smoothly follows finger/pointer drag within circular bounds.
 * - Strictly resolves to 4 cardinal directions compatible with the 6x4 walk spritesheet.
 * - Immediately stops movement upon pointer release or cancellation.
 */
export function VirtualJoystick({
  disabled = false,
  activeDirection,
  onDirectionChange,
}: VirtualJoystickProps) {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const lastDirectionRef = useRef<Direction | null>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const emitDirection = useCallback(
    (nextDir: Direction | null) => {
      if (lastDirectionRef.current !== nextDir) {
        lastDirectionRef.current = nextDir;
        onDirectionChange(nextDir);
      }
    },
    [onDirectionChange],
  );

  const updateFromClientPoint = useCallback(
    (clientX: number, clientY: number) => {
      const el = baseRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const maxRadius = rect.width * 0.34;
      const res = resolveJoystickDirection(clientX - cx, clientY - cy, maxRadius, 0.24);
      setKnobOffset({ x: res.clampedX, y: res.clampedY });
      emitDirection(res.direction);
    },
    [emitDirection],
  );

  const stopImmediately = useCallback(() => {
    activePointerIdRef.current = null;
    setIsDragging(false);
    setKnobOffset({ x: 0, y: 0 });
    emitDirection(null);
  }, [emitDirection]);

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    if (activePointerIdRef.current !== null) return;
    e.preventDefault();
    e.stopPropagation();
    activePointerIdRef.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic pointer capture edge cases in automated tests
    }
    setIsDragging(true);
    updateFromClientPoint(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    if (activePointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    updateFromClientPoint(e.clientX, e.clientY);
  };

  const handlePointerEnd = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore release errors if pointer already lifted
    }
    stopImmediately();
  };

  const currentDir = activeDirection;

  return (
    <div
      ref={baseRef}
      role="application"
      aria-label="Joystick analógico de movimiento"
      data-testid="virtual-joystick"
      data-direction={currentDir ?? 'idle'}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      onLostPointerCapture={stopImmediately}
      className={`relative w-28 h-28 [@media(max-height:520px)]:w-20 [@media(max-height:520px)]:h-20 rounded-full select-none touch-none flex items-center justify-center transition-opacity ${
        disabled ? 'opacity-40 pointer-events-none' : 'opacity-95 cursor-grab active:cursor-grabbing'
      }`}
      style={{
        background:
          'radial-gradient(circle at 50% 50%, rgba(28, 22, 52, 0.56) 0%, rgba(16, 12, 32, 0.78) 72%, rgba(217, 169, 89, 0.24) 100%)',
        boxShadow:
          'inset 0 0 0 1.5px rgba(217, 169, 89, 0.52), 0 8px 20px rgba(0, 0, 0, 0.45)',
        backdropFilter: 'blur(4px)',
      }}
    >
      {/* Subtle Inner Concentric Ring */}
      <div
        className="absolute inset-3 rounded-full border border-[#D9A959]/25 pointer-events-none"
        aria-hidden="true"
      />

      {/* Cardinal Direction Indicators (light up when active) */}
      <span
        aria-hidden="true"
        className={`absolute top-1.5 left-1/2 -translate-x-1/2 w-2 h-2 rotate-45 border-t-2 border-l-2 transition-colors pointer-events-none ${
          currentDir === 'up' ? 'border-[#FDE047] scale-110' : 'border-[#D9A959]/55'
        }`}
      />
      <span
        aria-hidden="true"
        className={`absolute bottom-1.5 left-1/2 -translate-x-1/2 w-2 h-2 rotate-45 border-b-2 border-r-2 transition-colors pointer-events-none ${
          currentDir === 'down' ? 'border-[#FDE047] scale-110' : 'border-[#D9A959]/55'
        }`}
      />
      <span
        aria-hidden="true"
        className={`absolute left-1.5 top-1/2 -translate-y-1/2 w-2 h-2 rotate-45 border-b-2 border-l-2 transition-colors pointer-events-none ${
          currentDir === 'left' ? 'border-[#FDE047] scale-110' : 'border-[#D9A959]/55'
        }`}
      />
      <span
        aria-hidden="true"
        className={`absolute right-1.5 top-1/2 -translate-y-1/2 w-2 h-2 rotate-45 border-t-2 border-r-2 transition-colors pointer-events-none ${
          currentDir === 'right' ? 'border-[#FDE047] scale-110' : 'border-[#D9A959]/55'
        }`}
      />

      {/* Inner Draggable Thumbstick Knob */}
      <div
        data-testid="virtual-joystick-knob"
        className={`w-11 h-11 [@media(max-height:520px)]:w-9 [@media(max-height:520px)]:h-9 rounded-full pointer-events-none flex items-center justify-center ${
          isDragging ? '' : 'transition-transform duration-150 ease-out'
        }`}
        style={{
          transform: `translate3d(${knobOffset.x}px, ${knobOffset.y}px, 0)`,
          background:
            currentDir !== null
              ? 'radial-gradient(circle at 35% 32%, #FFF3C4 0%, #E7BC72 48%, #B57D2C 100%)'
              : 'radial-gradient(circle at 35% 32%, rgba(245, 217, 150, 0.92) 0%, rgba(196, 146, 68, 0.88) 65%, rgba(124, 84, 30, 0.92) 100%)',
          boxShadow:
            currentDir !== null
              ? '0 0 14px rgba(245, 217, 150, 0.72), 0 4px 10px rgba(0,0,0,0.55)'
              : '0 4px 10px rgba(0, 0, 0, 0.5)',
        }}
      >
        <div className="w-4 h-4 rounded-full bg-white/30 border border-white/50" />
      </div>
    </div>
  );
}
