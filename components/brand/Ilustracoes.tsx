// Ilustrações próprias do Personal Prime, desenhadas em SVG sobre a grade da marca.
import React from 'react';
import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop, Text as SvgText } from 'react-native-svg';
import { accents, colors, fonts, sobreSolido } from '@/theme/colors';

type P = { width?: number };
const H = (w: number) => Math.round((w * 240) / 300);

/** Mapa com o Sinal Verde: personal disponível agora, rota até você e preços no caminho. */
export function IlustraMapa({ width = 300 }: P) {
  return (
    <Svg width={width} height={H(width)} viewBox="0 0 300 240">
      <Rect x={14} y={14} width={272} height={212} rx={30} fill="#07120D" stroke="rgba(155,231,196,0.16)" strokeWidth={1.5} />
      <G stroke="#0D1A13" strokeLinecap="round">
        <Path d="M14 72h272M14 156h272" strokeWidth={10} />
        <Path d="M92 14v212M206 14v212" strokeWidth={10} />
        <Path d="M30 214L282 54" strokeWidth={16} stroke="#10231A" />
      </G>
      <Circle cx={236} cy={186} r={30} fill={accents.verde} opacity={0.07} />
      <Path d="M70 176C112 172 118 120 188 108" stroke={accents.verde} strokeWidth={4} strokeDasharray="2 10" strokeLinecap="round" fill="none" />
      <Circle cx={70} cy={176} r={19} fill={accents.branco} opacity={0.16} />
      <Circle cx={70} cy={176} r={9} fill={accents.branco} stroke={sobreSolido.forte} strokeWidth={3} />
      <Circle cx={190} cy={84} r={44} fill={accents.verde} opacity={0.07} />
      <Circle cx={190} cy={84} r={31} fill={accents.verde} opacity={0.12} />
      <Path d="M190 120C176 106 168 96 168 84a22 22 0 0 1 44 0c0 12-8 22-22 36z" fill={accents.verde} />
      <Circle cx={190} cy={84} r={8.5} fill={colors.onPrimary} />
      <Rect x={36} y={44} width={80} height={30} rx={15} fill={accents.branco} />
      <SvgText x={76} y={64} fill={sobreSolido.forte} fontSize={13} fontFamily={fonts.bold} textAnchor="middle">R$ 120</SvgText>
      <Rect x={198} y={160} width={72} height={30} rx={15} fill={accents.branco} />
      <SvgText x={234} y={180} fill={sobreSolido.forte} fontSize={13} fontFamily={fonts.bold} textAnchor="middle">R$ 95</SvgText>
      <Circle cx={252} cy={52} r={14} fill={accents.branco} opacity={0.18} />
      <Circle cx={252} cy={52} r={7} fill={accents.branco} />
      <Rect x={146} y={132} width={96} height={24} rx={12} fill={sobreSolido.forte} stroke={accents.verde} strokeOpacity={0.7} strokeWidth={1.5} />
      <Circle cx={160} cy={144} r={4} fill={accents.verde} />
      <SvgText x={170} y={148.5} fill={colors.mint} fontSize={11} fontFamily={fonts.semi}>Sinal Verde</SvgText>
    </Svg>
  );
}

/** Pagamento por Pix confirmado na hora. */
export function IlustraPix({ width = 300 }: P) {
  const cel = [[0, 4], [1, 5], [4, 4], [5, 6], [6, 4], [4, 1], [6, 2], [1, 6], [3, 3], [2, 4], [5, 5], [3, 6], [4, 6]];
  return (
    <Svg width={width} height={H(width)} viewBox="0 0 300 240">
      <Defs>
        <LinearGradient id="gTela" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#0F2016" />
          <Stop offset="1" stopColor="#070E0A" />
        </LinearGradient>
        <LinearGradient id="gPixOk" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={accents.verde} />
          <Stop offset="1" stopColor={accents.agua} />
        </LinearGradient>
      </Defs>
      <Circle cx={64} cy={86} r={18} fill={accents.branco} />
      <Circle cx={64} cy={86} r={11} fill="none" stroke={sobreSolido.forte} strokeWidth={2.5} />
      <Circle cx={50} cy={142} r={11} fill={accents.branco} opacity={0.8} />
      <Path d="M246 36l3.5 9 9 3.5-9 3.5-3.5 9-3.5-9-9-3.5 9-3.5z" fill={accents.verde} />
      <Rect x={92} y={16} width={124} height={212} rx={26} fill="url(#gTela)" stroke="rgba(155,231,196,0.24)" strokeWidth={2} />
      <Rect x={134} y={27} width={40} height={6} rx={3} fill="#214030" />
      <Rect x={114} y={52} width={80} height={80} rx={12} fill="#10241A" />
      {[[120, 58], [168, 58], [120, 106]].map(([x, y], i) => (
        <G key={i}>
          <Rect x={x} y={y} width={20} height={20} rx={4} fill="none" stroke={accents.branco} strokeWidth={3} />
          <Rect x={x + 6.5} y={y + 6.5} width={7} height={7} rx={1.5} fill={accents.branco} />
        </G>
      ))}
      {cel.map(([cx, cy], i) => <Rect key={i} x={120 + cx * 9.6} y={58 + cy * 9.6} width={7} height={7} rx={1.5} fill={accents.branco} opacity={0.85} />)}
      <SvgText x={154} y={160} fill={colors.textPrimary} fontSize={17} fontFamily={fonts.display} textAnchor="middle">R$ 150,00</SvgText>
      <SvgText x={154} y={180} fill={colors.mint} fontSize={11} fontFamily={fonts.semi} textAnchor="middle">Pix confirmado</SvgText>
      <Rect x={114} y={194} width={80} height={10} rx={5} fill="#173022" />
      <Circle cx={236} cy={150} r={32} fill={accents.verde} opacity={0.14} />
      <Circle cx={236} cy={150} r={23} fill="url(#gPixOk)" />
      <Path d="M225 150l8 8 15-16" stroke={colors.onPrimary} strokeWidth={5.5} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </Svg>
  );
}

/** Segurança: check-in por proximidade, SOS e sessão compartilhada. */
export function IlustraEscudo({ width = 300 }: P) {
  return (
    <Svg width={width} height={H(width)} viewBox="0 0 300 240">
      <Defs>
        <LinearGradient id="gEsc" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={accents.verde} />
          <Stop offset="1" stopColor={colors.mint} />
        </LinearGradient>
      </Defs>
      <Circle cx={150} cy={122} r={94} fill="none" stroke={accents.verde} strokeOpacity={0.35} strokeWidth={1.5} strokeDasharray="4 9" />
      <Circle cx={150} cy={122} r={66} fill={accents.verde} opacity={0.06} />
      <Path d="M150 48l56 22v46c0 34-23 60-56 72-33-12-56-38-56-72V70l56-22z" fill="url(#gEsc)" />
      <Path d="M127 118l16 16 31-35" stroke={colors.onPrimary} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <Rect x={8} y={158} width={96} height={30} rx={15} fill={sobreSolido.forte} stroke={accents.branco} strokeOpacity={0.6} strokeWidth={1.5} />
      <Circle cx={23} cy={173} r={4.5} fill={accents.branco} />
      <SvgText x={33} y={177} fill={accents.branco} fontSize={11.5} fontFamily={fonts.semi}>raio 50 m</SvgText>
      <Circle cx={244} cy={64} r={30} fill={accents.perigo} opacity={0.16} />
      <Circle cx={244} cy={64} r={22} fill={accents.perigo} />
      <SvgText x={244} y={69} fill={colors.white} fontSize={13} fontFamily={fonts.bold} textAnchor="middle">SOS</SvgText>
      <G stroke={accents.branco} strokeWidth={2.5}>
        <Path d="M232 196l28-18M232 196l28 18" />
      </G>
      <Circle cx={232} cy={196} r={7} fill={accents.branco} />
      <Circle cx={262} cy={177} r={6} fill={accents.branco} />
      <Circle cx={262} cy={215} r={6} fill={accents.branco} />
    </Svg>
  );
}

/** Agenda do personal: horários vendidos, Sinal Verde e repasse. */
export function IlustraAgenda({ width = 300 }: P) {
  const blocos: [number, number, number, string][] = [
    [0, 0, 2, accents.verde], [1, 1, 1, accents.branco], [2, 0, 1, accents.branco], [3, 2, 2, accents.branco],
    [4, 1, 2, accents.agua], [1, 3, 1, accents.branco], [2, 2, 2, accents.verde], [0, 3, 1, accents.branco],
  ];
  return (
    <Svg width={width} height={H(width)} viewBox="0 0 300 240">
      <Rect x={34} y={22} width={232} height={196} rx={26} fill="#08130E" stroke="rgba(155,231,196,0.16)" strokeWidth={1.5} />
      <Rect x={34} y={22} width={232} height={44} rx={22} fill="#0E1B15" />
      {['S', 'T', 'Q', 'Q', 'S'].map((d, i) => (
        <SvgText key={i} x={70 + i * 40} y={50} fill={colors.textSecondary} fontSize={12} fontFamily={fonts.semi} textAnchor="middle">{d}</SvgText>
      ))}
      {blocos.map(([col, lin, alt, cor], i) => (
        <Rect key={i} x={54 + col * 40} y={78 + lin * 34} width={32} height={alt * 34 - 6} rx={8} fill={cor} opacity={0.92} />
      ))}
      <Circle cx={250} cy={196} r={30} fill={accents.verde} />
      <SvgText x={250} y={192} fill={colors.onPrimary} fontSize={11} fontFamily={fonts.semi} textAnchor="middle">você</SvgText>
      <SvgText x={250} y={207} fill={colors.onPrimary} fontSize={15} fontFamily={fonts.display} textAnchor="middle">85%</SvgText>
    </Svg>
  );
}
