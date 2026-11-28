// Small charts drawn with react-native-svg (no extra chart library needed).
import { useState } from "react";
import { Text, View } from "react-native";
import Svg, { Circle, G, Line, Path, Rect, Text as SvgText, Defs, LinearGradient, Stop } from "react-native-svg";
import { colors } from "../theme";
import { compact } from "../lib/format";

// Donut: data = [{ name, amount, color }]
export function Donut({ data, size = 170, thickness = 22, centerTop, centerBottom }) {
  const total = data.reduce((s, d) => s + d.amount, 0);
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <View style={{ width: size, height: size, alignSelf: "center" }}>
      <Svg width={size} height={size}>
        <G rotation="-90" origin={`${size / 2}, ${size / 2}`}>
          <Circle cx={size / 2} cy={size / 2} r={r} stroke="#1d2731" strokeWidth={thickness} fill="none" />
          {total > 0 &&
            data.map((d) => {
              const len = (d.amount / total) * c;
              const gap = data.length > 1 ? Math.min(3, len / 3) : 0;
              const seg = (
                <Circle
                  key={d.name}
                  cx={size / 2}
                  cy={size / 2}
                  r={r}
                  stroke={d.color}
                  strokeWidth={thickness}
                  fill="none"
                  strokeDasharray={`${Math.max(0, len - gap)} ${c}`}
                  strokeDashoffset={-offset}
                />
              );
              offset += len;
              return seg;
            })}
        </G>
      </Svg>
      <View style={{ position: "absolute", inset: 0, top: 0, left: 0, right: 0, bottom: 0, alignItems: "center", justifyContent: "center" }}>
        {centerTop ? <Text style={{ color: colors.text, fontWeight: "800", fontSize: 16 }}>{centerTop}</Text> : null}
        {centerBottom ? <Text style={{ color: colors.muted, fontSize: 11, marginTop: 3 }}>{centerBottom}</Text> : null}
      </View>
    </View>
  );
}

// Grouped bars: data = [{ label, a, b }]; series = [{ key: "a", color }, ...]
export function Bars({ data, series, height = 190, symbol = "₹", money }) {
  const [width, setWidth] = useState(0);
  const [selected, setSelected] = useState(null);
  const left = 40;
  const bottom = 22;
  const top = 8;
  const max = Math.max(1, ...data.flatMap((d) => series.map((s) => d[s.key] || 0)));
  const plotW = Math.max(0, width - left);
  const plotH = height - bottom - top;
  const group = data.length ? plotW / data.length : 0;
  const barW = Math.max(4, Math.min(16, (group - 10) / series.length));
  const ticks = [0, 0.5, 1].map((f) => max * f);
  const sel = selected != null ? data[selected] : null;

  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {width > 0 && (
        <Svg width={width} height={height}>
          {ticks.map((t) => {
            const y = top + plotH - (t / max) * plotH;
            return (
              <G key={t}>
                <Line x1={left} x2={width} y1={y} y2={y} stroke="#27313d" strokeDasharray="4 5" />
                <SvgText x={left - 6} y={y + 4} fontSize="10" fill="#758293" textAnchor="end">
                  {`${symbol}${compact(t)}`}
                </SvgText>
              </G>
            );
          })}
          {data.map((d, i) => {
            const x0 = left + i * group + (group - barW * series.length - 3 * (series.length - 1)) / 2;
            return (
              <G key={d.label + i} onPress={() => setSelected(selected === i ? null : i)}>
                <Rect x={left + i * group} y={top} width={group} height={plotH} fill={selected === i ? "#ffffff08" : "transparent"} />
                {series.map((s, si) => {
                  const h = ((d[s.key] || 0) / max) * plotH;
                  return <Rect key={s.key} x={x0 + si * (barW + 3)} y={top + plotH - h} width={barW} height={Math.max(h, 0)} rx={3} fill={s.color} />;
                })}
                <SvgText x={left + i * group + group / 2} y={height - 6} fontSize="10" fill="#758293" textAnchor="middle">
                  {d.label}
                </SvgText>
              </G>
            );
          })}
        </Svg>
      )}
      {sel && money ? (
        <Text style={{ color: colors.textSoft, fontSize: 12, textAlign: "center", marginTop: 4 }}>
          {sel.label}: {series.map((s) => `${s.name} ${money(sel[s.key] || 0)}`).join(" · ")}
        </Text>
      ) : null}
    </View>
  );
}

// Area/line chart: data = [{ label, value }]
export function AreaLine({ data, height = 170, color = colors.green, symbol = "₹" }) {
  const [width, setWidth] = useState(0);
  const left = 40;
  const bottom = 22;
  const top = 10;
  const values = data.map((d) => d.value);
  const max = Math.max(1, ...values);
  const min = Math.min(0, ...values);
  const plotW = Math.max(0, width - left - 10);
  const plotH = height - bottom - top;
  const x = (i) => left + (data.length > 1 ? (i / (data.length - 1)) * plotW : plotW / 2);
  const y = (v) => top + plotH - ((v - min) / (max - min || 1)) * plotH;
  const line = data.map((d, i) => `${i ? "L" : "M"}${x(i)},${y(d.value)}`).join(" ");
  const area = data.length ? `${line} L${x(data.length - 1)},${y(min)} L${x(0)},${y(min)} Z` : "";
  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {width > 0 && (
        <Svg width={width} height={height}>
          <Defs>
            <LinearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={color} stopOpacity="0.3" />
              <Stop offset="1" stopColor={color} stopOpacity="0" />
            </LinearGradient>
          </Defs>
          {[min, (min + max) / 2, max].map((t) => (
            <G key={t}>
              <Line x1={left} x2={width} y1={y(t)} y2={y(t)} stroke="#27313d" strokeDasharray="4 5" />
              <SvgText x={left - 6} y={y(t) + 4} fontSize="10" fill="#758293" textAnchor="end">
                {`${symbol}${compact(t)}`}
              </SvgText>
            </G>
          ))}
          {min < 0 ? <Line x1={left} x2={width} y1={y(0)} y2={y(0)} stroke="#44505f" /> : null}
          <Path d={area} fill="url(#fill)" />
          <Path d={line} stroke={color} strokeWidth={3} fill="none" strokeLinejoin="round" strokeLinecap="round" />
          {data.map((d, i) => (
            <G key={d.label + i}>
              <Circle cx={x(i)} cy={y(d.value)} r={3.5} fill={color} />
              <SvgText x={x(i)} y={height - 6} fontSize="10" fill="#758293" textAnchor="middle">
                {d.label}
              </SvgText>
            </G>
          ))}
        </Svg>
      )}
    </View>
  );
}

export function Legend({ items }) {
  return (
    <View style={{ flexDirection: "row", gap: 14, justifyContent: "center", marginTop: 6 }}>
      {items.map((i) => (
        <View key={i.label} style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <View style={{ width: 9, height: 9, borderRadius: 3, backgroundColor: i.color }} />
          <Text style={{ color: colors.muted, fontSize: 11 }}>{i.label}</Text>
        </View>
      ))}
    </View>
  );
}
