import { useState } from "react";
import { View } from "react-native";
import Svg, { Circle, Defs, Pattern, Polyline, Rect } from "react-native-svg";

const PADDING = 14;
// Abaixo disso (metros) o trajeto é ampliado como se tivesse esse tamanho,
// para não virar um rabisco gigante nos primeiros passos
const MIN_SPAN_M = 150;
const METERS_PER_DEG = 111_195;

// Mini mapa do trajeto desenhado no aparelho (sem ruas e sem serviço de mapas):
// projeção plana local, encaixada na caixa mantendo a proporção
export default function RouteTrace({
  path,
  paused,
  height = 150,
  bare,
  color: colorOverride,
}: {
  path: [number, number][][];
  paused?: boolean;
  height?: number;
  bare?: boolean; // sem caixa nem grade (cartão de compartilhar)
  color?: string;
}) {
  const [width, setWidth] = useState(0);
  const points = path.flat();

  let content = null;
  if (width > 0 && points.length > 0) {
    const lats = points.map(([lat]) => lat);
    const lons = points.map(([, lon]) => lon);
    const midLat = (Math.min(...lats) + Math.max(...lats)) / 2;
    const lonScale = Math.cos((midLat * Math.PI) / 180);
    // Em metros a partir do canto: x para leste, y para o norte
    const toMeters = ([lat, lon]: [number, number]) => [
      (lon - Math.min(...lons)) * METERS_PER_DEG * lonScale,
      (lat - Math.min(...lats)) * METERS_PER_DEG,
    ];
    const spanX = (Math.max(...lons) - Math.min(...lons)) * METERS_PER_DEG * lonScale;
    const spanY = (Math.max(...lats) - Math.min(...lats)) * METERS_PER_DEG;
    const boxW = width - PADDING * 2;
    const boxH = height - PADDING * 2;
    const scale = Math.min(
      boxW / Math.max(spanX, MIN_SPAN_M),
      boxH / Math.max(spanY, MIN_SPAN_M),
    );
    // Centraliza o desenho na caixa; y invertido (norte para cima)
    const offsetX = PADDING + (boxW - spanX * scale) / 2;
    const offsetY = PADDING + (boxH - spanY * scale) / 2;
    const project = (point: [number, number]) => {
      const [x, y] = toMeters(point);
      return [offsetX + x * scale, height - (offsetY + y * scale)];
    };

    const start = project(points[0]);
    const current = project(points[points.length - 1]);
    const color = colorOverride ?? (paused ? "#fbbf24" : "#22c55e");

    content = (
      <>
        {path.map((segment, index) =>
          segment.length > 1 ?
            <Polyline
              key={index}
              points={segment.map((p) => project(p).join(",")).join(" ")}
              fill="none"
              stroke={color}
              strokeWidth={4}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          : null,
        )}
        <Circle cx={start[0]} cy={start[1]} r={5} fill="#0a0a0a" stroke="#fff" strokeWidth={2} />
        <Circle cx={current[0]} cy={current[1]} r={11} fill={color} fillOpacity={0.25} />
        <Circle cx={current[0]} cy={current[1]} r={6} fill={color} stroke="#fff" strokeWidth={2} />
      </>
    );
  }

  return (
    <View
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      className={bare ? "" : "overflow-hidden rounded-2xl border border-neutral-900 bg-[#101010]"}
      style={{ height }}
    >
      {width > 0 && (
        <Svg width={width} height={height}>
          <Defs>
            <Pattern id="grid" width="24" height="24" patternUnits="userSpaceOnUse">
              <Rect width="24" height="24" fill="none" stroke="#1f1f1f" strokeWidth="1" />
            </Pattern>
          </Defs>
          {!bare && <Rect width={width} height={height} fill="url(#grid)" />}
          {content}
        </Svg>
      )}
    </View>
  );
}
