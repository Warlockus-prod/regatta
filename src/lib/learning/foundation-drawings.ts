/**
 * Lesson drawings from the Codex graphics kit (design/codex-visual-kit-2026-09-28,
 * graphics/drawings.js), ported for the eight foundation lessons and the rig pilot. The geometry and
 * the SVG text are the kit's, so `__tests__/lesson-graphics.test.ts` can compare
 * the output byte for byte with the kit's exports (fixtures in
 * `__tests__/fixtures/codex-graphics`). No DOM code from the kit's gallery.
 *
 * Reviewed corrections: turning sequences centre the boom at the crossing;
 * points-of-sail ease it to leeward as the course opens. In the first pilot, the kit draws the boom of the
 * wind-direction boat 24 degrees to starboard in all three states, so with the
 * wind from starboard it sits on the windward side. The lesson passes the boom
 * angle per state instead (`windDirectionBoom`): centreline head to wind, to
 * port (leeward) with the wind from starboard and from astern. With `boom: 24`
 * the output is the kit's export again.
 *
 * Numbers, symbols and strokes only: titles, legends and explanations stay in
 * localized components (src/lessons/graphics/scenes.ts).
 */

import { arrow, circle, dot, fmt, label, palettes, path, sideBoat, topBoat, type GraphicTheme } from './drawing-kit';

export type { GraphicTheme } from './drawing-kit';
export type SceneId = 'wind-direction' | 'rig-basics' | 'points-of-sail' | 'how-sail-works' | 'tacking' | 'jibing' | 'vmg-beating' | 'simple-rules' | 'mini-race';
export type SceneState = 0 | 1 | 2;

/** Drawing size of every scene (the kit's viewBox). */
export const SCENE_WIDTH = 900;
export const SCENE_HEIGHT = 560;

/**
 * Boom angle of the wind-direction boat per state: head to wind the sail flaps
 * on the centreline; with the wind from starboard the boom swings to port, the
 * leeward side; running before the wind it is eased almost square, still to port
 * (the boat stays on starboard tack).
 */
export const windDirectionBoom: Record<SceneState, number> = { 0: 0, 1: -45, 2: -80 };

export interface RenderOptions {
  /** Boom angle of the wind-direction boat; `24` reproduces the kit export. */
  boom?: number;
}

export interface AngleTaskScene {
  /** Heading off the wind in degrees: 0 head to wind, positive clockwise. */
  angle: number;
  boom: number;
  /** The mark to reach, or null when the task is finished. */
  target: number | null;
  /** Half-angle of the no-go wedge, from the shared constant. */
  noGo: number;
  /** Shown number, 0 to 180. */
  shownAngle: number;
  windLabel: string;
}

/** One boat, one handle: the mini task of a lesson, wind always from the top. */
export function renderAngleTask(scene: AngleTaskScene, theme: GraphicTheme = 'paper'): string {
  const p = palettes[theme];
  const cx = 450, cy = 290, reach = 205;
  const onCircle = (deg: number, r: number): [number, number] => [
    fmt(cx + Math.sin((deg * Math.PI) / 180) * r),
    fmt(cy - Math.cos((deg * Math.PI) / 180) * r),
  ];
  const [lx, ly] = onCircle(-scene.noGo, reach);
  const [rx, ry] = onCircle(scene.noGo, reach);
  const [hx, hy] = onCircle(scene.angle, reach);
  const d =
    path(`M${cx} ${cy}L${lx} ${ly}A${reach} ${reach} 0 0 1 ${rx} ${ry}Z`, p.faint, 2, '', p.faint) +
    path(`M${cx} ${cy}L${hx} ${hy}`, p.muted, 2, '7 7') +
    (scene.target === null ? '' : (() => {
      const [tx, ty] = onCircle(scene.target, reach);
      return circle(tx, ty, 17, p.bg, p.blue, 5);
    })()) +
    topBoat(cx, cy, scene.angle, p, 1.2, scene.boom) +
    arrow(135, 120, 135, 225, p.blue, 6) +
    label(135, 100, scene.windLabel, p.blue, 28) +
    label(765, 120, `${scene.shownAngle}°`, p.ink, 56);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SCENE_WIDTH} ${SCENE_HEIGHT}"><rect width="${SCENE_WIDTH}" height="${SCENE_HEIGHT}" fill="${p.bg}"/>${d}</svg>`;
}

export function renderScene(id: SceneId, state: SceneState, theme: GraphicTheme = 'paper', options: RenderOptions = {}): string {
  const p = palettes[theme];
  const active = (i: number) => (i === state ? p.blue : p.muted);
  let d = '';
  if (id === 'rig-basics') {
    d =
      sideBoat(p) +
      path('M522 91V78Q534 56 543 80V372L565 392', active(0), state === 0 ? 6 : 3, '6 5') +
      path('M312 346V404', active(1), state === 1 ? 6 : 3) +
      path('M528 390 417 344', active(2), state === 2 ? 6 : 3) +
      dot(570, 162, 1, p, state === 0) +
      dot(278, 375, 2, p, state === 1) +
      dot(466, 394, 3, p, state === 2);
  } else if (id === 'wind-direction') {
    const boom = options.boom ?? windDirectionBoom[state];
    d = topBoat(450, 290, 0, p, 1.25, boom) + dot(420, 140, 1, p);
    const points: [number, number, number, number][] = [
      [450, 67, 450, 162],
      [727, 290, 620, 290],
      [450, 487, 450, 417],
    ];
    const v = points[state]!;
    d +=
      arrow(v[0], v[1], v[2], v[3], p.blue, 6) +
      dot(v[0] + (state === 1 ? 0 : 54), v[1] + (state === 1 ? -49 : 0), 2, p) +
      dot(v[2] + (state === 1 ? 0 : 55), v[3] + (state === 1 ? 48 : 0), 3, p);
  } else if (id === 'points-of-sail') {
    // Audit 2026-11-28: the boat filled a tenth of the frame and had no sail. Now it is drawn
    // large, with both sails, and the angle to the wind is an arc outside the hull.
    const angle = [45, 90, 135][state]!, cx = 430, cy = 318, arc = 196, ray = 238;
    const on = (deg: number, r: number) => [fmt(cx + Math.sin((deg * Math.PI) / 180) * r), fmt(cy - Math.cos((deg * Math.PI) / 180) * r)] as const;
    // 2 at the end of the heading, 3 on the arc it measures, the number beyond the arc.
    const [ex, ey] = on(angle, arc), [hx, hy] = on(angle, ray), [nx, ny] = on(angle, ray + 34), [mx, my] = on(angle / 2, arc), [lx, ly] = on(angle / 2, arc + 80);
    d =
      path(`M${cx} ${cy}V${cy - ray}M${cx} ${cy}L${hx} ${hy}`, p.muted, 3, '9 9') +
      path(`M${cx} ${cy - arc}A${arc} ${arc} 0 0 1 ${ex} ${ey}`, p.blue, 6) +
      topBoat(cx, cy, angle, p, 1.45, [22, 48, 75][state]) +
      arrow(120, 70, 120, 200, p.blue, 7) + dot(168, 70, 1, p) +
      dot(nx, ny, 2, p) +
      dot(mx, my, 3, p) + label(lx, fmt(ly + 17), `${angle}°`, p.blue, 50);
  } else if(id==="how-sail-works"){
  d=topBoat(400,320,0,p,1.35);d+=arrow(400,295,598,139,p.blue,6);if(state!==0)d+=arrow(400,295,400,139,p.teal,5)+arrow(400,295,598,295,p.sand,5)+path("M400 139H598V295",p.muted,2,"7 7");d+=dot(598,98,1,p)+(state!==0?dot(352,163,2,p)+dot(636,299,3,p):'');if(state===2)d+=arrow(395,351,245,351,p.muted,5)+path("M377 320H419V365H377Z",p.muted,2,"6 6");
  } else if(id==="tacking"||id==="jibing"){
  const angles=id==="tacking"?[315,0,45]:[135,180,225]; const booms=id==="tacking"?[-32,0,32]:[70,0,-70];d=arrow(450,55,450,124,p.blue,4);angles.forEach((a,i)=>{d+=`<g>`+(i===state?circle(215+i*235,293,116,p.faint):"")+topBoat(215+i*235,293,a,p,1.05,booms[i])+dot(215+i*235,431,i+1,p,i===state)+"</g>";});d+=arrow(292,295,362,295,p.muted,3)+arrow(536,295,608,295,p.muted,3);
  } else if(id==="vmg-beating"){
  const a=[40,55,70][state]*Math.PI/180,cx=265,cy=415,x=cx+Math.sin(a)*285,y=cy-Math.cos(a)*285;d=path("M265 454V66",p.muted,2,"7 8")+arrow(cx,cy,x,y,p.blue,5)+arrow(cx-16,cy,cx-16,y,p.teal,6)+path(`M${x} ${y}H265`,p.muted,2,"7 7")+dot(220,76,1,p)+dot(fmt(x+37),fmt(y+12),2,p)+dot(199,fmt((cy+y)/2),3,p)+label(650,191,"6",p.ink,30)+label(650,245,`${(6*Math.cos(a)).toFixed(2)}`,p.teal,30)+label(650,302,`${[40,55,70][state]}°`,p.muted,30);
  } else if(id==="simple-rules"){
  d=arrow(450,67,450,153,p.blue,5)+dot(504,112,1,p);if(state!==1)d+=topBoat(270,310,315,p,1.25,-32)+dot(220,444,2,p);if(state!==0)d+=topBoat(630,310,45,p,1.25,32)+dot(678,444,3,p);
  } else if(id==="mini-race"){
  d=path("M260 433H655",p.blue,3,"8 6")+circle(260,433,13,p.sand)+circle(655,433,13,p.sand)+circle(445,135,16,p.sand)+dot(714,434,1,p)+dot(490,116,2,p)+dot(587,200,3,p)+arrow(160,90,160,167,p.muted,3);
  if(state===0)d+=topBoat(447,467,345,p,.42);if(state>=1)d+=path("M450 411 580 288 445 153",p.blue,4,"8 6");if(state===2)d+=path("M445 153C407 157 407 102 448 101C485 101 486 149 466 174",p.blue,4)+arrow(466,174,507,346,p.blue,4);

  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SCENE_WIDTH} ${SCENE_HEIGHT}" role="img" aria-label="${id}, state ${state + 1}"><rect width="${SCENE_WIDTH}" height="${SCENE_HEIGHT}" rx="20" fill="${p.bg}"/>${d}</svg>`;
}
