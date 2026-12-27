import { projectGlobe, type RegionPoint } from "@/lib/journey";

// Original, deliberately simplified coastlines; this is an illustration, not a street map.
const LAND: number[][][] = [
  [[-168,70],[-140,70],[-120,75],[-80,72],[-58,52],[-65,45],[-82,25],[-88,18],[-100,20],[-110,30],[-125,48],[-150,60]],
  [[-81,12],[-65,10],[-50,0],[-35,-8],[-40,-22],[-55,-35],[-68,-55],[-75,-40],[-80,-15]],
  [[-52,60],[-42,62],[-20,78],[-35,83],[-55,78]],
  [[-17,35],[0,37],[12,33],[33,31],[50,12],[42,-5],[35,-25],[20,-35],[10,-18],[-5,5],[-17,15]],
  [[-10,36],[-10,58],[10,70],[40,70],[60,60],[100,75],[150,65],[170,55],[145,42],[120,20],[105,5],[95,20],[80,8],[65,25],[45,30],[30,40],[15,38]],
  [[112,-12],[135,-10],[153,-25],[145,-38],[117,-35]],
  [[47,-13],[50,-16],[47,-26],[44,-23]],
  [[130,32],[140,40],[145,44],[142,34]],
  [[166,-34],[178,-38],[173,-47],[168,-43]],
];

function coastPath(points: number[][], center: RegionPoint) {
  const projected = points.map(([longitude = 0, latitude = 0]) => projectGlobe({ latitude, longitude }, center));
  if (!projected.some((point) => point.visible)) return "";
  return projected.map((point, i) => `${i === 0 ? "M" : "L"}${point.x.toFixed(1)},${point.y.toFixed(1)}`).join(" ") + "Z";
}

export function JourneyGlobe({ center, destination, travelling }: { center: RegionPoint; destination: RegionPoint; travelling: boolean }) {
  const marker = projectGlobe(destination, center);
  return (
    <svg className="journey-globe" viewBox="0 0 500 500" role="img" aria-label="Terra ilustrada com continentes e uma trilha até a sua região">
      <defs>
        <radialGradient id="journey-ocean" cx="32%" cy="24%" r="78%">
          <stop stopColor="var(--sky-bottom)" /><stop offset=".45" stopColor="var(--sky-top)" /><stop offset="1" stopColor="var(--bar-deep)" />
        </radialGradient>
        <radialGradient id="journey-shade" cx="25%" cy="22%" r="85%">
          <stop offset=".5" stopColor="var(--ink)" stopOpacity="0" /><stop offset="1" stopColor="var(--ink)" stopOpacity=".55" />
        </radialGradient>
        <clipPath id="journey-disc"><circle cx="250" cy="250" r="185" /></clipPath>
      </defs>
      <circle cx="250" cy="250" r="199" fill="none" stroke="var(--xp)" strokeWidth="2" opacity=".2" />
      <circle cx="250" cy="250" r="191" fill="var(--sky-top)" opacity=".15" />
      <circle cx="250" cy="250" r="185" fill="url(#journey-ocean)" />
      <g clipPath="url(#journey-disc)">
        {LAND.map((points, i) => <path key={i} d={coastPath(points, center)} fill="var(--grass)" stroke="var(--grass-line)" strokeWidth="2" strokeLinejoin="round" />)}
        <ellipse cx="250" cy="250" rx="185" ry="55" fill="none" stroke="var(--bar-foreground)" opacity=".13" />
        <ellipse cx="250" cy="250" rx="90" ry="185" fill="none" stroke="var(--bar-foreground)" opacity=".13" />
        <circle cx="250" cy="250" r="185" fill="url(#journey-shade)" />
        <path d="M115 170q30-17 50-3m100-42q28-14 50 0m5 175q22-13 42-2" fill="none" stroke="var(--bar-foreground)" strokeWidth="12" strokeLinecap="round" opacity=".5" />
        {travelling && marker.visible && <g>
          <path className="journey-trail" d={`M115 325 Q120 155 ${marker.x} ${marker.y}`} fill="none" stroke="var(--gold)" strokeWidth="3" strokeDasharray="5 7" />
          <circle cx={marker.x} cy={marker.y} r="17" fill="var(--gold)" opacity=".2" />
          <circle cx={marker.x} cy={marker.y} r="7" fill="var(--gold)" stroke="var(--bar-foreground)" strokeWidth="3" />
        </g>}
      </g>
      <circle cx="250" cy="250" r="185" fill="none" stroke="var(--sky-bottom)" strokeWidth="2" opacity=".55" />
    </svg>
  );
}
