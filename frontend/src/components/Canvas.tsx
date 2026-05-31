/**
 * Canvas Component
 *
 * Renders the HTML5 Canvas element and handles mouse/touch events.
 * The actual drawing logic lives in the useCanvas hook — this component
 * just wires up the DOM events and handles resizing.
 */

import { useEffect, useCallback, useRef } from 'react';

interface CanvasProps {
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  onPointerDown: (x: number, y: number) => void;
  onPointerMove: (x: number, y: number) => void;
  onPointerUp: () => void;
  onCursorMove?: (x: number, y: number) => void;
  redrawCanvas: () => void;
}

export default function Canvas({
  canvasRef,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onCursorMove,
  redrawCanvas,
}: CanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  /**
   * Resize the canvas to fill its container.
   * Called on mount and whenever the window resizes.
   */
  const resizeCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    // Save current canvas content before resizing
    const ctx = canvas.getContext('2d');
    let imageData: ImageData | null = null;
    if (ctx && canvas.width > 0 && canvas.height > 0) {
      imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    }

    // Resize canvas to match container
    canvas.width = container.clientWidth;
    canvas.height = container.clientHeight;

    // Restore content if we had any
    if (imageData && ctx) {
      ctx.putImageData(imageData, 0, 0);
    }

    // Redraw all strokes (putImageData may not cover new areas)
    redrawCanvas();
  }, [canvasRef, redrawCanvas]);

  // Set up resize observer
  useEffect(() => {
    resizeCanvas();

    const handleResize = () => resizeCanvas();
    window.addEventListener('resize', handleResize);

    return () => window.removeEventListener('resize', handleResize);
  }, [resizeCanvas]);

  // ── Mouse Event Handlers ──

  const handleMouseDown = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      e.preventDefault();
      onPointerDown(e.clientX, e.clientY);
    },
    [onPointerDown]
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      // Always emit cursor position for other users
      onCursorMove?.(x, y);

      // Only draw if mouse button is pressed
      if (e.buttons > 0) {
        onPointerMove(e.clientX, e.clientY);
      }
    },
    [canvasRef, onPointerMove, onCursorMove]
  );

  const handleMouseUp = useCallback(() => {
    onPointerUp();
  }, [onPointerUp]);

  // ── Touch Event Handlers ──

  const handleTouchStart = useCallback(
    (e: React.TouchEvent<HTMLCanvasElement>) => {
      e.preventDefault();
      const touch = e.touches[0];
      onPointerDown(touch.clientX, touch.clientY);
    },
    [onPointerDown]
  );

  const handleTouchMove = useCallback(
    (e: React.TouchEvent<HTMLCanvasElement>) => {
      e.preventDefault();
      const touch = e.touches[0];
      onPointerMove(touch.clientX, touch.clientY);
    },
    [onPointerMove]
  );

  const handleTouchEnd = useCallback(
    (e: React.TouchEvent<HTMLCanvasElement>) => {
      e.preventDefault();
      onPointerUp();
    },
    [onPointerUp]
  );

  return (
    <div className="canvas-container" ref={containerRef}>
      <canvas
        ref={canvasRef}
        id="whiteboard-canvas"
        className="whiteboard-canvas"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      />
    </div>
  );
}
