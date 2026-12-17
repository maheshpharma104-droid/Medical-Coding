"use client";
/* Hand-drawn schematic anatomy illustrations (original SVG, simplified for teaching, not to scale).
 * Each clickable part carries data-part so the explorer can highlight, explain and quiz it. */
import type { ReactNode } from "react";

export interface DiagramProps { active: string | null; onPick: (id: string) => void; numbers?: Record<string, number>; reveal?: Set<string> }

function Part({ id, active, onPick, children, label, at, numbers }: DiagramProps & { id: string; children: ReactNode; label: string; at: [number, number] }) {
  const on = active === id;
  const n = numbers?.[id];
  return (
    <g data-part={id} className="organ" data-on={on} onClick={() => onPick(id)} role="button" tabIndex={0} aria-label={label} aria-pressed={on}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onPick(id); } }} style={{ opacity: active && !on ? 0.55 : 1 }}>
      {children}
      {n != null && (
        <g pointerEvents="none">
          {on && <circle cx={at[0]} cy={at[1]} r="9" fill="var(--color-highlight)" className="hotspot-ring" />}
          <circle cx={at[0]} cy={at[1]} r="9" fill={on ? "var(--color-highlight)" : "#fff"} stroke="#171A33" strokeWidth="1.5" />
          <text x={at[0]} y={at[1] + 3.5} textAnchor="middle" fontSize="10" fontWeight="700" fill={on ? "#fff" : "#171A33"}>{n}</text>
        </g>
      )}
    </g>
  );
}

const S = { stroke: "#171A33", strokeWidth: 1.6, strokeLinejoin: "round" as const };

export function HeartDiagram(p: DiagramProps) {
  return (
    <svg viewBox="0 0 400 360" className="w-full h-auto" role="img" aria-label="Diagram of the heart">
      <Part {...p} id="svc" label="Superior vena cava" at={[118, 40]}><path d="M105 20h30v95h-30z" fill="#6C8EEF" {...S} /></Part>
      <Part {...p} id="aorta" label="Aorta" at={[215, 22]}><path d="M190 140V70c0-40 30-55 60-55s55 20 55 45v20h-28V62c0-14-12-22-27-22s-32 8-32 30v70z" fill="#E5484D" {...S} /></Part>
      <Part {...p} id="pa" label="Pulmonary artery" at={[262, 98]}><path d="M175 150c0-30 15-50 45-55h70v26h-62c-14 2-22 14-24 34z" fill="#5B7BE0" {...S} /></Part>
      <Part {...p} id="ra" label="Right atrium" at={[115, 150]}><path d="M85 120c25-12 60-10 80 5l5 60c-25 10-60 10-85-5z" fill="#8CA8F5" {...S} /></Part>
      <Part {...p} id="la" label="Left atrium" at={[255, 160]}><path d="M215 132c25-14 55-14 75 0l-5 55c-25 8-55 8-75-4z" fill="#F08A8D" {...S} /></Part>
      <Part {...p} id="rv" label="Right ventricle" at={[145, 245]}><path d="M90 190c30 12 70 12 100 2l10 70c-10 40-40 70-60 75-35-25-55-75-50-147z" fill="#6C8EEF" {...S} /></Part>
      <Part {...p} id="lv" label="Left ventricle" at={[245, 250]}><path d="M200 192c30 8 60 8 88-2 15 60 0 110-40 140-25 12-45 10-60-2l20-50z" fill="#E5484D" {...S} /></Part>
      <Part {...p} id="valves" label="Heart valves" at={[198, 188]}>
        <g fill="#FFD9A8" {...S}><ellipse cx="160" cy="188" rx="14" ry="5" /><ellipse cx="245" cy="188" rx="14" ry="5" /><ellipse cx="205" cy="150" rx="8" ry="4" /><ellipse cx="185" cy="160" rx="8" ry="4" /></g>
      </Part>
      <Part {...p} id="coronary" label="Coronary arteries" at={[300, 270]}>
        <path d="M205 160c40 20 70 60 85 110M200 165c-30 30-50 80-55 130" fill="none" stroke="#B3261E" strokeWidth="4" strokeLinecap="round" />
      </Part>
      <text x="20" y="350" fontSize="11" fill="#5B5E76">Blue: oxygen-poor blood · Red: oxygen-rich blood · Schematic, not to scale</text>
    </svg>
  );
}

export function LungsDiagram(p: DiagramProps) {
  return (
    <svg viewBox="0 0 400 360" className="w-full h-auto" role="img" aria-label="Diagram of the lungs and airways">
      <Part {...p} id="pleura" label="Pleura" at={[40, 200]}><path d="M60 110c-30 60-35 150-10 200 40 10 90 5 120-10V110c-40-25-80-25-110 0zM340 110c30 60 35 150 10 200-40 10-90 5-120-10V110c40-25 80-25 110 0z" fill="none" stroke="#7FB8F2" strokeWidth="6" strokeDasharray="2 6" /></Part>
      <Part {...p} id="rlung" label="Right lung" at={[100, 210]}><path d="M70 120c-25 55-28 140-8 180 35 8 75 4 100-8V125c-35-22-70-22-92-5z" fill="#9CC9F7" {...S} /><path d="M72 185c30-5 60-10 90-30M66 235c35 0 65-5 96-25" fill="none" stroke="#171A33" strokeWidth="1.2" /></Part>
      <Part {...p} id="llung" label="Left lung" at={[300, 210]}><path d="M330 120c25 55 28 140 8 180-35 8-75 4-100-8l10-60c10-20 10-40-10-55v-52c35-22 70-22 92-5z" fill="#9CC9F7" {...S} /><path d="M330 175c-30 10-55 30-80 70" fill="none" stroke="#171A33" strokeWidth="1.2" /></Part>
      <Part {...p} id="trachea" label="Trachea" at={[200, 50]}><rect x="188" y="20" width="24" height="100" rx="8" fill="#F2C9A0" {...S} /><g stroke="#171A33" strokeWidth="1">{[35, 50, 65, 80, 95, 110].map((y) => <line key={y} x1="190" x2="210" y1={y} y2={y} />)}</g></Part>
      <Part {...p} id="bronchi" label="Bronchi" at={[200, 140]}><path d="M195 118c-15 20-35 30-60 40M205 118c15 20 35 30 60 40M150 154l-15 25M250 154l15 25" fill="none" stroke="#E3A774" strokeWidth="9" strokeLinecap="round" /></Part>
      <Part {...p} id="alveoli" label="Alveoli" at={[345, 60]}><g fill="#FFC2C6" {...S}><circle cx="320" cy="50" r="10" /><circle cx="338" cy="40" r="10" /><circle cx="340" cy="60" r="10" /><circle cx="322" cy="70" r="10" /></g><path d="M300 75l-25 60" stroke="#5B5E76" strokeDasharray="3 3" /></Part>
      <Part {...p} id="diaphragm" label="Diaphragm" at={[200, 320]}><path d="M40 320c50-45 110-55 160-20 50-35 110-25 160 20v10H40z" fill="#E5A3A3" {...S} /></Part>
      <text x="20" y="352" fontSize="11" fill="#5B5E76">Right lung: 3 lobes · Left lung: 2 lobes · Schematic, not to scale</text>
    </svg>
  );
}

export function UrinaryDiagram(p: DiagramProps) {
  return (
    <svg viewBox="0 0 400 360" className="w-full h-auto" role="img" aria-label="Diagram of the urinary system">
      <Part {...p} id="rkidney" label="Right kidney" at={[85, 105]}><path d="M110 60c-35-10-60 20-55 60 5 40 35 55 60 45 15-6 10-25 2-35-6-10-6-25 3-35 10-12 5-32-10-35z" fill="#C9843B" {...S} /></Part>
      <Part {...p} id="lkidney" label="Left kidney" at={[315, 95]}><path d="M290 50c35-10 60 20 55 60-5 40-35 55-60 45-15-6-10-25-2-35 6-10 6-25-3-35-10-12-5-32 10-35z" fill="#C9843B" {...S} /></Part>
      <Part {...p} id="cortex" label="Renal cortex" at={[340, 135]}><path d="M296 62c28-6 45 18 42 50-3 30-25 40-45 33" fill="none" stroke="#F3D39A" strokeWidth="7" /></Part>
      <Part {...p} id="pelvis" label="Renal pelvis" at={[270, 120]}><path d="M290 100c-12 4-16 14-10 25 6 8 14 6 14 6" fill="#F6E3B4" {...S} /></Part>
      <Part {...p} id="ureter" label="Ureters" at={[200, 200]}><path d="M118 120c10 60 40 110 70 160M282 125c-10 60-40 110-70 155" fill="none" stroke="#E2B45A" strokeWidth="7" strokeLinecap="round" /></Part>
      <Part {...p} id="bladder" label="Bladder" at={[200, 295]}><path d="M160 275c0-25 80-25 80 0 0 35-15 50-40 50s-40-15-40-50z" fill="#F0C75E" {...S} /></Part>
      <Part {...p} id="urethra" label="Urethra" at={[225, 345]}><path d="M200 325v30" stroke="#E2B45A" strokeWidth="7" strokeLinecap="round" /></Part>
      <g opacity=".35"><path d="M195 20v240" stroke="#E5484D" strokeWidth="9" /><path d="M207 20v240" stroke="#6C8EEF" strokeWidth="9" /></g>
      <text x="20" y="20" fontSize="11" fill="#5B5E76">Faint red and blue: aorta and vena cava, for orientation</text>
    </svg>
  );
}

export function DigestiveDiagram(p: DiagramProps) {
  return (
    <svg viewBox="0 0 400 380" className="w-full h-auto" role="img" aria-label="Diagram of the digestive system">
      <Part {...p} id="esophagus" label="Oesophagus" at={[215, 30]}><path d="M200 5v95" stroke="#E7A38C" strokeWidth="14" strokeLinecap="round" /></Part>
      <Part {...p} id="liver" label="Liver" at={[120, 110]}><path d="M60 100c30-30 130-35 160-15-5 30-40 55-90 60-35 3-75-10-70-45z" fill="#9E4A3A" {...S} /></Part>
      <Part {...p} id="gallbladder" label="Gallbladder" at={[160, 160]}><ellipse cx="160" cy="148" rx="10" ry="16" fill="#7FB069" {...S} /></Part>
      <Part {...p} id="stomach" label="Stomach" at={[270, 120]}><path d="M205 95c30-10 80 0 90 35 8 30-15 60-50 60-25 0-35-15-30-30 5-15 25-15 25-35 0-12-20-15-35-15z" fill="#F2A07B" {...S} /></Part>
      <Part {...p} id="pancreas" label="Pancreas" at={[245, 205]}><path d="M175 200c30-15 80-25 125-15-5 10-40 22-80 28-25 3-45-3-45-13z" fill="#F5D18A" {...S} /></Part>
      <Part {...p} id="large" label="Large intestine" at={[330, 250]}><path d="M110 340V230c0-10 8-15 18-15h150c10 0 18 5 18 15v110" fill="none" stroke="#C97B5A" strokeWidth="22" strokeLinejoin="round" /></Part>
      <Part {...p} id="small" label="Small intestine" at={[200, 285]}><path d="M140 245c40 0 90 0 120 10-40 10-100 5-120 20 40 10 100 5 120 20-40 10-90 5-120 20 30 10 80 10 110 15" fill="none" stroke="#F0B8A0" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" /></Part>
      <Part {...p} id="appendix" label="Appendix" at={[95, 360]}><path d="M110 345c-5 15-12 18-18 18" stroke="#C97B5A" strokeWidth="7" strokeLinecap="round" fill="none" /></Part>
      <text x="230" y="372" fontSize="11" fill="#5B5E76">Schematic, not to scale</text>
    </svg>
  );
}

export function EndocrineDiagram(p: DiagramProps) {
  return (
    <svg viewBox="0 0 300 420" className="w-full h-auto max-h-[440px]" role="img" aria-label="Diagram of the endocrine glands">
      <path d="M150 20c28 0 45 20 45 48s-17 48-45 48-45-20-45-48 17-48 45-48zM120 120h60l45 25 10 140-35 10-5 110h-90l-5-110-35-10 10-140z" fill="#EEF0F8" stroke="#C9CDE3" strokeWidth="2" />
      <Part {...p} id="pituitary" label="Pituitary gland" at={[180, 70]}><circle cx="150" cy="72" r="8" fill="#8E4EC6" {...S} /></Part>
      <Part {...p} id="thyroid" label="Thyroid" at={[195, 130]}><path d="M130 128c5-12 15-12 20-2 5-10 15-10 20 2 3 14-8 20-20 12-12 8-23 2-20-12z" fill="#B07FE0" {...S} /></Part>
      <Part {...p} id="adrenal" label="Adrenal glands" at={[215, 240]}><g fill="#E4B84A" {...S}><path d="M115 245l12-14 12 14z" /><path d="M161 245l12-14 12 14z" /></g><g fill="#C9843B" opacity=".6"><ellipse cx="127" cy="262" rx="12" ry="18" /><ellipse cx="173" cy="262" rx="12" ry="18" /></g></Part>
      <Part {...p} id="pancreas-islets" label="Pancreatic islets" at={[100, 215]}><path d="M120 222c20-8 55-12 75-5-5 8-30 14-55 15-15 0-22-4-20-10z" fill="#F5D18A" {...S} /><g fill="#8E4EC6">{[135, 150, 165, 180].map((x) => <circle key={x} cx={x} cy="222" r="2.6" />)}</g></Part>
      <Part {...p} id="gonads" label="Ovaries / testes" at={[150, 345]}><g fill="#E6A0C4" {...S}><ellipse cx="128" cy="325" rx="10" ry="7" /><ellipse cx="172" cy="325" rx="10" ry="7" /></g></Part>
    </svg>
  );
}

export function KneeDiagram(p: DiagramProps) {
  return (
    <svg viewBox="0 0 400 400" className="w-full h-auto" role="img" aria-label="Diagram of the knee joint">
      <Part {...p} id="femur" label="Femur" at={[200, 45]}><path d="M165 10h70v120c25 5 40 25 35 50-30 10-60 8-85 0-30 10-60 8-80-5 0-25 20-40 60-45z" fill="#F4EBDD" {...S} /></Part>
      <Part {...p} id="cartilage" label="Articular cartilage" at={[300, 185]}><path d="M108 178c25 12 55 14 85 4 28 10 58 10 80-2" fill="none" stroke="#7DB7E8" strokeWidth="6" strokeLinecap="round" /><path d="M110 222c30-6 130-6 160 0" fill="none" stroke="#7DB7E8" strokeWidth="6" strokeLinecap="round" /></Part>
      <Part {...p} id="patella" label="Patella" at={[330, 140]}><ellipse cx="300" cy="140" rx="18" ry="28" fill="#EADCC5" {...S} /></Part>
      <Part {...p} id="meniscus" label="Menisci" at={[80, 205]}><g fill="#9AD0B8" {...S}><path d="M108 200c15-6 50-6 60 2-15 6-45 8-60-2z" /><path d="M212 202c10-8 45-8 60-2-15 10-45 8-60 2z" /></g></Part>
      <Part {...p} id="acl" label="Anterior cruciate ligament" at={[195, 205]}><path d="M175 180l35 45" stroke="#E5484D" strokeWidth="8" strokeLinecap="round" /></Part>
      <Part {...p} id="tibia" label="Tibia" at={[200, 330]}><path d="M105 225c40-8 130-8 170 0 0 20-25 30-40 40v125h-80V265c-20-10-50-20-50-40z" fill="#F4EBDD" {...S} /></Part>
      <Part {...p} id="fibula" label="Fibula" at={[285, 320]}><path d="M262 250h22v140h-22z" fill="#EFE3CF" {...S} /></Part>
      <text x="16" y="392" fontSize="11" fill="#5B5E76">Right knee seen from the front, schematic</text>
    </svg>
  );
}

export function BrainDiagram(p: DiagramProps) {
  return (
    <svg viewBox="0 0 400 340" className="w-full h-auto" role="img" aria-label="Diagram of the brain, side view">
      <Part {...p} id="frontal" label="Frontal lobe" at={[110, 110]}><path d="M60 170c-20-70 40-130 120-130l10 0c-5 50-5 90 5 130-40 10-90 15-135 0z" fill="#9AD9D1" {...S} /></Part>
      <Part {...p} id="parietal" label="Parietal lobe" at={[240, 75]}><path d="M190 40c60-5 110 20 130 60-30 15-70 25-120 25l-10-85z" fill="#F7D488" {...S} /></Part>
      <Part {...p} id="occipital" label="Occipital lobe" at={[330, 150]}><path d="M320 100c25 30 25 75 5 100-25-5-55-20-70-40 30-15 50-35 65-60z" fill="#F4A9A0" {...S} /></Part>
      <Part {...p} id="temporal" label="Temporal lobe" at={[205, 185]}><path d="M65 172c45 15 95 10 135-2 25-5 45-10 55-10 15 20 40 35 70 40-30 25-110 35-170 20-40-10-80-25-90-48z" fill="#B6C4F2" {...S} /></Part>
      <Part {...p} id="cerebellum" label="Cerebellum" at={[300, 250]}><path d="M240 230c30-15 80-15 95 5 5 25-30 40-65 38-25-2-40-25-30-43z" fill="#D9B3E6" {...S} /><g stroke="#171A33" strokeWidth=".8" fill="none"><path d="M250 240c25-8 60-8 78 0M248 252c25-6 60-6 80 0" /></g></Part>
      <Part {...p} id="brainstem" label="Brainstem" at={[215, 265]}><path d="M205 215h28l-5 70h-20z" fill="#E7C3A3" {...S} /></Part>
      <Part {...p} id="cord" label="Spinal cord" at={[240, 318]}><path d="M210 285h16v50h-16z" fill="#F0D7BD" {...S} /></Part>
    </svg>
  );
}

export const SYSTEM_DIAGRAMS: Record<string, (p: DiagramProps) => ReactNode> = {
  cardiovascular: HeartDiagram, respiratory: LungsDiagram, urinary: UrinaryDiagram, digestive: DigestiveDiagram,
  endocrine: EndocrineDiagram, musculoskeletal: KneeDiagram, nervous: BrainDiagram,
};

/** Whole-body map: each organ links to its body system. */
export function BodyMap({ active, onPick }: { active: string | null; onPick: (system: string) => void }) {
  const O = ({ sys, children, label }: { sys: string; children: ReactNode; label: string }) => (
    <g className="organ" data-on={active === sys} onClick={() => onPick(sys)} role="button" tabIndex={0} aria-label={label}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onPick(sys); } }} style={{ opacity: active && active !== sys ? 0.5 : 1 }}>{children}</g>
  );
  return (
    <svg viewBox="0 0 260 560" className="w-full h-auto max-h-[560px]" role="img" aria-label="Human body map">
      <path d="M130 12c24 0 38 18 38 42s-14 44-38 44-38-20-38-44 14-42 38-42zM112 100h36l4 14c34 4 52 18 58 46l14 120c2 14-14 18-18 4l-16-100-4 160-6 230c0 14-28 14-28 0l-8-200h-4l-8 200c0 14-28 14-28 0l-6-230-4-160-16 100c-4 14-20 10-18-4l14-120c6-28 24-42 58-46z" fill="#EEF0F8" stroke="#C9CDE3" strokeWidth="2" />
      <O sys="nervous" label="Brain: nervous system"><path d="M103 50c0-22 13-34 27-34s27 12 27 34c-8 6-46 6-54 0z" fill="#9AD9D1" stroke="#171A33" strokeWidth="1.4" /><path d="M127 98h6v190h-6z" fill="#9AD9D1" opacity=".7" /></O>
      <O sys="endocrine" label="Thyroid: endocrine system"><path d="M118 112c4-9 10-9 12-2 2-7 8-7 12 2 2 10-6 14-12 8-6 6-14 2-12-8z" fill="#B07FE0" stroke="#171A33" strokeWidth="1.2" /></O>
      <O sys="respiratory" label="Lungs: respiratory system"><path d="M95 140c-12 30-12 70-4 90 14 3 26 1 33-4v-84c-12-8-22-8-29-2zM165 140c12 30 12 70 4 90-14 3-26 1-33-4v-84c12-8 22-8 29-2z" fill="#9CC9F7" stroke="#171A33" strokeWidth="1.4" /></O>
      <O sys="cardiovascular" label="Heart: cardiovascular system"><path d="M132 170c8-12 26-8 26 6 0 16-18 28-26 36-8-8-26-20-26-36 0-14 18-18 26-6z" fill="#E5484D" stroke="#171A33" strokeWidth="1.4" /></O>
      <O sys="digestive" label="Liver, stomach and intestines: digestive system"><path d="M92 240c18-12 52-14 66-4-4 14-22 24-44 24-14 0-26-8-22-20z" fill="#9E4A3A" stroke="#171A33" strokeWidth="1.2" /><path d="M140 236c16-4 32 2 34 16 2 14-10 24-24 22" fill="#F2A07B" stroke="#171A33" strokeWidth="1.2" /><path d="M100 300c0-14 60-14 60 0v50c0 10-60 10-60 0z" fill="#F0B8A0" stroke="#171A33" strokeWidth="1.2" /></O>
      <O sys="urinary" label="Kidneys and bladder: urinary system"><ellipse cx="108" cy="285" rx="9" ry="14" fill="#C9843B" stroke="#171A33" strokeWidth="1.2" /><ellipse cx="152" cy="285" rx="9" ry="14" fill="#C9843B" stroke="#171A33" strokeWidth="1.2" /><ellipse cx="130" cy="372" rx="13" ry="10" fill="#F0C75E" stroke="#171A33" strokeWidth="1.2" /></O>
      <O sys="musculoskeletal" label="Knee: musculoskeletal system"><circle cx="104" cy="470" r="11" fill="#F4EBDD" stroke="#171A33" strokeWidth="1.4" /><circle cx="156" cy="470" r="11" fill="#F4EBDD" stroke="#171A33" strokeWidth="1.4" /><path d="M101 390v70M107 390v70M153 390v70M159 390v70" stroke="#D9CDB8" strokeWidth="3" /></O>
    </svg>
  );
}
