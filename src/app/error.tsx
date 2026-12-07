"use client";
import { Button, Card } from "@/components/ui";
export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <Card role="alert">
      <h1 className="text-2xl mb-3">Let’s try that again</h1>
      <p className="text-muted mb-5">
        This screen could not load. Your saved local data remains on this
        device.
      </p>
      <Button onClick={reset}>Try again</Button>
    </Card>
  );
}
