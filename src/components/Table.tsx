import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  Circle,
  Ellipse,
  Image,
  Label,
  Layer,
  Line,
  Rect,
  Shape,
  Stage,
  Tag,
  Text,
  Wedge,
} from 'react-konva';
import type Konva from 'konva';
import { useAppStore, type AoeTemplate } from '../state/store';
import { useDataUrlImage } from '../hooks/useDataUrlImage';
import { pickImageDataUrl } from '../lib/image';
import { aoeAngle, aoeLength, CONE_ANGLE, toDeg } from '../lib/aoe';
import {
  cellDistance,
  hexCentersInView,
  hexVertices,
  snapPoint,
  type Point,
  type Viewport,
} from '../lib/grid';
import { hexToRgba, shapeBox, toolKind } from '../lib/draw';
import TokenNode from './TokenNode';
import TokenPanel from './TokenPanel';
import TextNode from './TextNode';
import TextPanel from './TextPanel';
import Swatches from './Swatches';
import { AreaToolbar, InkToolbar, MeasureToolbar, ModeToolbar } from './InkTools';

const MIN_SCALE = 0.2;
const MAX_SCALE = 6;
const DOT_SPACING = 40;

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

const viewportOf = (stage: Konva.Stage): Viewport => {
  const scale = stage.scaleX();
  const pos = stage.position();
  return {
    left: (0 - pos.x) / scale,
    top: (0 - pos.y) / scale,
    right: (stage.width() - pos.x) / scale,
    bottom: (stage.height() - pos.y) / scale,
  };
};

export default function Table() {
  const containerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<Konva.Stage>(null);
  const centered = useRef(false);
  const pinch = useRef<{ center: Point | null; dist: number }>({ center: null, dist: 0 });
  const drawing = useRef<number[] | null>(null);
  const liveLineRef = useRef<Konva.Line>(null);
  const multiTouch = useRef(false);
  const erasing = useRef(false);
  const measuring = useRef(false);
  const measureAnchor = useRef<Point | null>(null);
  const aoeing = useRef(false);
  const aoeOrigin = useRef<Point | null>(null);
  const shapeStart = useRef<Point | null>(null);
  const liveRectRef = useRef<Konva.Rect>(null);
  const liveEllipseRef = useRef<Konva.Ellipse>(null);

  const [size, setSize] = useState<{ w: number; h: number }>(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 0,
    h: typeof window !== 'undefined' ? window.innerHeight : 0,
  }));
  const [zoom, setZoom] = useState(1);

  const gridType = useAppStore((s) => s.gridType);
  const cellSize = useAppStore((s) => s.cellSize);
  const showGrid = useAppStore((s) => s.showGrid);
  const snapEnabled = useAppStore((s) => s.snapEnabled);
  const gridBgColor = useAppStore((s) => s.gridBgColor);
  const gridLineColor = useAppStore((s) => s.gridLineColor);

  const bgImageId = useAppStore((s) => s.bgImageId);
  const bgUrl = useAppStore((s) => (s.bgImageId ? s.images[s.bgImageId] : undefined));
  const bgX = useAppStore((s) => s.bgX);
  const bgY = useAppStore((s) => s.bgY);
  const bgScale = useAppStore((s) => s.bgScale);
  const bgEditing = useAppStore((s) => s.bgEditing);
  const setBgTransform = useAppStore((s) => s.setBgTransform);
  const bgImg = useDataUrlImage(bgUrl);

  const tokens = useAppStore((s) => s.tokens);
  const selectedId = useAppStore((s) => s.selectedId);
  const brush = useAppStore((s) => s.brush);
  const addToken = useAppStore((s) => s.addToken);
  const updateToken = useAppStore((s) => s.updateToken);
  const selectToken = useAppStore((s) => s.selectToken);
  const bringToFront = useAppStore((s) => s.bringToFront);

  const mode = useAppStore((s) => s.mode);
  const inkColor = useAppStore((s) => s.inkColor);
  const inkWidth = useAppStore((s) => s.inkWidth);
  const strokes = useAppStore((s) => s.strokes);
  const addStroke = useAppStore((s) => s.addStroke);
  const removeMark = useAppStore((s) => s.removeMark);
  const drawTool = useAppStore((s) => s.drawTool);
  const fillOn = useAppStore((s) => s.fillOn);
  const shapes = useAppStore((s) => s.shapes);
  const addShape = useAppStore((s) => s.addShape);
  const labels = useAppStore((s) => s.labels);
  const selectedLabelId = useAppStore((s) => s.selectedLabelId);
  const addLabel = useAppStore((s) => s.addLabel);
  const updateLabel = useAppStore((s) => s.updateLabel);
  const selectLabel = useAppStore((s) => s.selectLabel);
  const measure = useAppStore((s) => s.measure);
  const setMeasure = useAppStore((s) => s.setMeasure);

  const aoes = useAppStore((s) => s.aoes);
  const aoeKind = useAppStore((s) => s.aoeKind);
  const aoeColor = useAppStore((s) => s.aoeColor);
  const addAoe = useAppStore((s) => s.addAoe);
  const removeAoe = useAppStore((s) => s.removeAoe);
  const [aoeDraft, setAoeDraft] = useState<AoeTemplate | null>(null);

  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const measure = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (w > 0 && h > 0) setSize((s) => (s.w === w && s.h === h ? s : { w, h }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener('resize', measure);
    window.addEventListener('orientationchange', measure);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
      window.removeEventListener('orientationchange', measure);
    };
  }, []);

  useEffect(() => {
    const stage = stageRef.current;
    if (stage && size.w > 0 && !centered.current) {
      stage.position({ x: size.w / 2, y: size.h / 2 });
      stage.scale({ x: 1, y: 1 });
      stage.batchDraw();
      centered.current = true;
    }
  }, [size]);

  useEffect(() => {
    stageRef.current?.batchDraw();
  }, [gridType, cellSize, showGrid, gridLineColor]);

  const zoomAround = (stage: Konva.Stage, nextScale: number, focal: Point) => {
    const oldScale = stage.scaleX();
    const worldPoint = { x: (focal.x - stage.x()) / oldScale, y: (focal.y - stage.y()) / oldScale };
    const s = clamp(nextScale, MIN_SCALE, MAX_SCALE);
    stage.scale({ x: s, y: s });
    stage.position({ x: focal.x - worldPoint.x * s, y: focal.y - worldPoint.y * s });
    stage.batchDraw();
    setZoom(s);
  };

  const onWheel = (e: Konva.KonvaEventObject<WheelEvent>) => {
    e.evt.preventDefault();
    const stage = stageRef.current;
    const pointer = stage?.getPointerPosition();
    if (!stage || !pointer) return;
    const factor = 1.08;
    zoomAround(stage, stage.scaleX() * (e.evt.deltaY > 0 ? 1 / factor : factor), pointer);
  };

  const relative = (stage: Konva.Stage, clientX: number, clientY: number): Point => {
    const rect = stage.container().getBoundingClientRect();
    return { x: clientX - rect.left, y: clientY - rect.top };
  };

  const onTouchMove = (e: Konva.KonvaEventObject<TouchEvent>) => {
    const stage = stageRef.current;
    if (!stage) return;
    const touches = e.evt.touches;
    if (touches.length === 2) {
      e.evt.preventDefault();
      if (stage.isDragging()) stage.stopDrag();
      stage.draggable(false);
      const p1 = relative(stage, touches[0].clientX, touches[0].clientY);
      const p2 = relative(stage, touches[1].clientX, touches[1].clientY);
      const center = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };
      const dist = Math.hypot(p1.x - p2.x, p1.y - p2.y);
      const prev = pinch.current;
      if (prev.center === null) {
        pinch.current = { center, dist };
        return;
      }
      const oldScale = stage.scaleX();
      const worldPoint = { x: (center.x - stage.x()) / oldScale, y: (center.y - stage.y()) / oldScale };
      const nextScale = clamp(oldScale * (dist / (prev.dist || dist)), MIN_SCALE, MAX_SCALE);
      stage.scale({ x: nextScale, y: nextScale });
      stage.position({ x: center.x - worldPoint.x * nextScale, y: center.y - worldPoint.y * nextScale });
      stage.batchDraw();
      setZoom(nextScale);
      pinch.current = { center, dist };
    }
  };

  const onTouchStart = (e: Konva.KonvaEventObject<TouchEvent>) => {
    // A second finger cancels an in-progress stroke; two-finger = pan/zoom.
    if (e.evt.touches.length >= 2) {
      multiTouch.current = true;
      measuring.current = false;
      if (drawing.current) {
        drawing.current = null;
        liveLineRef.current?.points([]);
        liveLineRef.current?.getLayer()?.batchDraw();
      }
      if (shapeStart.current) hideLiveShape();
      if (aoeing.current) {
        aoeing.current = false;
        aoeOrigin.current = null;
        setAoeDraft(null);
      }
    }
  };

  const onTouchEnd = (e: Konva.KonvaEventObject<TouchEvent>) => {
    const stage = stageRef.current;
    if (!stage) return;
    if (e.evt.touches.length < 2) {
      pinch.current = { center: null, dist: 0 };
      stage.draggable(mode === 'move');
    }
    if (e.evt.touches.length === 0) multiTouch.current = false;
  };

  const eraseAt = (stage: Konva.Stage) => {
    const pos = stage.getPointerPosition();
    if (!pos) return;
    const hit = stage.getIntersection(pos);
    if (hit && hit.id()) removeMark(hit.id());
  };

  const updateLiveShape = (cur: Point) => {
    const start = shapeStart.current;
    if (!start) return;
    const box = shapeBox(start, cur, drawTool);
    if (toolKind(drawTool) === 'rect') {
      liveEllipseRef.current?.visible(false);
      const rect = liveRectRef.current;
      if (rect) {
        rect.position({ x: box.x, y: box.y });
        rect.size({ width: box.w, height: box.h });
        rect.visible(true);
        rect.getLayer()?.batchDraw();
      }
    } else {
      liveRectRef.current?.visible(false);
      const ell = liveEllipseRef.current;
      if (ell) {
        ell.position({ x: box.x + box.w / 2, y: box.y + box.h / 2 });
        ell.radiusX(box.w / 2);
        ell.radiusY(box.h / 2);
        ell.visible(true);
        ell.getLayer()?.batchDraw();
      }
    }
  };

  const hideLiveShape = () => {
    shapeStart.current = null;
    liveRectRef.current?.visible(false);
    liveEllipseRef.current?.visible(false);
    liveRectRef.current?.getLayer()?.batchDraw();
  };

  const measurePoint = (stage: Konva.Stage): Point | null => {
    const p = stage.getRelativePointerPosition();
    if (!p) return null;
    return snapPoint(p.x, p.y, gridType, cellSize, snapEnabled);
  };

  const onPointerDown = () => {
    const stage = stageRef.current;
    if (!stage) return;
    if (mode === 'draw') {
      if (multiTouch.current) return;
      const p = stage.getRelativePointerPosition();
      if (!p) return;
      if (drawTool === 'pen') {
        drawing.current = [p.x, p.y];
        liveLineRef.current?.points(drawing.current);
        liveLineRef.current?.getLayer()?.batchDraw();
      } else {
        shapeStart.current = { x: p.x, y: p.y };
        updateLiveShape(p);
      }
    } else if (mode === 'erase') {
      erasing.current = true;
      eraseAt(stage);
    } else if (mode === 'measure') {
      if (multiTouch.current) return;
      const p = measurePoint(stage);
      if (!p) return;
      measureAnchor.current = p;
      measuring.current = true;
      setMeasure({ a: p, b: p });
    } else if (mode === 'aoe') {
      if (multiTouch.current) return;
      const p = stage.getRelativePointerPosition();
      if (!p) return;
      const origin = snapPoint(p.x, p.y, gridType, cellSize, snapEnabled);
      aoeOrigin.current = origin;
      aoeing.current = true;
      setAoeDraft({ id: 'draft', kind: aoeKind, x: origin.x, y: origin.y, angle: 0, length: 0, color: aoeColor });
    }
  };

  const onPointerMove = () => {
    const stage = stageRef.current;
    if (!stage) return;
    if (mode === 'draw' && !multiTouch.current) {
      const p = stage.getRelativePointerPosition();
      if (!p) return;
      if (drawing.current) {
        drawing.current.push(p.x, p.y);
        liveLineRef.current?.points(drawing.current);
        liveLineRef.current?.getLayer()?.batchDraw();
      } else if (shapeStart.current) {
        updateLiveShape(p);
      }
    } else if (mode === 'erase' && erasing.current) {
      eraseAt(stage);
    } else if (mode === 'measure' && measuring.current && !multiTouch.current && measureAnchor.current) {
      const p = measurePoint(stage);
      if (p) setMeasure({ a: measureAnchor.current, b: p });
    } else if (mode === 'aoe' && aoeing.current && !multiTouch.current && aoeOrigin.current) {
      const p = stage.getRelativePointerPosition();
      if (!p) return;
      const o = aoeOrigin.current;
      setAoeDraft({
        id: 'draft',
        kind: aoeKind,
        x: o.x,
        y: o.y,
        angle: aoeAngle(o, p),
        length: aoeLength(o, p, cellSize),
        color: aoeColor,
      });
    }
  };

  const onPointerUp = () => {
    if (mode === 'draw') {
      if (drawing.current) {
        if (drawing.current.length >= 4) addStroke(inkColor, inkWidth, drawing.current);
        drawing.current = null;
        liveLineRef.current?.points([]);
        liveLineRef.current?.getLayer()?.batchDraw();
      } else if (shapeStart.current) {
        const cur = stageRef.current?.getRelativePointerPosition();
        if (cur) {
          const box = shapeBox(shapeStart.current, cur, drawTool);
          if (box.w >= 4 && box.h >= 4) {
            addShape({
              kind: toolKind(drawTool),
              x: box.x,
              y: box.y,
              w: box.w,
              h: box.h,
              color: inkColor,
              width: inkWidth,
              filled: fillOn,
            });
          }
        }
        hideLiveShape();
      }
    }
    if (mode === 'aoe' && aoeing.current && aoeOrigin.current) {
      const p = stageRef.current?.getRelativePointerPosition();
      const o = aoeOrigin.current;
      if (p && Math.hypot(p.x - o.x, p.y - o.y) > cellSize * 0.3) {
        addAoe({
          kind: aoeKind,
          x: o.x,
          y: o.y,
          angle: aoeAngle(o, p),
          length: aoeLength(o, p, cellSize),
          color: aoeColor,
        });
      }
      aoeOrigin.current = null;
      setAoeDraft(null);
    }
    aoeing.current = false;
    erasing.current = false;
    measuring.current = false;
  };

  // Tap on empty table → deselect, or (in Text mode) drop a new label.
  const onStageTap = (e: Konva.KonvaEventObject<Event>) => {
    if (e.target !== stageRef.current) return;
    if (mode === 'text') {
      const p = stageRef.current?.getRelativePointerPosition();
      if (p) addLabel(p.x, p.y);
    } else {
      selectToken(null);
    }
  };

  const addTokenAtCenter = () => {
    const stage = stageRef.current;
    if (!stage) return;
    const world = {
      x: (size.w / 2 - stage.x()) / stage.scaleX(),
      y: (size.h / 2 - stage.y()) / stage.scaleY(),
    };
    const snapped = snapPoint(world.x, world.y, gridType, cellSize, snapEnabled, brush.size);
    addToken(snapped.x, snapped.y);
  };

  const onTokenDragEnd = (id: string, node: Konva.Node) => {
    const tokenSize = tokens.find((t) => t.id === id)?.size ?? 1;
    const snapped = snapPoint(node.x(), node.y(), gridType, cellSize, snapEnabled, tokenSize);
    // Snap the node imperatively so it always lands on center — even when the
    // snapped value equals the stored one (React would otherwise skip the update).
    node.position(snapped);
    node.getLayer()?.batchDraw();
    updateToken(id, { x: snapped.x, y: snapped.y });
    bringToFront(id);
  };

  const resetView = () => {
    const stage = stageRef.current;
    if (!stage) return;
    stage.position({ x: size.w / 2, y: size.h / 2 });
    stage.scale({ x: 1, y: 1 });
    stage.batchDraw();
    setZoom(1);
  };

  const zoomButton = (factor: number) => {
    const stage = stageRef.current;
    if (!stage) return;
    zoomAround(stage, stage.scaleX() * factor, { x: size.w / 2, y: size.h / 2 });
  };

  const drawSurface = useCallback(
    (ctx: Konva.Context, shape: Konva.Shape) => {
      const stage = shape.getStage();
      if (!stage) return;
      const scale = stage.scaleX();
      const v = viewportOf(stage);

      if (!showGrid) {
        const startX = Math.floor(v.left / DOT_SPACING) * DOT_SPACING;
        const startY = Math.floor(v.top / DOT_SPACING) * DOT_SPACING;
        const r = 1.4 / scale;
        ctx.fillStyle = hexToRgba(gridLineColor, 0.55);
        for (let x = startX; x <= v.right; x += DOT_SPACING) {
          for (let y = startY; y <= v.bottom; y += DOT_SPACING) {
            ctx.beginPath();
            ctx.arc(x, y, r, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        return;
      }

      ctx.lineWidth = 1 / scale;
      ctx.strokeStyle = hexToRgba(gridLineColor, 0.5);
      ctx.beginPath();
      if (gridType === 'square') {
        const S = cellSize;
        const startX = Math.floor(v.left / S) * S;
        const endX = Math.ceil(v.right / S) * S;
        const startY = Math.floor(v.top / S) * S;
        const endY = Math.ceil(v.bottom / S) * S;
        for (let x = startX; x <= endX; x += S) {
          ctx.moveTo(x, v.top);
          ctx.lineTo(x, v.bottom);
        }
        for (let y = startY; y <= endY; y += S) {
          ctx.moveTo(v.left, y);
          ctx.lineTo(v.right, y);
        }
      } else {
        for (const c of hexCentersInView(v, cellSize)) {
          const pts = hexVertices(c.x, c.y, cellSize);
          ctx.moveTo(pts[0], pts[1]);
          for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
          ctx.closePath();
        }
      }
      ctx.stroke();
    },
    [showGrid, gridType, cellSize, gridLineColor],
  );

  const renderAoe = (a: AoeTemplate, key: string, interactive: boolean) => {
    const common = {
      fill: hexToRgba(a.color, 0.28),
      stroke: a.color,
      strokeWidth: 2,
      strokeScaleEnabled: false,
      perfectDrawEnabled: false,
      ...(interactive
        ? {
            onClick: (e: Konva.KonvaEventObject<Event>) => {
              e.cancelBubble = true;
              removeAoe(a.id);
            },
            onTap: (e: Konva.KonvaEventObject<Event>) => {
              e.cancelBubble = true;
              removeAoe(a.id);
            },
          }
        : { listening: false }),
    };
    if (a.kind === 'circle') return <Circle key={key} x={a.x} y={a.y} radius={a.length} {...common} />;
    if (a.kind === 'cone')
      return (
        <Wedge
          key={key}
          x={a.x}
          y={a.y}
          radius={a.length}
          angle={CONE_ANGLE}
          rotation={toDeg(a.angle) - CONE_ANGLE / 2}
          {...common}
        />
      );
    return (
      <Rect
        key={key}
        x={a.x}
        y={a.y}
        width={a.length}
        height={cellSize}
        offsetY={cellSize / 2}
        rotation={toDeg(a.angle)}
        {...common}
      />
    );
  };

  const ordered = [...tokens].sort((a, b) => a.z - b.z);

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 touch-none"
      style={{ backgroundColor: gridBgColor }}
    >
      {size.w > 0 && (
        <Stage
          ref={stageRef}
          width={size.w}
          height={size.h}
          draggable={mode === 'move'}
          onWheel={onWheel}
          onTouchStart={onTouchStart}
          onTouchMove={onTouchMove}
          onTouchEnd={onTouchEnd}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onClick={onStageTap}
          onTap={onStageTap}
        >
          <Layer listening={bgEditing}>
            {bgImageId && bgImg && (
              <Image
                image={bgImg}
                x={bgX}
                y={bgY}
                scaleX={bgScale}
                scaleY={bgScale}
                draggable={bgEditing}
                listening={bgEditing}
                onDragEnd={(e) => setBgTransform({ bgX: e.target.x(), bgY: e.target.y() })}
              />
            )}
          </Layer>
          <Layer listening={false}>
            <Shape sceneFunc={drawSurface} perfectDrawEnabled={false} listening={false} />
            <Line points={[-14, 0, 14, 0]} stroke="rgba(56,189,248,0.65)" strokeWidth={2} listening={false} />
            <Line points={[0, -14, 0, 14]} stroke="rgba(56,189,248,0.65)" strokeWidth={2} listening={false} />
          </Layer>
          <Layer listening={mode === 'erase'}>
            {strokes.map((s) => (
              <Line
                key={s.id}
                id={s.id}
                points={s.points}
                stroke={s.color}
                strokeWidth={s.width}
                lineCap="round"
                lineJoin="round"
                hitStrokeWidth={Math.max(s.width, 16)}
                listening={mode === 'erase'}
                perfectDrawEnabled={false}
              />
            ))}
            {shapes.map((s) =>
              s.kind === 'rect' ? (
                <Rect
                  key={s.id}
                  id={s.id}
                  x={s.x}
                  y={s.y}
                  width={s.w}
                  height={s.h}
                  stroke={s.color}
                  strokeWidth={s.width}
                  fill={s.filled ? hexToRgba(s.color, 0.22) : undefined}
                  hitStrokeWidth={Math.max(s.width, 16)}
                  listening={mode === 'erase'}
                  perfectDrawEnabled={false}
                />
              ) : (
                <Ellipse
                  key={s.id}
                  id={s.id}
                  x={s.x + s.w / 2}
                  y={s.y + s.h / 2}
                  radiusX={s.w / 2}
                  radiusY={s.h / 2}
                  stroke={s.color}
                  strokeWidth={s.width}
                  fill={s.filled ? hexToRgba(s.color, 0.22) : undefined}
                  hitStrokeWidth={Math.max(s.width, 16)}
                  listening={mode === 'erase'}
                  perfectDrawEnabled={false}
                />
              ),
            )}
            <Line
              ref={liveLineRef}
              points={[]}
              stroke={inkColor}
              strokeWidth={inkWidth}
              lineCap="round"
              lineJoin="round"
              listening={false}
              perfectDrawEnabled={false}
            />
            <Rect
              ref={liveRectRef}
              visible={false}
              listening={false}
              stroke={inkColor}
              strokeWidth={inkWidth}
              fill={fillOn ? hexToRgba(inkColor, 0.22) : undefined}
              perfectDrawEnabled={false}
            />
            <Ellipse
              ref={liveEllipseRef}
              radiusX={0}
              radiusY={0}
              visible={false}
              listening={false}
              stroke={inkColor}
              strokeWidth={inkWidth}
              fill={fillOn ? hexToRgba(inkColor, 0.22) : undefined}
              perfectDrawEnabled={false}
            />
          </Layer>
          <Layer listening={mode === 'aoe'}>
            {aoes.map((a) => renderAoe(a, a.id, true))}
            {aoeDraft && aoeDraft.length > 0 && renderAoe(aoeDraft, 'draft', false)}
          </Layer>
          <Layer listening={mode === 'move'}>
            {ordered.map((t) => (
              <TokenNode
                key={t.id}
                token={t}
                selected={t.id === selectedId}
                cellSize={cellSize}
                onSelect={selectToken}
                onDragEnd={onTokenDragEnd}
              />
            ))}
          </Layer>
          <Layer listening={mode === 'text'}>
            {labels.map((l) => (
              <TextNode
                key={l.id}
                label={l}
                selected={l.id === selectedLabelId}
                onSelect={selectLabel}
                onDragEnd={(id, node) => updateLabel(id, { x: node.x(), y: node.y() })}
              />
            ))}
          </Layer>
          {mode === 'measure' && measure && (
            <Layer listening={false}>
              <Line
                points={[measure.a.x, measure.a.y, measure.b.x, measure.b.y]}
                stroke="#38bdf8"
                strokeWidth={2 / zoom}
                dash={[8 / zoom, 6 / zoom]}
              />
              <Circle x={measure.a.x} y={measure.a.y} radius={5 / zoom} fill="#38bdf8" />
              <Circle x={measure.b.x} y={measure.b.y} radius={5 / zoom} fill="#38bdf8" />
              <Label x={(measure.a.x + measure.b.x) / 2} y={(measure.a.y + measure.b.y) / 2}>
                <Tag fill="#0b1220" cornerRadius={4 / zoom} />
                <Text
                  text={`${cellDistance(measure.a, measure.b, gridType, cellSize)}`}
                  fontSize={15 / zoom}
                  fontStyle="bold"
                  fill="#e2e8f0"
                  padding={5 / zoom}
                />
              </Label>
            </Layer>
          )}
        </Stage>
      )}

      <GridControls />

      {/* Zoom: compact vertical stack — top-right in portrait, bottom-left in landscape */}
      <div className="pointer-events-auto absolute right-3 top-3 flex w-10 flex-col items-stretch gap-1 overflow-hidden rounded-xl bg-slate-800/85 backdrop-blur landscape:right-auto landscape:top-auto landscape:bottom-3 landscape:left-3">
        <button
          aria-label="Zoom in"
          onClick={() => zoomButton(1.2)}
          className="h-10 text-2xl leading-none text-slate-200 active:bg-slate-700"
        >
          +
        </button>
        <span className="text-center text-[10px] font-medium tabular-nums text-slate-400">
          {Math.round(zoom * 100)}%
        </span>
        <button
          aria-label="Zoom out"
          onClick={() => zoomButton(1 / 1.2)}
          className="h-10 text-2xl leading-none text-slate-200 active:bg-slate-700"
        >
          −
        </button>
        <button
          aria-label="Reset view"
          onClick={resetView}
          className="h-10 border-t border-slate-700/70 text-base leading-none text-slate-300 active:bg-slate-700"
        >
          ⌂
        </button>
      </div>

      {/* Controls: bottom-center in portrait; a right-docked side column in
          landscape (keeps the short height clear for the map). Pure CSS via the
          `landscape:` variant so it flips instantly on rotation. */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center gap-2 p-3 landscape:inset-x-auto landscape:right-0 landscape:top-12 landscape:w-[min(360px,46vw)] landscape:justify-center landscape:p-2">
        {mode === 'move' && <TokenPanel onAdd={addTokenAtCenter} />}
        {mode === 'measure' && <MeasureToolbar />}
        {(mode === 'draw' || mode === 'erase') && <InkToolbar />}
        {mode === 'text' && <TextPanel />}
        {mode === 'aoe' && <AreaToolbar />}
        <ModeToolbar />
      </div>
    </div>
  );
}

function GridControls() {
  const { gridType, cellSize, showGrid, snapEnabled, gridBgColor, gridLineColor } = useAppStore();
  const { setGridType, nudgeCellSize, setShowGrid, setSnapEnabled, setGridBgColor, setGridLineColor } =
    useAppStore();
  const bgImageId = useAppStore((s) => s.bgImageId);
  const bgScale = useAppStore((s) => s.bgScale);
  const bgEditing = useAppStore((s) => s.bgEditing);
  const addImage = useAppStore((s) => s.addImage);
  const setBackgroundImage = useAppStore((s) => s.setBackgroundImage);
  const setBgTransform = useAppStore((s) => s.setBgTransform);
  const setBgEditing = useAppStore((s) => s.setBgEditing);
  const removeBackground = useAppStore((s) => s.removeBackground);
  const [open, setOpen] = useState(false);
  const [showColors, setShowColors] = useState(false);
  const [showBg, setShowBg] = useState(false);

  const importBg = async () => {
    const url = await pickImageDataUrl();
    if (url) {
      const id = await addImage(url);
      setBackgroundImage(id);
    }
  };

  const seg = (active: boolean) =>
    `flex-1 rounded-md px-2 py-1 text-xs font-medium ${active ? 'bg-sky-600 text-white' : 'text-slate-300'}`;
  const chip = (active: boolean) =>
    `rounded-md px-2 py-1 text-xs font-medium ${active ? 'bg-sky-600 text-white' : 'bg-slate-700/70 text-slate-300'}`;

  return (
    <div
      className={`pointer-events-auto absolute left-3 top-3 space-y-2 rounded-xl bg-slate-800/85 p-2 text-slate-200 shadow-lg backdrop-blur ${
        open ? 'w-44' : ''
      }`}
    >
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex h-8 w-full items-center gap-2 rounded-md px-1.5 text-xs font-medium text-slate-200 active:bg-slate-700/50"
      >
        <span className="text-sm text-slate-400">⊞</span>
        <span className="whitespace-nowrap">
          {gridType === 'hex' ? 'Hex' : 'Square'} · {cellSize}
        </span>
        <span className="ml-auto text-slate-400">{open ? '▴' : '▾'}</span>
      </button>

      {open && (
        <>
          <div className="flex gap-1 rounded-lg bg-slate-900/60 p-1">
            <button className={seg(gridType === 'square')} onClick={() => setGridType('square')}>
              Square
            </button>
            <button className={seg(gridType === 'hex')} onClick={() => setGridType('hex')}>
              Hex
            </button>
          </div>

          <div className="flex items-center justify-between">
        <span className="text-xs text-slate-400">Cell</span>
        <div className="flex items-center gap-1">
          <button
            aria-label="Smaller cells"
            className="h-7 w-7 rounded-md bg-slate-700/70 text-base leading-none active:bg-slate-600"
            onClick={() => nudgeCellSize(-8)}
          >
            −
          </button>
          <span className="w-8 text-center text-xs tabular-nums">{cellSize}</span>
          <button
            aria-label="Larger cells"
            className="h-7 w-7 rounded-md bg-slate-700/70 text-base leading-none active:bg-slate-600"
            onClick={() => nudgeCellSize(8)}
          >
            +
          </button>
        </div>
      </div>

      <div className="flex gap-1">
        <button className={`flex-1 ${chip(showGrid)}`} onClick={() => setShowGrid(!showGrid)}>
          {showGrid ? 'Grid on' : 'Grid off'}
        </button>
        <button className={`flex-1 ${chip(snapEnabled)}`} onClick={() => setSnapEnabled(!snapEnabled)}>
          {snapEnabled ? 'Snap on' : 'Snap off'}
        </button>
      </div>

      <button
        onClick={() => setShowColors((v) => !v)}
        className="flex w-full items-center justify-between rounded-md px-1 py-0.5 text-xs text-slate-400 active:text-slate-200"
      >
        Colors
        <span>{showColors ? '▴' : '▾'}</span>
      </button>
      {showColors && (
        <div className="space-y-2">
          <div>
            <div className="mb-1 text-[11px] text-slate-400">Board color</div>
            <Swatches value={gridBgColor} onPick={setGridBgColor} />
          </div>
          <div>
            <div className="mb-1 text-[11px] text-slate-400">Grid lines</div>
            <Swatches value={gridLineColor} onPick={setGridLineColor} />
          </div>
        </div>
      )}

      <button
        onClick={() => setShowBg((v) => !v)}
        className="flex w-full items-center justify-between rounded-md px-1 py-0.5 text-xs text-slate-400 active:text-slate-200"
      >
        Background image
        <span>{showBg ? '▴' : '▾'}</span>
      </button>
      {showBg && (
        <div className="space-y-1.5">
          {!bgImageId ? (
            <button
              onClick={importBg}
              className="w-full rounded-md bg-slate-700/70 px-2 py-1 text-xs active:bg-slate-600"
            >
              Import image
            </button>
          ) : (
            <>
              <div className="flex items-center justify-between gap-1">
                <button className={chip(bgEditing)} onClick={() => setBgEditing(!bgEditing)}>
                  {bgEditing ? 'Moving…' : 'Move'}
                </button>
                <div className="flex items-center gap-1">
                  <button
                    aria-label="Shrink background"
                    className="h-7 w-7 rounded-md bg-slate-700/70 text-base leading-none active:bg-slate-600"
                    onClick={() => setBgTransform({ bgScale: Math.max(0.1, +(bgScale / 1.1).toFixed(3)) })}
                  >
                    −
                  </button>
                  <span className="w-10 text-center text-xs tabular-nums">
                    {Math.round(bgScale * 100)}%
                  </span>
                  <button
                    aria-label="Grow background"
                    className="h-7 w-7 rounded-md bg-slate-700/70 text-base leading-none active:bg-slate-600"
                    onClick={() => setBgTransform({ bgScale: Math.min(10, +(bgScale * 1.1).toFixed(3)) })}
                  >
                    +
                  </button>
                </div>
              </div>
              <button
                onClick={removeBackground}
                className="w-full rounded-md bg-slate-700/70 px-2 py-1 text-xs text-slate-300 active:bg-slate-600"
              >
                Remove background
              </button>
            </>
          )}
        </div>
      )}
        </>
      )}
    </div>
  );
}
