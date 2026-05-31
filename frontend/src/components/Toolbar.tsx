/**
 * Toolbar Component
 *
 * The drawing tools panel for the whiteboard. Provides:
 *   - Pencil / Eraser tool toggle
 *   - Color picker with preset palette
 *   - Brush size slider
 *   - Undo / Redo buttons
 *   - Clear canvas button
 *
 * This component is purely presentational — it receives state and callbacks
 * from the parent (WhiteboardPage) and renders the UI.
 */

import type { ToolType } from '../types';

/** Preset color palette for quick color selection */
const COLOR_PALETTE = [
  '#FFFFFF', '#FF6B6B', '#4ECDC4', '#45B7D1',
  '#96CEB4', '#FFEAA7', '#DDA0DD', '#FF8C42',
  '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E9',
  '#E74C3C', '#2ECC71', '#3498DB', '#F39C12',
];

interface ToolbarProps {
  tool: ToolType;
  color: string;
  brushSize: number;
  canUndo: boolean;
  canRedo: boolean;
  onToolChange: (tool: ToolType) => void;
  onColorChange: (color: string) => void;
  onBrushSizeChange: (size: number) => void;
  onUndo: () => void;
  onRedo: () => void;
  onClear: () => void;
}

export default function Toolbar({
  tool,
  color,
  brushSize,
  canUndo,
  canRedo,
  onToolChange,
  onColorChange,
  onBrushSizeChange,
  onUndo,
  onRedo,
  onClear,
}: ToolbarProps) {
  return (
    <div className="toolbar" id="toolbar">
      {/* ── Tool Selection ── */}
      <div className="toolbar-section">
        <span className="toolbar-label">Tools</span>
        <div className="toolbar-buttons">
          <button
            id="pencil-tool"
            className={`toolbar-btn ${tool === 'pencil' ? 'active' : ''}`}
            onClick={() => onToolChange('pencil')}
            title="Pencil (P)"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
              <path d="m15 5 4 4" />
            </svg>
          </button>
          <button
            id="eraser-tool"
            className={`toolbar-btn ${tool === 'eraser' ? 'active' : ''}`}
            onClick={() => onToolChange('eraser')}
            title="Eraser (E)"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21" />
              <path d="M22 21H7" />
              <path d="m5 11 9 9" />
            </svg>
          </button>
        </div>
      </div>

      {/* ── Color Picker ── */}
      {tool === 'pencil' && (
        <div className="toolbar-section">
          <span className="toolbar-label">Color</span>
          <div className="color-palette">
            {COLOR_PALETTE.map((c) => (
              <button
                key={c}
                className={`color-swatch ${color === c ? 'active' : ''}`}
                style={{ backgroundColor: c }}
                onClick={() => onColorChange(c)}
                title={c}
              />
            ))}
            <input
              type="color"
              id="custom-color"
              value={color}
              onChange={(e) => onColorChange(e.target.value)}
              className="color-input"
              title="Custom color"
            />
          </div>
        </div>
      )}

      {/* ── Brush Size ── */}
      <div className="toolbar-section">
        <span className="toolbar-label">
          Size: {brushSize}px
        </span>
        <input
          type="range"
          id="brush-size"
          min="1"
          max="20"
          value={brushSize}
          onChange={(e) => onBrushSizeChange(parseInt(e.target.value, 10))}
          className="brush-slider"
        />
      </div>

      {/* ── Actions ── */}
      <div className="toolbar-section">
        <span className="toolbar-label">Actions</span>
        <div className="toolbar-buttons">
          <button
            id="undo-btn"
            className="toolbar-btn"
            onClick={onUndo}
            disabled={!canUndo}
            title="Undo (Ctrl+Z)"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 7v6h6" />
              <path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13" />
            </svg>
          </button>
          <button
            id="redo-btn"
            className="toolbar-btn"
            onClick={onRedo}
            disabled={!canRedo}
            title="Redo (Ctrl+Y)"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 7v6h-6" />
              <path d="M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3L21 13" />
            </svg>
          </button>
          <button
            id="clear-btn"
            className="toolbar-btn danger"
            onClick={onClear}
            title="Clear Canvas"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 6h18" />
              <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
              <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
