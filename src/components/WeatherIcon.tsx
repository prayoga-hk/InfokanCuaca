import {
  Sun,
  CloudSun,
  Cloud,
  CloudFog,
  CloudDrizzle,
  CloudRain,
  CloudSnow,
  CloudLightning,
  HelpCircle,
  type LucideIcon,
} from "lucide-react";

const ICON_MAP: Record<string, LucideIcon> = {
  clear: Sun,
  "mainly-clear": CloudSun,
  "partly-cloudy": CloudSun,
  overcast: Cloud,
  fog: CloudFog,
  drizzle: CloudDrizzle,
  rain: CloudRain,
  snow: CloudSnow,
  thunderstorm: CloudLightning,
  unknown: HelpCircle,
};

interface Props {
  icon: string;
  className?: string;
}

export function WeatherIcon({ icon, className = "w-12 h-12" }: Props) {
  const Icon = ICON_MAP[icon] ?? HelpCircle;
  return <Icon className={className} strokeWidth={1.75} />;
}
