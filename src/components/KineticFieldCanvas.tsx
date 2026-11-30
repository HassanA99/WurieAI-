import * as React from "react";

/**
 * 60fps Sovereign General Intelligence (SGI) architectural backdrop:
 * subtle harmonic contour lines paired with calm converging orbital arcs
 * that respond gently to pointer movement and respect prefers-reduced-motion.
 */
export function KineticFieldCanvas() {
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let animId = 0;
    let width = 0;
    let height = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const pointer = { x: 0.5, y: 0.42, tx: 0.5, ty: 0.42 };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const handlePointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      pointer.tx = Math.min(
        1,
        Math.max(0, (e.clientX - rect.left) / rect.width)
      );
      pointer.ty = Math.min(
        1,
        Math.max(0, (e.clientY - rect.top) / rect.height)
      );
    };

    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", handlePointerMove, { passive: true });

    let time = 0;

    const draw = () => {
      const isDark = document.documentElement.classList.contains("dark");
      ctx.clearRect(0, 0, width, height);

      pointer.x += (pointer.tx - pointer.x) * 0.045;
      pointer.y += (pointer.ty - pointer.y) * 0.045;

      // 1. Calm harmonic contour field
      const lineCount = 13;
      const cols = 42;

      for (let l = 0; l < lineCount; l++) {
        const progress = l / (lineCount - 1);
        const baseY = height * (0.28 + progress * 0.66);
        const isAccent = l === 5 || l === 8;

        ctx.beginPath();
        for (let c = 0; c <= cols; c++) {
          const xNorm = c / cols;
          const x = xNorm * width;

          const dx = xNorm - pointer.x;
          const dy = baseY / Math.max(height, 1) - pointer.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          const influence = Math.max(0, 1 - dist * 2.2);

          const waveA =
            Math.sin(xNorm * 4.8 + time * 0.75 + l * 0.42) *
            (9 + progress * 9);
          const waveB =
            Math.cos(xNorm * 2.6 - time * 0.48 + l * 0.25) * 7;
          const pointerLift = influence * -24 * Math.sin(progress * Math.PI);

          const y = baseY + waveA + waveB + pointerLift;
          if (c === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
        }

        if (isAccent) {
          ctx.strokeStyle = isDark
            ? "rgba(139, 92, 246, 0.28)"
            : "rgba(69, 20, 142, 0.18)";
          ctx.lineWidth = 1.25;
        } else {
          ctx.strokeStyle = isDark
            ? `rgba(255, 255, 255, ${0.045 + progress * 0.035})`
            : `rgba(24, 24, 27, ${0.045 + progress * 0.035})`;
          ctx.lineWidth = 1;
        }
        ctx.stroke();
      }

      // 2. Subtle SGI Orbital Coherence Rings centered softly behind the hero
      const cx = width * (0.5 + (pointer.x - 0.5) * 0.06);
      const cy = height * (0.36 + (pointer.y - 0.42) * 0.05);
      const minDim = Math.min(width, height);

      for (let r = 0; r < 3; r++) {
        const radius = minDim * (0.24 + r * 0.11);
        const startAngle = time * (0.18 - r * 0.05) + r * 1.4;
        const arcLength = Math.PI * (0.85 - r * 0.12);

        ctx.beginPath();
        ctx.arc(cx, cy, radius, startAngle, startAngle + arcLength);
        ctx.strokeStyle = isDark
          ? `rgba(167, 139, 250, ${0.18 - r * 0.04})`
          : `rgba(69, 20, 142, ${0.12 - r * 0.03})`;
        ctx.lineWidth = 1.1;
        ctx.stroke();

        // Subtle orbital node at arc tip
        const tipX = cx + Math.cos(startAngle + arcLength) * radius;
        const tipY = cy + Math.sin(startAngle + arcLength) * radius;
        ctx.beginPath();
        ctx.arc(tipX, tipY, 2.2, 0, Math.PI * 2);
        ctx.fillStyle = isDark
          ? "rgba(167, 139, 250, 0.45)"
          : "rgba(69, 20, 142, 0.35)";
        ctx.fill();
      }

      if (!reducedMotion) {
        time += 0.013;
        animId = window.requestAnimationFrame(draw);
      }
    };

    draw();

    return () => {
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", handlePointerMove);
      if (animId) window.cancelAnimationFrame(animId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}
