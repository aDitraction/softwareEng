/**
 * useCanvas Hook
 *
 * The core drawing engine for the whiteboard. Manages:
 *   - Canvas 2D context and rendering
 *   - Stroke creation from mouse/touch events
 *   - Drawing with pencil and eraser tools
 *   - Undo/redo history
 *   - Remote stroke rendering (from other users)
 *   - Full canvas redraw (for restoring state)
 *
 * This hook is designed to be used by the Canvas component and orchestrated
 * by the WhiteboardPage which connects it to Socket.IO events.
 */

import { useRef, useState, useCallback } from 'react';
import type { Point, Stroke, ToolType } from '../types';

/** Generate a unique ID for each stroke */
function generateStrokeId(): string {
  return `stroke-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
}

interface UseCanvasOptions {
  /** Called when a new stroke starts */
  onStrokeStart?: (stroke: Stroke) => void;
  /** Called when points are added to the current stroke */
  onStrokeUpdate?: (stroke: Stroke) => void;
  /** Called when a stroke is completed */
  onStrokeEnd?: (stroke: Stroke) => void;
}

export function useCanvas(options: UseCanvasOptions = {}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Drawing state
  const [isDrawing, setIsDrawing] = useState(false);
  const [tool, setTool] = useState<ToolType>('pencil');
  const [color, setColor] = useState('#ffffff');
  const [brushSize, setBrushSize] = useState(3);

  // Stroke history for undo/redo
  const strokesRef = useRef<Stroke[]>([]);
  const undoStackRef = useRef<Stroke[]>([]);
  const currentStrokeRef = useRef<Stroke | null>(null);

  // Force re-render counter (used to update undo/redo button states)
  const [, setRenderCount] = useState(0);
  const forceUpdate = useCallback(() => setRenderCount((c) => c + 1), []);

  /**
   * Get the 2D rendering context from the canvas.
   */
  const getContext = useCallback((): CanvasRenderingContext2D | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    return canvas.getContext('2d');
  }, []);

  /**
   * Draw a single stroke on the canvas.
   * This renders all the points in the stroke as a smooth line.
   */
  const drawStroke = useCallback(
    (ctx: CanvasRenderingContext2D, stroke: Stroke) => {
      if (stroke.points.length < 2) return;

      ctx.save();

      // Configure the drawing style
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = stroke.width;

      if (stroke.type === 'eraser') {
        // Eraser: uses destination-out to remove pixels
        ctx.globalCompositeOperation = 'destination-out';
        ctx.strokeStyle = 'rgba(0,0,0,1)';
      } else {
        // Pencil: normal drawing
        ctx.globalCompositeOperation = 'source-over';
        ctx.strokeStyle = stroke.color;
      }

      // Draw the path through all points
      ctx.beginPath();
      ctx.moveTo(stroke.points[0].x, stroke.points[0].y);

      for (let i = 1; i < stroke.points.length; i++) {
        ctx.lineTo(stroke.points[i].x, stroke.points[i].y);
      }

      ctx.stroke();
      ctx.restore();
    },
    []
  );

  /**
   * Clear the canvas and redraw all strokes from history.
   * Called after undo/redo or when restoring state.
   */
  const redrawCanvas = useCallback(() => {
    const ctx = getContext();
    const canvas = canvasRef.current;
    if (!ctx || !canvas) return;

    // Clear the entire canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Redraw all strokes in order
    for (const stroke of strokesRef.current) {
      drawStroke(ctx, stroke);
    }
  }, [getContext, drawStroke]);

  /**
   * Get canvas-relative coordinates from a mouse or touch event.
   */
  const getCanvasPoint = useCallback(
    (clientX: number, clientY: number): Point => {
      const canvas = canvasRef.current;
      if (!canvas) return { x: 0, y: 0 };

      const rect = canvas.getBoundingClientRect();
      return {
        x: clientX - rect.left,
        y: clientY - rect.top,
      };
    },
    []
  );

  // ── Drawing Actions ──

  /**
   * Start a new stroke at the given position.
   */
  const startStroke = useCallback(
    (clientX: number, clientY: number, userId: string) => {
      const point = getCanvasPoint(clientX, clientY);

      const stroke: Stroke = {
        id: generateStrokeId(),
        type: tool,
        color: tool === 'eraser' ? '#000000' : color,
        width: brushSize,
        points: [point],
        userId,
      };

      currentStrokeRef.current = stroke;
      setIsDrawing(true);

      // Clear the redo stack when a new stroke starts
      undoStackRef.current = [];
      forceUpdate();

      options.onStrokeStart?.(stroke);
    },
    [tool, color, brushSize, getCanvasPoint, options, forceUpdate]
  );

  /**
   * Add a point to the current stroke and draw it incrementally.
   */
  const updateStroke = useCallback(
    (clientX: number, clientY: number) => {
      const ctx = getContext();
      const stroke = currentStrokeRef.current;
      if (!ctx || !stroke) return;

      const point = getCanvasPoint(clientX, clientY);
      stroke.points.push(point);

      // Draw only the new segment (not the whole stroke) for performance
      const points = stroke.points;
      if (points.length >= 2) {
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.lineWidth = stroke.width;

        if (stroke.type === 'eraser') {
          ctx.globalCompositeOperation = 'destination-out';
          ctx.strokeStyle = 'rgba(0,0,0,1)';
        } else {
          ctx.globalCompositeOperation = 'source-over';
          ctx.strokeStyle = stroke.color;
        }

        ctx.beginPath();
        ctx.moveTo(points[points.length - 2].x, points[points.length - 2].y);
        ctx.lineTo(point.x, point.y);
        ctx.stroke();
        ctx.restore();
      }

      options.onStrokeUpdate?.(stroke);
    },
    [getContext, getCanvasPoint, options]
  );

  /**
   * Finish the current stroke and add it to history.
   */
  const endStroke = useCallback(() => {
    const stroke = currentStrokeRef.current;
    if (!stroke) return;

    // Only save strokes with at least 2 points
    if (stroke.points.length >= 2) {
      strokesRef.current.push(stroke);
      options.onStrokeEnd?.(stroke);
    }

    currentStrokeRef.current = null;
    setIsDrawing(false);
    forceUpdate();
  }, [options, forceUpdate]);

  // ── Remote Stroke Handling ──

  /**
   * Add a stroke from a remote user and draw it.
   * Used when receiving draw events from Socket.IO.
   */
  const addRemoteStroke = useCallback(
    (stroke: Stroke) => {
      const ctx = getContext();
      if (!ctx) return;

      strokesRef.current.push(stroke);
      drawStroke(ctx, stroke);
      forceUpdate();
    },
    [getContext, drawStroke, forceUpdate]
  );

  /**
   * Draw an in-progress remote stroke (streaming update).
   */
  const drawRemoteStrokeUpdate = useCallback(
    (stroke: Stroke) => {
      const ctx = getContext();
      if (!ctx) return;
      drawStroke(ctx, stroke);
    },
    [getContext, drawStroke]
  );

  // ── Undo / Redo ──

  /**
   * Undo the last stroke.
   */
  const undo = useCallback(() => {
    const strokes = strokesRef.current;
    if (strokes.length === 0) return;

    const lastStroke = strokes.pop()!;
    undoStackRef.current.push(lastStroke);

    redrawCanvas();
    forceUpdate();
  }, [redrawCanvas, forceUpdate]);

  /**
   * Redo the last undone stroke.
   */
  const redo = useCallback(() => {
    const undoStack = undoStackRef.current;
    if (undoStack.length === 0) return;

    const stroke = undoStack.pop()!;
    strokesRef.current.push(stroke);

    redrawCanvas();
    forceUpdate();
  }, [redrawCanvas, forceUpdate]);

  // ── Clear Canvas ──

  /**
   * Clear all strokes from the canvas and history.
   */
  const clearCanvas = useCallback(() => {
    const ctx = getContext();
    const canvas = canvasRef.current;
    if (!ctx || !canvas) return;

    strokesRef.current = [];
    undoStackRef.current = [];
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    forceUpdate();
  }, [getContext, forceUpdate]);

  // ── Load Strokes ──

  /**
   * Load an array of strokes (from the database) and draw them all.
   * Used when opening a board or reconnecting.
   */
  const loadStrokes = useCallback(
    (strokes: Stroke[]) => {
      strokesRef.current = [...strokes];
      undoStackRef.current = [];
      redrawCanvas();
      forceUpdate();
    },
    [redrawCanvas, forceUpdate]
  );

  return {
    // Refs
    canvasRef,

    // State
    isDrawing,
    tool,
    color,
    brushSize,
    canUndo: strokesRef.current.length > 0,
    canRedo: undoStackRef.current.length > 0,

    // Setters
    setTool,
    setColor,
    setBrushSize,

    // Drawing actions
    startStroke,
    updateStroke,
    endStroke,

    // Remote actions
    addRemoteStroke,
    drawRemoteStrokeUpdate,

    // History actions
    undo,
    redo,
    clearCanvas,
    loadStrokes,
    redrawCanvas,
  };
}
