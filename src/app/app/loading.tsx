import { Skeleton } from "@/components/ui/skeleton";
export default function Loading() {
  return (
    <div role="status" aria-label="Loading / লোড হচ্ছে" className="space-y-6">
      <div className="space-y-2"><Skeleton className="h-8 w-48" /><Skeleton className="h-5 w-full max-w-lg" /></div>
      <Skeleton className="h-48 w-full" /><Skeleton className="h-24 w-full" />
      <div className="grid gap-6 lg:grid-cols-[3fr_2fr]"><Skeleton className="h-64" /><Skeleton className="h-64" /></div>
    </div>
  );
}
