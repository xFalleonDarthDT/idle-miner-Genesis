import { useState } from 'react';
import chiefImg from '../assets/images/manager_chief_engineer_1798313299812.jpg';
import logisticsImg from '../assets/images/manager_logistics_lead_1798313298914.jpg';
import smelterImg from '../assets/images/manager_smelter_titan_1798314439603.jpg';
import roboImg from '../assets/images/manager_robo_cyber_1798314439576.jpg';
import droneImg from '../assets/images/manager_drone_sky_1798314439160.jpg';
import quantumImg from '../assets/images/manager_quantum_lumen_1798314439454.jpg';
import type { StationDef } from '../tycoon/economy';

interface ManagerAvatarProps {
  kind: StationDef['managerAvatar'];
  name: string;
  accentColor: string;
}

const PORTRAIT_MAP: Record<StationDef['managerAvatar'], string> = {
  chief: chiefImg,
  logistics: logisticsImg,
  svg_smelter: smelterImg,
  svg_robo: roboImg,
  svg_drone: droneImg,
  svg_quantum: quantumImg,
};

export function ManagerAvatar({ kind, name, accentColor }: ManagerAvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const src = PORTRAIT_MAP[kind];

  if (src && !imgFailed) {
    return (
      <div
        className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border-2 bg-[#1c2128] shadow-md"
        style={{
          borderColor: `${accentColor}88`,
          boxShadow: `0 2px 10px ${accentColor}33`,
        }}
      >
        <img
          src={src}
          alt={name}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border-2 bg-[#1c2128]"
      style={{ backgroundColor: '#1b2028', borderColor: `${accentColor}66` }}
    >
      <svg viewBox="0 0 48 48" className="h-10 w-10" aria-hidden="true">
        <circle cx="24" cy="24" r="20" fill={accentColor} fillOpacity="0.2" />
        <circle cx="24" cy="19" r="7" fill={accentColor} />
        <path d="M12 40c2-8 22-8 24 0" fill={accentColor} fillOpacity="0.7" />
      </svg>
    </div>
  );
}
