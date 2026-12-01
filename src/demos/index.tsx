// デモタイプ → コンポーネントの対応表。
// 技術データの "demo": { "type": "...", "config": {...} } で指定する。
// 新しいデモを追加したら、ここと src/types.ts の DemoType に登録する。
import type { ComponentType } from 'react';
import type { DemoConfig, DemoType } from '../types';
import { PhysBoneDemo } from './PhysBoneDemo';
import { ConstraintDemo } from './ConstraintDemo';
import { ContactDemo } from './ContactDemo';
import { LineDemo, ParticleDemo, TrailDemo } from './EffectsDemos';
import { AnimatorDemo, BlendTreeDemo, ParameterDriverDemo } from './AnimatorDemos';
import { LayersDemo, MenuToggleDemo } from './MenuDemos';
import { BlendShapeDemo, HeadChopDemo, HierarchyDemo, MaterialDemo, MergeArmatureDemo, TransformDemo } from './ObjectDemos';
import { AudioDemo, RaycastDemo, RigidbodyDemo } from './PhysicsDemos';

type DemoComp = ComponentType<{ config?: Record<string, unknown> }>;

export const DEMOS: Record<DemoType, DemoComp> = {
  physbone: PhysBoneDemo,
  constraint: ConstraintDemo,
  contact: ContactDemo,
  particle: ParticleDemo,
  trail: TrailDemo,
  line: LineDemo,
  animator: AnimatorDemo,
  'parameter-driver': ParameterDriverDemo,
  blendtree: BlendTreeDemo,
  'menu-toggle': MenuToggleDemo,
  layers: LayersDemo,
  blendshape: BlendShapeDemo,
  transform: TransformDemo,
  hierarchy: HierarchyDemo,
  material: MaterialDemo,
  'merge-armature': MergeArmatureDemo,
  headchop: HeadChopDemo,
  raycast: RaycastDemo,
  rigidbody: RigidbodyDemo,
  audio: AudioDemo,
};

export default function DemoView({ demo }: { demo: DemoConfig }) {
  const C = DEMOS[demo.type];
  if (!C) return <p className="text-sm text-red-300">デモタイプ「{demo.type}」は未対応です。</p>;
  return <C key={`${demo.type}:${JSON.stringify(demo.config ?? {})}`} config={demo.config} />;
}
