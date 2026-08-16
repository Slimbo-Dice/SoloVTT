import { Label, Tag, Text } from 'react-konva';
import type Konva from 'konva';
import type { TextLabel } from '../state/store';

interface Props {
  label: TextLabel;
  selected: boolean;
  onSelect: (id: string) => void;
  onDragEnd: (id: string, node: Konva.Node) => void;
}

/** A movable typed label on the board (distinct from freehand ink). */
export default function TextNode({ label, selected, onSelect, onDragEnd }: Props) {
  const empty = label.text.trim() === '';
  const display = empty ? 'Text…' : label.text;

  const handleSelect = (e: Konva.KonvaEventObject<Event>) => {
    e.cancelBubble = true;
    onSelect(label.id);
  };

  return (
    <Label
      x={label.x}
      y={label.y}
      draggable
      onMouseDown={handleSelect}
      onTouchStart={handleSelect}
      onClick={handleSelect}
      onTap={handleSelect}
      onDragEnd={(e) => onDragEnd(label.id, e.target)}
    >
      <Tag
        fill="rgba(15,23,42,0.82)"
        cornerRadius={4}
        stroke={selected ? '#38bdf8' : undefined}
        strokeWidth={selected ? 2 : 0}
      />
      <Text
        text={display}
        fontSize={label.fontSize}
        fontStyle="bold"
        fill={empty ? '#94a3b8' : label.color}
        padding={6}
      />
    </Label>
  );
}
