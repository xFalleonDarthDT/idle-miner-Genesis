import { useState } from 'react';
import chiefImg from '../assets/images/manager_chief_engineer_1798313299812.jpg';
import logisticsImg from '../assets/images/manager_logistics_lead_1798313298914.jpg';
import smelterImg from '../assets/images/manager_smelter_titan_1798314439603.jpg';
import roboImg from '../assets/images/manager_robo_cyber_1798314439576.jpg';
import droneImg from '../assets/images/manager_drone_sky_1798314439160.jpg';
import quantumImg from '../assets/images/manager_quantum_lumen_1798314439454.jpg';
import cryoImg from '../assets/images/mgr_cryo_architect_1798316993390.jpg';
import plasmaImg from '../assets/images/mgr_plasma_commander_1798316993635.jpg';
import nanoImg from '../assets/images/mgr_nano_master_1798317028862.jpg';
import gravityImg from '../assets/images/mgr_gravity_chief_1798317029063.jpg';
import orbitalImg from '../assets/images/mgr_orbital_captain_1798317028115.jpg';
import singularityImg from '../assets/images/mgr_singularity_king_1798317028530.jpg';
import type { ManagerAvatarId } from '../tycoon/economy';

interface ManagerAvatarProps {
  kind: ManagerAvatarId;
  name: string;
  accentColor: string;
}

const PORTRAIT_MAP: Record<ManagerAvatarId, string> = {
  chief: chiefImg,
  logistics: logisticsImg,
  svg_smelter: smelterImg,
  svg_robo: roboImg,
  svg_drone: droneImg,
  svg_quantum: quantumImg,
  cryo: cryoImg,
  plasma: plasmaImg,
  nano: nanoImg,
  gravity: gravityImg,
  orbital: orbitalImg,
  singularity: singularityImg,
};

export function ManagerAvatar({ kind, name, accentColor }: ManagerAvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const src = PORTRAIT_MAP[kind];

  if (src && !imgFailed) {
    return (
      <div
        className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border-2 bg-[#161c2e] shadow-md"
        style={{
          borderColor: `${accentColor}99`,
          boxShadow: `0 2px 12px ${accentColor}44`,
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
      className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border-2 bg-[#161c2e]"
      style={{ borderColor: `${accentColor}88` }}
    >
      <svg viewBox="0 0 48 48" className="h-10 w-10" aria-hidden="true">
        <circle cx="24" cy="24" r="20" fill={accentColor} fillOpacity="0.22" />
        <circle cx="24" cy="19" r="7" fill={accentColor} />
        <path d="M12 40c2-8 22-8 24 0" fill={accentColor} fillOpacity="0.75" />
      </svg>
    </div>
  );
}
