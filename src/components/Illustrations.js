// Original illustrations for PaisaFlow, drawn with react-native-svg
// (no image files, so they stay sharp on every screen size).
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop } from "react-native-svg";

const G1 = "#10b981";
const G2 = "#34d399";
const DEEP = "#123e34";
const INK = "#0b1016";
const PANEL = "#18232e";
const LINE = "#344251";
const PURPLE = "#a5a0ff";
const AMBER = "#fbbf24";

function Glow({ cx = 120, cy = 100, r = 90 }) {
  return (
    <>
      <Defs>
        <LinearGradient id="glow" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={G1} stopOpacity="0.28" />
          <Stop offset="1" stopColor={G1} stopOpacity="0" />
        </LinearGradient>
      </Defs>
      <Circle cx={cx} cy={cy} r={r} fill="url(#glow)" />
    </>
  );
}

function Coin({ x, y, r = 14, color = AMBER }) {
  return (
    <G>
      <Circle cx={x} cy={y} r={r} fill={color} />
      <Circle cx={x} cy={y} r={r - 4} fill="none" stroke="#fff" strokeOpacity="0.55" strokeWidth={2} />
      <Path d={`M${x - 4} ${y - 5} H${x + 4} M${x - 4} ${y - 1} H${x + 4} M${x - 2} ${y - 5} C${x + 4} ${y - 5} ${x + 4} ${y + 2} ${x - 2} ${y + 2} L${x + 3} ${y + 6}`} stroke="#7c5a06" strokeWidth={1.8} strokeLinecap="round" fill="none" />
    </G>
  );
}

// Wallet with coins flying up: login / welcome
export function WalletArt({ width = 240, height = 190 }) {
  return (
    <Svg width={width} height={height} viewBox="0 0 240 190">
      <Glow />
      <Ellipse cx="120" cy="172" rx="78" ry="8" fill="#000" opacity="0.35" />
      <Rect x="52" y="70" width="136" height="96" rx="18" fill={DEEP} stroke="#285c4b" strokeWidth={2} />
      <Rect x="52" y="58" width="122" height="34" rx="14" fill="#1b5c4a" />
      <Rect x="140" y="100" width="56" height="36" rx="12" fill={G1} />
      <Circle cx="158" cy="118" r="6" fill={INK} />
      <Path d="M70 140 H118" stroke="#3a7962" strokeWidth={6} strokeLinecap="round" />
      <Path d="M70 124 H104" stroke="#3a7962" strokeWidth={6} strokeLinecap="round" />
      <Coin x={92} y={40} r={15} />
      <Coin x={130} y={22} r={12} color={G2} />
      <Coin x={168} y={44} r={10} />
      <Path d="M196 70 C206 58 210 46 208 32" stroke={G2} strokeWidth={3} strokeLinecap="round" fill="none" strokeDasharray="4 6" />
      <Path d="M201 34 L208 28 L213 36" stroke={G2} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </Svg>
  );
}

// Phone scanning a receipt: scan screen / onboarding
export function ScanArt({ width = 240, height = 190 }) {
  return (
    <Svg width={width} height={height} viewBox="0 0 240 190">
      <Glow />
      <Ellipse cx="120" cy="178" rx="70" ry="7" fill="#000" opacity="0.35" />
      {/* receipt */}
      <G rotation="-8" origin="96, 100">
        <Path d="M54 30 H130 V160 L122 154 L114 160 L106 154 L98 160 L90 154 L82 160 L74 154 L66 160 L58 154 L54 158 Z" fill="#e8eef3" />
        <Rect x="66" y="44" width="40" height="7" rx="3" fill="#94a3b8" />
        {[66, 80, 94, 108].map((y) => (
          <G key={y}>
            <Rect x="66" y={y} width="32" height="5" rx="2.5" fill="#cbd5e1" />
            <Rect x="104" y={y} width="16" height="5" rx="2.5" fill="#cbd5e1" />
          </G>
        ))}
        <Rect x="66" y="128" width="26" height="8" rx="3" fill="#334155" />
        <Rect x="100" y="128" width="20" height="8" rx="3" fill={G1} />
      </G>
      {/* phone */}
      <Rect x="122" y="40" width="74" height="132" rx="14" fill={INK} stroke={LINE} strokeWidth={3} />
      <Rect x="129" y="52" width="60" height="96" rx="6" fill={PANEL} />
      <Path d="M135 62 V56 H141 M177 56 H183 V62 M183 138 V144 H177 M141 144 H135 V138" stroke={G2} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <Rect x="133" y="98" width="52" height="3" rx="1.5" fill={G2} />
      <Rect x="133" y="96" width="52" height="7" rx="3.5" fill={G2} opacity="0.25" />
      <Circle cx="159" cy="160" r="5" fill={LINE} />
      {/* sparkle */}
      <Path d="M208 46 L211 54 L219 57 L211 60 L208 68 L205 60 L197 57 L205 54 Z" fill={AMBER} />
      <Path d="M36 76 L38 81 L43 83 L38 85 L36 90 L34 85 L29 83 L34 81 Z" fill={G2} />
    </Svg>
  );
}

// Rising chart with a target: analytics / onboarding
export function GrowthArt({ width = 240, height = 190 }) {
  return (
    <Svg width={width} height={height} viewBox="0 0 240 190">
      <Glow />
      <Rect x="40" y="36" width="160" height="128" rx="18" fill={PANEL} stroke={LINE} strokeWidth={2} />
      {[
        [62, 120, 24],
        [90, 104, 40],
        [118, 90, 54],
        [146, 70, 74],
      ].map(([x, y, h], i) => (
        <Rect key={x} x={x} y={y} width="18" height={h} rx="5" fill={i === 3 ? G1 : "#2a3a49"} />
      ))}
      <Path d="M58 112 C80 104 92 100 104 88 C118 74 132 76 150 58 L174 48" stroke={G2} strokeWidth={4} strokeLinecap="round" fill="none" />
      <Path d="M164 44 L176 47 L172 59" stroke={G2} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <Circle cx="190" cy="40" r="22" fill={PURPLE} opacity="0.18" />
      <Circle cx="190" cy="40" r="14" fill="none" stroke={PURPLE} strokeWidth={3} />
      <Circle cx="190" cy="40" r="6" fill={PURPLE} />
      <Coin x={46} y={150} r={13} />
    </Svg>
  );
}

// Piggy bank: savings goals empty state
export function PiggyArt({ width = 200, height = 150 }) {
  return (
    <Svg width={width} height={height} viewBox="0 0 200 150">
      <Glow cx={100} cy={80} r={70} />
      <Ellipse cx="100" cy="138" rx="56" ry="6" fill="#000" opacity="0.35" />
      <Ellipse cx="100" cy="88" rx="56" ry="42" fill="#f9a8d4" />
      <Circle cx="150" cy="82" r="14" fill="#f472b6" />
      <Circle cx="146" cy="80" r="2.5" fill="#831843" />
      <Circle cx="154" cy="80" r="2.5" fill="#831843" />
      <Circle cx="128" cy="68" r="4" fill="#1f2937" />
      <Path d="M70 50 L78 34 L88 50 Z" fill="#f472b6" />
      <Rect x="66" y="118" width="12" height="16" rx="4" fill="#f472b6" />
      <Rect x="118" y="118" width="12" height="16" rx="4" fill="#f472b6" />
      <Rect x="86" y="48" width="28" height="6" rx="3" fill="#831843" />
      <Coin x={100} y={24} r={13} />
      <Path d="M44 86 C34 86 32 74 40 72" stroke="#f472b6" strokeWidth={4} strokeLinecap="round" fill="none" />
    </Svg>
  );
}

// Chat bubbles with sparkle: AI assistant
export function ChatArt({ width = 200, height = 150 }) {
  return (
    <Svg width={width} height={height} viewBox="0 0 200 150">
      <Glow cx={100} cy={75} r={70} />
      <Rect x="24" y="30" width="110" height="52" rx="18" fill={PANEL} stroke={LINE} strokeWidth={2} />
      <Path d="M44 82 L40 98 L60 82 Z" fill={PANEL} />
      <Rect x="40" y="46" width="64" height="7" rx="3.5" fill="#3b4b5c" />
      <Rect x="40" y="60" width="44" height="7" rx="3.5" fill="#3b4b5c" />
      <Rect x="74" y="78" width="104" height="48" rx="18" fill={G1} />
      <Path d="M158 126 L166 140 L146 126 Z" fill={G1} />
      <Rect x="90" y="94" width="60" height="7" rx="3.5" fill="#05271e" opacity="0.55" />
      <Rect x="90" y="106" width="40" height="7" rx="3.5" fill="#05271e" opacity="0.55" />
      <Path d="M164 18 L168 30 L180 34 L168 38 L164 50 L160 38 L148 34 L160 30 Z" fill={AMBER} />
      <Path d="M30 112 L32 118 L38 120 L32 122 L30 128 L28 122 L22 120 L28 118 Z" fill={G2} />
    </Svg>
  );
}
