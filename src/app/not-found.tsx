import Link from "next/link";
import { Button, Empty } from "@/components/ui";
export default function NotFound() {
  return (
    <Empty
      title="This page took a rest day"
      description="Find your routines, training history and progress from Home."
      action={
        <Button asChild>
          <Link href="/">Back home</Link>
        </Button>
      }
    />
  );
}
