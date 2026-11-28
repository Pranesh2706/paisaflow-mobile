// Premium charts drawn with react-native-svg (no extra chart library needed).
// Same exports and props as before: Donut, Bars, AreaLine, Legend.
import { useEffect, useRef, useState } from "react";
import { Text, View } from "react-native";
import Svg, {
  Circle,
  G,
  Line,
  Path,
  Rect,
  Text as SvgText,
  Defs,
  LinearGradient,
  Stop,
} from "react-native-svg";
import { colors, radius } from "../theme";
import { compact } from "../lib/format";
import { haptic } from "./ui";

const AXIS = colors.faint;
const GRID = colors.border;

// 0 -> 1 over `duration` ms (ease-out). Restarts whenever `key` changes.
function useIntro(key, duration = 750) {
  const [t, setT] = useState(0);
  useEffect(() => {
    const t0 = Date.now();
    let raf;
    const step = () => {
      const p = Math.min(1, (Date.now() - t0) / duration);
      setT(1 - Math.pow(1 - p, 3));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    setT(0);
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [key, duration]);
  return t;
}

// Unique SVG gradient id per chart instance (two charts on one screen won't clash).
let seq = 0;
const useId = (prefix) => useRef(`${prefix}${++seq}`).current;

// Smooth curve through points (monotone-ish cubic, no overshoot on flat parts).
function smoothPath(pts) {
  if (pts.length < 2) return pts.length ? `M${pts[0][0]},${pts[0][1]}` : "";
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[i + 1];
    const cx = (x1 - x0) * 0.45;
    d += ` C${x0 + cx},${y0} ${x1 - cx},${y1} ${x1},${y1}`;
  }
  return d;
}

// Small floating label shown above a tapped bar / point.
function Tooltip({ text }) {
  if (!text) return null;
  return (
    <View style={{ alignItems: "center", marginTop: 8 }}>
      <View
        style={{
          backgroundColor: colors.panelHigh,
          borderColor: colors.borderStrong,
          borderWidth: 1,
          borderRadius: radius.pill,
          paddingHorizontal: 12,
          paddingVertical: 6,
        }}
      >
        <Text
          style={{
            color: colors.text,
            fontSize: 12,
            fontVariant: ["tabular-nums"],
          }}
        >
          {text}
        </Text>
      </View>
    </View>
  );
}

// ---------- Donut: data = [{ name, amount, color }] ----------
export function Donut({
  data,
  size = 170,
  thickness = 22,
  centerTop,
  centerBottom,
}) {
  const total = data.reduce((s, d) => s + d.amount, 0);
  const t = useIntro(`${data.length}-${Math.round(total)}`);
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;
  const rounded = data.length > 1;
  // round caps stick out by half the stroke; leave room for them between segments
  const gap = rounded ? thickness * 0.9 : 0;
  let offset = 0;

  return (
    <View style={{ width: size, height: size, alignSelf: "center" }}>
      <Svg width={size} height={size}>
        <G rotation="-90" origin={`${size / 2}, ${size / 2}`}>
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke={colors.panelHigh}
            strokeWidth={thickness}
            fill="none"
          />
          {total > 0 &&
            data.map((d) => {
              const full = (d.amount / total) * c;
              const len = full * t;
              const visible = Math.max(0, len - gap);
              const seg =
                visible > 0.5 ? (
                  <Circle
                    key={d.name}
                    cx={size / 2}
                    cy={size / 2}
                    r={r}
                    stroke={d.color}
                    strokeWidth={thickness}
                    strokeLinecap={rounded ? "round" : "butt"}
                    fill="none"
                    strokeDasharray={`${visible} ${c}`}
                    strokeDashoffset={-(offset * t + (rounded ? gap / 2 : 0))}
                  />
                ) : null;
              offset += full;
              return seg;
            })}
        </G>
      </Svg>
      <View
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {centerTop ? (
          <Text
            style={{
              color: colors.text,
              fontWeight: "300",
              fontSize: size > 140 ? 26 : 20,
              letterSpacing: -0.6,
              fontVariant: ["tabular-nums"],
            }}
          >
            {centerTop}
          </Text>
        ) : null}
        {centerBottom ? (
          <Text
            style={{
              color: colors.muted,
              fontSize: 11,
              marginTop: 2,
              letterSpacing: 0.4,
            }}
          >
            {centerBottom}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

// ---------- Grouped bars: data = [{ label, a, b }]; series = [{ key: "a", color, name }] ----------
export function Bars({ data, series, height = 190, symbol = "₹", money }) {
  const [width, setWidth] = useState(0);
  const [selected, setSelected] = useState(null);
  const max = Math.max(
    1,
    ...data.flatMap((d) => series.map((s) => d[s.key] || 0)),
  );
  const t = useIntro(`${data.length}-${Math.round(max)}`);
  const left = 42;
  const bottom = 24;
  const top = 10;
  const plotW = Math.max(0, width - left);
  const plotH = height - bottom - top;
  const group = data.length ? plotW / data.length : 0;
  const barW = Math.max(5, Math.min(14, (group - 14) / series.length));
  const ticks = [0, 0.5, 1].map((f) => max * f);
  const sel = selected != null ? data[selected] : null;
  const dim = selected != null;

  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {width > 0 && (
        <Svg width={width} height={height}>
          {ticks.map((tk) => {
            const y = top + plotH - (tk / max) * plotH;
            return (
              <G key={tk}>
                <Line
                  x1={left}
                  x2={width}
                  y1={y}
                  y2={y}
                  stroke={GRID}
                  strokeDasharray={tk === 0 ? undefined : "3 6"}
                />
                <SvgText
                  x={left - 8}
                  y={y + 4}
                  fontSize="10"
                  fill={AXIS}
                  textAnchor="end"
                >
                  {`${symbol}${compact(tk)}`}
                </SvgText>
              </G>
            );
          })}
          {data.map((d, i) => {
            const x0 =
              left +
              i * group +
              (group - barW * series.length - 4 * (series.length - 1)) / 2;
            const on = selected === i;
            return (
              <G
                key={d.label + i}
                onPress={() => {
                  haptic.select();
                  setSelected(on ? null : i);
                }}
              >
                <Rect
                  x={left + i * group + 2}
                  y={top}
                  width={group - 4}
                  height={plotH}
                  rx={8}
                  fill={on ? "rgba(255,255,255,0.04)" : "transparent"}
                />
                {series.map((s, si) => {
                  const h = Math.max(0, ((d[s.key] || 0) / max) * plotH * t);
                  return (
                    <Rect
                      key={s.key}
                      x={x0 + si * (barW + 4)}
                      y={top + plotH - h}
                      width={barW}
                      height={h}
                      rx={Math.min(barW / 2, 5)}
                      fill={s.color}
                      opacity={dim && !on ? 0.35 : 1}
                    />
                  );
                })}
                <SvgText
                  x={left + i * group + group / 2}
                  y={height - 6}
                  fontSize="10"
                  fill={on ? colors.text : AXIS}
                  textAnchor="middle"
                >
                  {d.label}
                </SvgText>
              </G>
            );
          })}
        </Svg>
      )}
      <Tooltip
        text={
          sel
            ? `${sel.label} · ${series
                .map(
                  (s) =>
                    `${s.name || s.key} ${money ? money(sel[s.key] || 0) : `${symbol}${compact(sel[s.key] || 0)}`}`,
                )
                .join("  ·  ")}`
            : null
        }
      />
    </View>
  );
}

// ---------- Smooth area line: data = [{ label, value }] ----------
export function AreaLine({
  data,
  height = 170,
  color = colors.green,
  symbol = "₹",
}) {
  const [width, setWidth] = useState(0);
  const [selected, setSelected] = useState(null);
  const gradId = useId("area");
  const values = data.map((d) => d.value);
  const max = Math.max(1, ...values);
  const min = Math.min(0, ...values);
  const t = useIntro(`${data.length}-${Math.round(max)}-${Math.round(min)}`);
  const left = 42;
  const bottom = 24;
  const top = 14;
  const plotW = Math.max(0, width - left - 12);
  const plotH = height - bottom - top;
  const x = (i) =>
    left + (data.length > 1 ? (i / (data.length - 1)) * plotW : plotW / 2);
  const yRaw = (v) => top + plotH - ((v - min) / (max - min || 1)) * plotH;
  const base = yRaw(Math.max(min, 0));
  const y = (v) => base + (yRaw(v) - base) * t; // grow up from the baseline

  const pts = data.map((d, i) => [x(i), y(d.value)]);
  const line = smoothPath(pts);
  const area = pts.length
    ? `${line} L${x(data.length - 1)},${yRaw(min)} L${x(0)},${yRaw(min)} Z`
    : "";
  const lastI = data.length - 1;
  const focus = selected ?? lastI;
  const sel = selected != null ? data[selected] : null;

  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {width > 0 && (
        <Svg width={width} height={height}>
          <Defs>
            <LinearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={color} stopOpacity="0.28" />
              <Stop offset="0.7" stopColor={color} stopOpacity="0.04" />
              <Stop offset="1" stopColor={color} stopOpacity="0" />
            </LinearGradient>
          </Defs>
          {[min, (min + max) / 2, max].map((tk) => (
            <G key={tk}>
              <Line
                x1={left}
                x2={width}
                y1={yRaw(tk)}
                y2={yRaw(tk)}
                stroke={GRID}
                strokeDasharray="3 6"
              />
              <SvgText
                x={left - 8}
                y={yRaw(tk) + 4}
                fontSize="10"
                fill={AXIS}
                textAnchor="end"
              >
                {`${symbol}${compact(tk)}`}
              </SvgText>
            </G>
          ))}
          {min < 0 ? (
            <Line
              x1={left}
              x2={width}
              y1={yRaw(0)}
              y2={yRaw(0)}
              stroke={colors.borderStrong}
            />
          ) : null}

          <Path d={area} fill={`url(#${gradId})`} />
          <Path
            d={line}
            stroke={color}
            strokeWidth={2.5}
            fill="none"
            strokeLinejoin="round"
            strokeLinecap="round"
          />

          {/* vertical guide + highlighted point (last point, or the tapped one) */}
          {data.length ? (
            <G>
              <Line
                x1={x(focus)}
                x2={x(focus)}
                y1={y(data[focus].value)}
                y2={top + plotH}
                stroke={colors.borderStrong}
                strokeDasharray="2 4"
              />
              <Circle
                cx={x(focus)}
                cy={y(data[focus].value)}
                r={8}
                fill={color}
                opacity={0.18}
              />
              <Circle
                cx={x(focus)}
                cy={y(data[focus].value)}
                r={4.5}
                fill={colors.bg}
                stroke={colors.gold}
                strokeWidth={2}
              />
            </G>
          ) : null}

          {data.map((d, i) => (
            <G key={d.label + i}>
              {/* invisible wide tap target per point */}
              <Rect
                x={x(i) - plotW / Math.max(1, data.length - 1) / 2}
                y={top}
                width={plotW / Math.max(1, data.length - 1)}
                height={plotH + bottom}
                fill="transparent"
                onPress={() => {
                  haptic.select();
                  setSelected(selected === i ? null : i);
                }}
              />
              <SvgText
                x={x(i)}
                y={height - 6}
                fontSize="10"
                fill={i === focus ? colors.text : AXIS}
                textAnchor="middle"
              >
                {d.label}
              </SvgText>
            </G>
          ))}
        </Svg>
      )}
      <Tooltip
        text={
          sel
            ? `${sel.label} · ${sel.value < 0 ? "−" : ""}${symbol}${compact(Math.abs(sel.value))}`
            : null
        }
      />
    </View>
  );
}

// ---------- Legend chips ----------
export function Legend({ items }) {
  return (
    <View
      style={{
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 8,
        justifyContent: "center",
        marginTop: 10,
      }}
    >
      {items.map((i) => (
        <View
          key={i.label}
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 6,
            backgroundColor: colors.panelHigh,
            borderRadius: radius.pill,
            paddingHorizontal: 10,
            paddingVertical: 5,
          }}
        >
          <View
            style={{
              width: 8,
              height: 8,
              borderRadius: 4,
              backgroundColor: i.color,
            }}
          />
          <Text style={{ color: colors.textSoft, fontSize: 11 }}>
            {i.label}
          </Text>
        </View>
      ))}
    </View>
  );
}
