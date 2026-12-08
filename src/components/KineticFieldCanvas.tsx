import * as React from "react";

/**
 * Crisp 60fps acoustic harmonic contour canvas in Sovereign Royal Blue and Slate.
 * Zero decorative particles or dots; responds smoothly to pointer position.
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

    const pointer = { x: 0.56, y: 0.4, tx: 0.56, ty: 0.4 };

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

      pointer.x += (pointer.tx - pointer.x) * 0.04;
      pointer.y += (pointer.ty - pointer.y) * 0.04;

      const lineCount = 14;
      const cols = 48;

      for (let l = 0; l < lineCount; l++) {
        const progress = l / (lineCount - 1);
        const baseY = height * (0.22 + progress * 0.7);
        const isPrimaryWave = l === 4 || l === 7 || l === 10;

        ctx.beginPath();
        for (let c = 0; c <= cols; c++) {
          const xNorm = c / cols;
          const x = xNorm * width;

          const dx = xNorm - pointer.x;
          const dy = baseY / Math.max(height, 1) - pointer.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          const influence = Math.max(0, 1 - dist * 2.1);

          const waveA =
            Math.sin(xNorm * 4.2 + time * 0.65 + l * 0.38) *
            (10 + progress * 8);
          const waveB =
            Math.cos(xNorm * 2.4 - time * 0.42 + l * 0.22) * 6;
          const pointerLift = influence * -20 * Math.sin(progress * Math.PI);

          const y = baseY + waveA + waveB + pointerLift;
          if (c === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
        }

        if (isPrimaryWave) {
          ctx.strokeStyle = isDark
            ? "rgba(91, 118, 255, 0.22)"
            : "rgba(40, 54, 216, 0.14)";
          ctx.lineWidth = 1.25;
        } else {
          ctx.strokeStyle = isDark
            ? `rgba(244, 246, 250, ${0.035 + progress * 0.03})`
            : `rgba(15, 20, 32, ${0.035 + progress * 0.035})`;
          ctx.lineWidth = 0.9;
        }
        ctx.stroke();
      }

      if (!reducedMotion) {
        time += 0.012;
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
