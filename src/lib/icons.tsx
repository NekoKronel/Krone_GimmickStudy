// データ(JSON)から文字列でアイコンを指定するためのマップ。
// 新しいアイコンを使う場合はここに import と登録を追加する（未登録名は Box で表示）。
import {
  Activity, Anchor, Armchair, ArrowLeftRight, ArrowRightToLine, BadgeCheck, Bone, BookCheck, Box, Cable, CircleDot, CircleDotDashed,
  Clapperboard, Cog, Crosshair, Eye, Film, Flame, FolderPlus, Gamepad2, Gem, GitBranch, GitMerge, GraduationCap, Hammer,
  Hand, HandHeart, IdCard, Layers, Layers3, LayoutGrid, Lightbulb, Link, Link2, ListChecks, Move, Move3d, Network,
  PaintBucket, Palette, PenLine, Puzzle, Radar, RefreshCcw, Repeat, Replace, RotateCw, ScanFace, ScanLine,
  Scaling, Send, Shapes, Shield, ShieldAlert, ShieldCheck, ShieldQuestion, Shirt, SlidersHorizontal, Smile, Sparkles, Spline, Square,
  SquareMousePointer, Swords, Target, Timer, ToggleRight, Users, Variable, Volume2, Wand2, Wind, Workflow, Wrench, Zap,
  type LucideIcon,
} from 'lucide-react';

export const ICONS: Record<string, LucideIcon> = {
  Activity, Anchor, Armchair, ArrowLeftRight, ArrowRightToLine, BadgeCheck, Bone, BookCheck, Box, Cable, CircleDot, CircleDotDashed,
  Clapperboard, Cog, Crosshair, Eye, Film, Flame, FolderPlus, Gamepad2, Gem, GitBranch, GitMerge, GraduationCap, Hammer,
  Hand, HandHeart, IdCard, Layers, Layers3, LayoutGrid, Lightbulb, Link, Link2, ListChecks, Move, Move3d, Network,
  PaintBucket, Palette, PenLine, Puzzle, Radar, RefreshCcw, Repeat, Replace, RotateCw, ScanFace, ScanLine,
  Scaling, Send, Shapes, Shield, ShieldAlert, ShieldCheck, ShieldQuestion, Shirt, SlidersHorizontal, Smile, Sparkles, Spline, Square,
  SquareMousePointer, Swords, Target, Timer, ToggleRight, Users, Variable, Volume2, Wand2, Wind, Workflow, Wrench, Zap,
};

export const ICON_NAMES = Object.keys(ICONS).sort();

export function Icon({ name, size = 18, className, style }: { name?: string; size?: number; className?: string; style?: React.CSSProperties }) {
  const C = (name && ICONS[name]) || Box;
  return <C size={size} className={className} style={style} aria-hidden />;
}
