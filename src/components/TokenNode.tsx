import { Circle, Group, Image, Label, Rect, Tag, Text } from 'react-konva';
import type Konva from 'konva';
import { useAppStore, type Token } from '../state/store';
import { useDataUrlImage } from '../hooks/useDataUrlImage';

interface Props {
  token: Token;
  selected: boolean;
  cellSize: number;
  onSelect: (id: string) => void;
  onDragEnd: (id: string, node: Konva.Node) => void;
}

function roundRectPath(ctx: Konva.Context, x: number, y: number, w: number, h: number, r: number) {
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Cover-fit (object-fit: cover) an image into a centered box. */
function cover(img: HTMLImageElement, box: number) {
  const scale = Math.max(box / img.width, box / img.height);
  const w = img.width * scale;
  const h = img.height * scale;
  return { x: -w / 2, y: -h / 2, width: w, height: h };
}

/** One token ("mini") on the Table: draggable shape (or art) + face + info chip. */
export default function TokenNode({ token, selected, cellSize, onSelect, onDragEnd }: Props) {
  const span = token.size * cellSize;
  const r = span * 0.42;
  const s = span * 0.84;

  const imgUrl = useAppStore((st) => (token.imageId ? st.images[token.imageId] : undefined));
  const img = useDataUrlImage(imgUrl);
  const hasImg = !!img;

  const labelText = token.label.trim();
  const fieldLines = token.fields
    .map((f) => `${f.key} ${f.value}`.trim())
    .filter(Boolean);
  const fieldsText = fieldLines.join('\n'); // one field per line
  const fs = Math.max(11, cellSize * 0.22);
  const offsetX = (len: number) => (len * fs * 0.5) / 2 + 6;
  const labelOffsetX = offsetX(labelText.length);
  const fieldsMaxLen = fieldLines.reduce((m, l) => Math.max(m, l.length), 0);
  const fieldsOffsetX = offsetX(fieldsMaxLen);
  const labelHeight = fs + 8; // approx one-line tag height

  const handleSelect = (e: Konva.KonvaEventObject<Event>) => {
    e.cancelBubble = true;
    onSelect(token.id);
  };

  const clip = (ctx: Konva.Context) => {
    if (token.shape === 'circle') ctx.arc(0, 0, r, 0, Math.PI * 2, false);
    else roundRectPath(ctx, -s / 2, -s / 2, s, s, s * 0.16);
  };

  return (
    <Group
      x={token.x}
      y={token.y}
      draggable
      onMouseDown={handleSelect}
      onTouchStart={handleSelect}
      onClick={handleSelect}
      onTap={handleSelect}
      onDragEnd={(e) => onDragEnd(token.id, e.target)}
    >
      {selected && (
        <Circle
          radius={span * 0.62}
          stroke="#38bdf8"
          strokeWidth={3}
          dash={[6, 5]}
          listening={false}
        />
      )}

      {token.shape === 'circle' && (
        <Circle radius={r} fill={token.color} stroke="rgba(2,6,23,0.55)" strokeWidth={2} />
      )}
      {token.shape === 'square' && (
        <Rect
          x={-s / 2}
          y={-s / 2}
          width={s}
          height={s}
          cornerRadius={s * 0.16}
          fill={token.color}
          stroke="rgba(2,6,23,0.55)"
          strokeWidth={2}
        />
      )}
      {token.shape === 'pawn' && (
        <Rect
          x={-s / 2}
          y={-s / 2}
          width={s}
          height={s}
          cornerRadius={[s * 0.5, s * 0.5, s * 0.14, s * 0.14]}
          fill={token.color}
          stroke="rgba(2,6,23,0.55)"
          strokeWidth={2}
        />
      )}

      {hasImg && (
        <Group clipFunc={clip} listening={false}>
          <Image image={img} {...cover(img, token.shape === 'circle' ? 2 * r : s)} listening={false} />
        </Group>
      )}

      {token.face && !hasImg && (
        <Text
          text={token.face}
          fontSize={r}
          fontStyle="bold"
          fill="#0b0d10"
          width={2 * r}
          height={2 * r}
          x={-r}
          y={-r}
          align="center"
          verticalAlign="middle"
          listening={false}
        />
      )}

      {labelText && (
        <Label x={-labelOffsetX} y={-span * 0.5 - 4 - labelHeight} listening={false}>
          <Tag fill="rgba(15,23,42,0.9)" cornerRadius={4} />
          <Text text={labelText} fontSize={fs} fontStyle="bold" fill="#e2e8f0" padding={4} />
        </Label>
      )}
      {fieldsText && (
        <Label x={-fieldsOffsetX} y={span * 0.5 + 4} listening={false}>
          <Tag fill="rgba(15,23,42,0.9)" cornerRadius={4} />
          <Text text={fieldsText} fontSize={fs} fill="#e2e8f0" padding={4} lineHeight={1.25} />
        </Label>
      )}
    </Group>
  );
}
