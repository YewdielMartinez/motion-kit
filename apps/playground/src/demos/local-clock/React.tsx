import { useRef } from 'react';
import { useLocalClock } from '@yewdiel21/motion-kit/react';
import '../_shared/dovv-demo.css';

function Clock({ city, zone }: { city: string; zone: string }) {
  const ref = useRef<HTMLTimeElement>(null);
  useLocalClock(ref, { timeZone: zone, seconds: true });
  return (
    <li>
      <span className="dovv-row"><span className="mk-status__dot" />{city}</span>
      <time ref={ref}>--:--:--</time>
    </li>
  );
}

export default function Demo() {
  return (
    <div className="dovv-stage">
      <ul className="dovv-zones">
        <Clock city="Monterrey" zone="America/Monterrey" />
        <Clock city="Nueva York" zone="America/New_York" />
        <Clock city="Londres" zone="Europe/London" />
      </ul>
      <p className="demo-label">Con seconds: true se actualiza cada segundo.</p>
    </div>
  );
}
