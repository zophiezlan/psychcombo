import React from "react";
import { SvgXml } from "react-native-svg";
import { LOW_CONFIDENCE_ICON, risk_info } from "shared";

type Props = { size?: number; color?: string };

const plain = (svg: string) => svg.replace(/ (class|aria-hidden)="[^"]*"/g, "");

export function RiskIcon({ risk, size = 20, color = "#000000" }: Props & { risk: string }) {
  return <SvgXml xml={plain(risk_info(risk).icon)} width={size} height={size} color={color} />;
}

export function LowConfidenceIcon({ size = 16, color = "#000000" }: Props) {
  return <SvgXml xml={plain(LOW_CONFIDENCE_ICON)} width={size} height={size} color={color} />;
}
