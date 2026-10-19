import { Cursor } from '@yewdiel21/motion-kit/react';

// The chip lives once per page (the vanilla column mounts it); React shows the dot in its own zone.
export default function Demo() {
  return (
    <div className="demo-stack">
      <section className="cursor-zone dark">
        <Cursor variant="dot" text="Drag" arrows="x" />
        <p data-mk-cursor="Arrastra">React: &lt;Cursor variant=&quot;dot&quot; arrows=&quot;x&quot; /&gt;</p>
      </section>
    </div>
  );
}
