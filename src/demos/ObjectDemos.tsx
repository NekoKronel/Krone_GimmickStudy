// Transform / 親子関係 / BlendShape / Material / Merge Armature / Head Chop のデモ
import { useRef, useState } from 'react';
import { Btn, DemoShell, Row, Select, Slider, StatusChip, Toggle, useSvgDrag } from './common';

/* ---------- Transform ---------- */
export function TransformDemo() {
  const [px, setPx] = useState(0);
  const [py, setPy] = useState(0);
  const [rot, setRot] = useState(0);
  const [scale, setScale] = useState(1);
  return (
    <DemoShell
      status={<StatusChip on>Position ({px.toFixed(1)}, {py.toFixed(1)}) / Rotation {rot}° / Scale {scale.toFixed(2)}</StatusChip>}
      controls={
        <>
          <Slider label="Position X" value={px} min={-3} max={3} step={0.1} onChange={setPx} />
          <Slider label="Position Y" value={py} min={-2} max={2} step={0.1} onChange={setPy} />
          <Slider label="Rotation Z" value={rot} min={-180} max={180} step={1} onChange={setRot} fmt={(v) => `${v}°`} />
          <Slider label="Scale" value={scale} min={0} max={2} onChange={setScale} />
          <Row><Btn onClick={() => { setPx(0); setPy(0); setRot(0); setScale(1); }}>Reset</Btn></Row>
        </>
      }
      caption="Transform は位置・回転・大きさの 3 つの情報です。Scale を 0 にすると見えなくなります（表示切替の代用として使われることもありますが、コンポーネントは動き続けます）。"
    >
      <svg viewBox="-200 -150 400 300" className="h-[320px] w-full">
        <line x1={-200} x2={200} y1={0} y2={0} stroke="#334155" />
        <line y1={-150} y2={150} x1={0} x2={0} stroke="#334155" />
        <g transform={`translate(${px * 50} ${-py * 50}) rotate(${-rot}) scale(${scale})`}>
          <rect x={-30} y={-30} width={60} height={60} rx={8} fill="rgba(59,130,246,0.3)" stroke="#3b82f6" strokeWidth={2} />
          <line x1={0} y1={0} x2={45} y2={0} stroke="#ef4444" strokeWidth={3} />
          <line x1={0} y1={0} x2={0} y2={-45} stroke="#22c55e" strokeWidth={3} />
          <text x={48} y={4} fontSize={11} fill="#ef4444">X</text>
          <text x={-4} y={-50} fontSize={11} fill="#22c55e">Y</text>
        </g>
        <text x={-190} y={-134} fontSize={11} fill="#7d8bab">赤 = X 軸 / 緑 = Y 軸（オブジェクトのローカル軸）</text>
      </svg>
    </DemoShell>
  );
}

/* ---------- 親子関係 / GameObject Active ---------- */
export function HierarchyDemo({ config }: { config?: Record<string, unknown> }) {
  const activeMode = config?.mode === 'active';
  const [parentPos, setParentPos] = useState({ x: 150, y: 150 });
  const [rot, setRot] = useState(0);
  const [isChild, setIsChild] = useState(true);
  const [activeParent, setActiveParent] = useState(true);
  const [activeChild, setActiveChild] = useState(true);
  const svg = useRef<SVGSVGElement>(null);
  const { start, handlers } = useSvgDrag(svg, (p) => setParentPos({ x: Math.max(30, Math.min(370, p.x)), y: Math.max(30, Math.min(270, p.y)) }));
  const local = { x: 70, y: -20 };
  const r = (rot * Math.PI) / 180;
  const childWorld = isChild ? { x: parentPos.x + local.x * Math.cos(r) - local.y * Math.sin(r), y: parentPos.y + local.x * Math.sin(r) + local.y * Math.cos(r) } : { x: 220, y: 130 };
  const childVisible = activeChild && (!isChild || activeParent);
  return (
    <DemoShell
      status={<><StatusChip on={isChild}>{isChild ? 'Hand > Item（子）' : 'Item は独立'}</StatusChip>{activeMode && <StatusChip on={childVisible} color="#f97316">Item: {childVisible ? '表示' : '非表示'}</StatusChip>}</>}
      controls={
        <>
          <Toggle label="Item を Hand の子にする" value={isChild} onChange={setIsChild} />
          <Slider label="Hand の Rotation" value={rot} min={-180} max={180} step={1} onChange={setRot} fmt={(v) => `${v}°`} />
          <Toggle label="Hand: Active" value={activeParent} onChange={setActiveParent} />
          <Toggle label="Item: Active" value={activeChild} onChange={setActiveChild} />
          <div className="px-3 py-2 font-mono text-[11px] leading-5 text-[#c9cfde]">
            <div>▼ Avatar</div>
            <div className="pl-3">▼ Armature</div>
            <div className={`pl-6 ${activeParent ? '' : 'opacity-40'}`}>{isChild ? '▼' : '•'} Hand</div>
            {isChild && <div className={`pl-9 ${childVisible ? 'text-orange-300' : 'opacity-40'}`}>• Item</div>}
            {!isChild && <div className={`pl-3 ${activeChild ? 'text-orange-300' : 'opacity-40'}`}>• Item</div>}
          </div>
        </>
      }
      caption={activeMode ? 'GameObject の Active を OFF にすると、その子孫もまとめて無効（非表示）になります。親（Hand）を OFF にすると、子の Item の Active が ON のままでも表示されません。' : '青い Hand（親）をドラッグ・回転させてみましょう。Item が Hand の子なら一緒に動き、子でなければその場に残ります。アバターの手にアイテムを持たせる基本の仕組みです。'}
    >
      <svg ref={svg} viewBox="0 0 400 300" className="h-[320px] w-full touch-none" {...handlers}>
        {isChild && <line x1={parentPos.x} y1={parentPos.y} x2={childWorld.x} y2={childWorld.y} stroke="#64748b" strokeDasharray="4 4" />}
        <g transform={`translate(${parentPos.x} ${parentPos.y}) rotate(${rot})`} onPointerDown={start('p')} style={{ cursor: 'grab' }} opacity={activeParent ? 1 : 0.3}>
          <rect x={-26} y={-18} width={52} height={36} rx={14} fill="rgba(59,130,246,0.3)" stroke="#3b82f6" strokeWidth={2} />
          <text y={4} textAnchor="middle" fontSize={11} fill="#93c5fd" fontWeight={700}>Hand</text>
        </g>
        <g transform={`translate(${childWorld.x} ${childWorld.y}) rotate(${isChild ? rot : 0})`} opacity={childVisible ? 1 : 0.15}>
          <rect x={-20} y={-12} width={40} height={24} rx={5} fill="rgba(249,115,22,0.3)" stroke="#f97316" strokeWidth={2} strokeDasharray={childVisible ? undefined : '4 3'} />
          <text y={4} textAnchor="middle" fontSize={11} fill="#fdba74">Item</text>
        </g>
      </svg>
    </DemoShell>
  );
}

/* ---------- BlendShape / Blendshape Sync ---------- */
export function BlendShapeDemo({ config }: { config?: Record<string, unknown> }) {
  const sync = Boolean(config?.sync);
  const [smile, setSmile] = useState(0);
  const [blink, setBlink] = useState(0);
  const [mouth, setMouth] = useState(0);
  const [bust, setBust] = useState(30);
  const [syncOn, setSyncOn] = useState(true);
  const s = smile / 100;
  const b = blink / 100;
  const m = mouth / 100;
  if (sync) {
    const cloth = syncOn ? bust : 30;
    return (
      <DemoShell
        status={<><StatusChip on>Body: Bust = {bust}</StatusChip><StatusChip on={syncOn} color="#22c55e">Outfit: Bust = {cloth}</StatusChip></>}
        controls={
          <>
            <Slider label="Body / Bust" value={bust} min={0} max={100} step={1} onChange={setBust} />
            <Toggle label="MA Blendshape Sync" value={syncOn} onChange={setSyncOn} />
          </>
        }
        caption="本体（Body）のシェイプキーを動かしてみましょう。Blendshape Sync が ON なら、衣装の同名シェイプキーも自動で同じ値になり、貫通しません。OFF だと衣装が追従せず、体が衣装を突き抜けます（赤い部分）。"
      >
        <svg viewBox="0 0 400 300" className="h-[320px] w-full">
          <g transform="translate(200 60)">
            <circle r={30} fill="#fde7d4" />
            <path d={`M-40 50 Q ${-50 - bust * 0.3} 110 -36 170 L 36 170 Q ${50 + bust * 0.3} 110 40 50 Z`} fill={bust > cloth + 8 ? '#fca5a5' : '#fde7d4'} />
            <path d={`M-44 48 Q ${-54 - cloth * 0.3} 110 -40 172 L 40 172 Q ${54 + cloth * 0.3} 110 44 48 Z`} fill="rgba(34,197,94,0.55)" stroke="#22c55e" strokeWidth={2} />
            <text y={200} textAnchor="middle" fontSize={11} fill="#86efac">衣装（Outfit メッシュ）</text>
          </g>
        </svg>
      </DemoShell>
    );
  }
  return (
    <DemoShell
      status={<StatusChip on={smile + blink + mouth > 0}>smile {smile} / blink {blink} / mouth_a {mouth}</StatusChip>}
      controls={
        <>
          <Slider label="smile" value={smile} min={0} max={100} step={1} onChange={setSmile} />
          <Slider label="blink" value={blink} min={0} max={100} step={1} onChange={setBlink} />
          <Slider label="mouth_a" value={mouth} min={0} max={100} step={1} onChange={setMouth} />
          <Row>
            <Btn onClick={() => { setSmile(100); setBlink(70); setMouth(30); }}>😊 笑顔プリセット</Btn>
            <Btn onClick={() => { setSmile(0); setBlink(0); setMouth(0); }}>リセット</Btn>
          </Row>
        </>
      }
      caption="BlendShape（シェイプキー）は、あらかじめ作られた形へ 0〜100 で変形させます。表情ギミックは、アニメーションでこれらの値を切り替えて作ります（例: ハンドサインで smile=100）。"
    >
      <svg viewBox="-100 -80 200 160" className="h-[320px] w-full">
        <circle r={62} fill="#fde7d4" />
        <path d="M-64 -8 q64 -100 128 0 q-20 -30 -64 -40 q-44 10 -64 40z" fill="#7c3aed" />
        {[-24, 24].map((x) => (
          <g key={x} transform={`translate(${x} 0)`}>
            <ellipse rx={10} ry={Math.max(1, 12 * (1 - b))} fill="#1f2937" />
            {b < 0.6 && <circle cx={3} cy={-3} r={3} fill="#fff" opacity={1 - b} />}
            {b >= 0.6 && <path d={`M-11 0 q11 ${s * 8} 22 0`} stroke="#1f2937" strokeWidth={3} fill="none" />}
          </g>
        ))}
        <ellipse cx={-38} cy={20} rx={10} ry={5} fill="#f472b6" opacity={s * 0.6} />
        <ellipse cx={38} cy={20} rx={10} ry={5} fill="#f472b6" opacity={s * 0.6} />
        <path d={`M-18 ${30 - s * 4} Q 0 ${30 + s * 14 + m * 18} 18 ${30 - s * 4} Q 0 ${30 + s * 4 + m * 4} -18 ${30 - s * 4}`} fill="#9f1239" stroke="#9f1239" strokeWidth={2} />
      </svg>
    </DemoShell>
  );
}

/* ---------- Material / Shader / Material Setter ---------- */
const MATS = [
  { name: 'Mat_Black', color: '#1f2937', em: '#000000' },
  { name: 'Mat_White', color: '#e5e7eb', em: '#000000' },
  { name: 'Mat_Neon', color: '#4c1d95', em: '#22d3ee' },
];
export function MaterialDemo({ config }: { config?: Record<string, unknown> }) {
  const mode = (config?.mode as string) ?? 'property';
  const [hue, setHue] = useState(270);
  const [emission, setEmission] = useState(0);
  const [smooth, setSmooth] = useState(0.5);
  const [dissolve, setDissolve] = useState(0);
  const [mat, setMat] = useState(0);
  const swap = mode === 'swap';
  const shader = mode === 'shader';
  const base = swap ? MATS[mat].color : `hsl(${hue} 65% 55%)`;
  const em = swap ? MATS[mat].em : `hsl(${hue} 90% 65%)`;
  const emAmt = swap ? (MATS[mat].em === '#000000' ? 0 : 0.8) : emission;
  return (
    <DemoShell
      status={<StatusChip on>{swap ? `Material: ${MATS[mat].name}` : `_Color: hsl(${hue})`}</StatusChip>}
      controls={
        swap ? (
          <>
            <Select label="Material（MA Material Setter）" value={String(mat)} options={MATS.map((m, i) => [String(i), m.name] as [string, string])} onChange={(v) => setMat(Number(v))} />
            <div className="px-3 py-2 text-[11px] text-[#8a92a8]">メニュー項目に反応して、レンダラーのマテリアル枠を丸ごと差し替えます。</div>
          </>
        ) : (
          <>
            <Slider label="Color（色相）" value={hue} min={0} max={360} step={1} onChange={setHue} />
            <Slider label="Emission" value={emission} min={0} max={1} onChange={setEmission} />
            <Slider label="Smoothness" value={smooth} min={0} max={1} onChange={setSmooth} />
            {shader && <Slider label="Dissolve（シェーダー機能）" value={dissolve} min={0} max={1} onChange={setDissolve} />}
          </>
        )
      }
      caption={swap ? 'マテリアルを差し替えると、色だけでなく質感や発光の設定もまとめて変わります。' : `マテリアルのプロパティ（色・発光・光沢）をアニメーションで変えると色変えギミックになります。${shader ? 'シェーダーが持つ機能（例: ディゾルブ）も、そのプロパティを動かすことで演出に使えます。' : ''}`}
    >
      <svg viewBox="-100 -80 200 160" className="h-[320px] w-full">
        <defs>
          <radialGradient id="matg" cx="35%" cy="30%" r="75%">
            <stop offset="0" stopColor="#ffffff" stopOpacity={0.25 + smooth * 0.6} />
            <stop offset={0.15 + (1 - smooth) * 0.3} stopColor={base} />
            <stop offset="1" stopColor="#000" stopOpacity={0.9} />
          </radialGradient>
          <filter id="emg"><feGaussianBlur stdDeviation="8" /></filter>
          <mask id="dis">
            <rect x={-100} y={-80} width={200} height={160} fill="white" />
            {Array.from({ length: 40 }).map((_, i) => {
              const x = ((i * 37) % 120) - 60;
              const y = ((i * 53) % 120) - 60;
              return <circle key={i} cx={x} cy={y} r={dissolve * 22 * (((i * 7) % 5) / 5 + 0.4)} fill="black" />;
            })}
          </mask>
        </defs>
        {emAmt > 0 && <circle r={62} fill={em} opacity={emAmt * 0.8} filter="url(#emg)" />}
        <g mask={shader ? 'url(#dis)' : undefined}>
          <circle r={56} fill="url(#matg)" />
          {emAmt > 0 && <circle r={56} fill={em} opacity={emAmt * 0.35} />}
        </g>
      </svg>
    </DemoShell>
  );
}

/* ---------- Merge Armature / Bone Proxy ---------- */
export function MergeArmatureDemo({ config }: { config?: Record<string, unknown> }) {
  const proxy = config?.mode === 'proxy';
  const [built, setBuilt] = useState(false);
  const [mode, setMode] = useState('AsChildAtRoot');
  const avatar = ['Hips', 'Spine', 'Chest', 'Neck', 'Head'];
  const outfit = ['Hips', 'Spine', 'Chest'];
  return (
    <DemoShell
      status={<StatusChip on={built}>{built ? 'ビルド後（アップロード時の状態）' : 'ビルド前（エディタ上の状態）'}</StatusChip>}
      controls={
        <>
          <Row>
            <Btn onClick={() => setBuilt(false)} active={!built}>ビルド前</Btn>
            <Btn onClick={() => setBuilt(true)} active={built}>▶ ビルド</Btn>
          </Row>
          {proxy && <Select label="Attachment Mode" value={mode} options={['AsChildAtRoot', 'AsChildKeepWorldPose', 'AsChildKeepRotation', 'AsChildKeepPosition']} onChange={setMode} />}
          <div className="px-3 py-2 text-[11px] leading-relaxed text-[#8a92a8]">
            {proxy
              ? mode === 'AsChildAtRoot'
                ? 'AsChildAtRoot: ボーンの原点に移動する（位置・回転をリセット）。'
                : mode === 'AsChildKeepWorldPose'
                  ? 'AsChildKeepWorldPose: 今の見た目の位置・回転を保ったまま子になる。'
                  : mode === 'AsChildKeepRotation'
                    ? 'AsChildKeepRotation: 回転を保ち、位置はボーンに合わせる。'
                    : 'AsChildKeepPosition: 位置を保ち、回転はボーンに合わせる。'
              : '衣装のボーン名（Prefix/Suffix を除く）がアバターのボーン名と一致すると、ビルド時に統合されます。'}
          </div>
        </>
      }
      caption={proxy ? 'MA Bone Proxy は、ビルド時にオブジェクトを指定したボーン（ここでは Head）の子へ移動させます。元のアバターは書き換えません（非破壊）。' : 'MA Merge Armature は、ビルド時に衣装のボーンをアバターの同名ボーンへ統合します。元のアバターは書き換えないので、衣装を外すのもオブジェクトを消すだけです。'}
    >
      <div className="grid h-[320px] grid-cols-2 gap-3 p-4 font-mono text-[12px]">
        <div className="rounded-lg border border-blue-500/40 bg-blue-500/5 p-3">
          <p className="mb-2 font-sans text-xs font-bold text-blue-300">Avatar / Armature</p>
          {avatar.map((b, i) => (
            <div key={b} style={{ paddingLeft: i * 12 }} className="leading-6 text-ink-300">
              ▸ {b}
              {built && !proxy && outfit.includes(b) && <span className="fade-up ml-1 rounded bg-emerald-500/20 px-1 text-emerald-300">+ Outfit_{b}</span>}
              {built && proxy && b === 'Head' && <span className="fade-up ml-1 rounded bg-emerald-500/20 px-1 text-emerald-300">+ Hat</span>}
            </div>
          ))}
        </div>
        <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/5 p-3" style={{ opacity: built ? 0.35 : 1, transition: 'opacity .3s' }}>
          {proxy ? (
            <>
              <p className="mb-2 font-sans text-xs font-bold text-emerald-300">Gimmick Prefab</p>
              <div className="leading-6 text-ink-300">▸ Hat <span className="text-[10px] text-emerald-300">[MA Bone Proxy → Head]</span></div>
            </>
          ) : (
            <>
              <p className="mb-2 font-sans text-xs font-bold text-emerald-300">Outfit / Armature <span className="text-[10px]">[MA Merge Armature]</span></p>
              {outfit.map((b, i) => (
                <div key={b} style={{ paddingLeft: i * 12 }} className="leading-6 text-ink-300">▸ Outfit_{b}</div>
              ))}
            </>
          )}
          {built && <p className="mt-3 font-sans text-[11px] text-ink-400">→ アバター側へ統合されました</p>}
        </div>
      </div>
    </DemoShell>
  );
}

/* ---------- Head Chop ---------- */
export function HeadChopDemo() {
  const [hair, setHair] = useState(1);
  const [enabled, setEnabled] = useState(true);
  const [cond, setCond] = useState<'Always' | 'VR' | 'Desktop'>('Always');
  const [vr, setVr] = useState(true);
  const condOk = cond === 'Always' || (cond === 'VR' ? vr : !vr);
  const visible = enabled && condOk ? hair : 0;
  return (
    <DemoShell
      status={<StatusChip on={visible > 0}>前髪 Scale Factor 適用値: {visible.toFixed(2)}</StatusChip>}
      controls={
        <>
          <Toggle label="VRC Head Chop（有効）" value={enabled} onChange={setEnabled} />
          <Slider label="Target Bones: Hair / Scale Factor" value={hair} min={0} max={1} onChange={setHair} />
          <Select label="Apply Condition" value={cond} options={[['Always', 'Always apply'], ['VR', 'VR only'], ['Desktop', 'Non-VR only']]} onChange={setCond} />
          <Toggle label="（プレイヤーが VR で遊んでいる）" value={vr} onChange={setVr} />
        </>
      }
      caption="左は自分の一人称視点、右はミラー（他の人から見た姿）です。Head Chop は自分の視点で縮めるボーンだけを制御し、他の人やミラーの見た目は変えません。"
    >
      <div className="grid h-[320px] grid-cols-2 gap-3 p-4">
        <div className="relative overflow-hidden rounded-lg border border-ink-600 bg-gradient-to-b from-sky-900/50 to-emerald-900/30">
          <p className="absolute left-2 top-2 text-[11px] text-ink-300">一人称視点</p>
          <svg viewBox="0 0 160 200" className="h-full w-full">
            <rect x={0} y={150} width={160} height={50} fill="#14532d" opacity={0.5} />
            <g style={{ transform: `scaleY(${visible})`, transformOrigin: '80px 0px', transition: 'transform .3s' }}>
              <path d="M0 0 h160 v26 q-20 30 -30 6 q-15 34 -30 4 q-15 34 -30 4 q-15 34 -30 4 q-10 26 -40 -4z" fill="#7c3aed" opacity={0.95} />
            </g>
            <text x={80} y={110} textAnchor="middle" fontSize={11} fill="#e6ebf5">{visible > 0.05 ? '前髪が見える' : '前髪は見えない'}</text>
          </svg>
        </div>
        <div className="relative overflow-hidden rounded-lg border border-ink-600 bg-ink-900">
          <p className="absolute left-2 top-2 text-[11px] text-ink-300">ミラー / 他の人</p>
          <svg viewBox="0 0 160 200" className="h-full w-full">
            <circle cx={80} cy={90} r={40} fill="#fde7d4" />
            <path d="M38 88 q42 -76 84 0 q-10 -6 -14 6 q-10 -14 -20 4 q-12 -16 -22 2 q-10 -14 -20 0 q-4 -10 -8 -12z" fill="#7c3aed" />
            <circle cx={66} cy={98} r={4} fill="#1f2937" />
            <circle cx={94} cy={98} r={4} fill="#1f2937" />
            <text x={80} y={160} textAnchor="middle" fontSize={11} fill="#a7b2cb">常にすべて表示</text>
          </svg>
        </div>
      </div>
    </DemoShell>
  );
}
