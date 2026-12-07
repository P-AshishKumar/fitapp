import Link from "next/link";
import { Button, Card, PageHeader } from "@/components/ui";

export default function ModelPreview() {
  return (
    <>
      <PageHeader eyebrow="3D PROTOTYPE" title="Human model preview" description="A first look at the CC0 rigged model available for testing." />
      <Card className="max-w-3xl">
        <div className="overflow-hidden rounded-2xl bg-[#292929]">
          <img src="/prototypes/human-preview.png" width={480} height={640} alt="Preview of a low-poly human model standing upright" className="mx-auto h-auto max-h-[640px] w-auto max-w-full" />
        </div>
        <div className="mt-5 space-y-3 text-sm text-muted">
          <p>This is a still image of the source model, not an exercise animation. The rig has been checked, but the 90/90 movement has not yet been created.</p>
          <p>The model is stylized and does not yet match FitTrack’s desired anatomical appearance. Source: Quaternius, prepared by UMRAM Bilkent; CC0 1.0.</p>
        </div>
        <Button asChild variant="secondary" className="mt-5"><Link href="/exercises/hip-90">View 90/90 exercise</Link></Button>
      </Card>
    </>
  );
}
