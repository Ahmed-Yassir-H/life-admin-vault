import { Download, FileJson, Sheet } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const EXPORT = "/api/export";

/** Download links. Plain <a download>: the browser saves the file. */
export function YourDataCard({ householdName }: { householdName: string }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Your data</CardTitle>
        <CardDescription>
          Download a copy whenever you like. It is yours.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        <Button asChild variant="outline" className="justify-start">
          <a href={`${EXPORT}?type=account`} download>
            <FileJson aria-hidden /> Everything, as JSON
            <Download className="ml-auto" aria-hidden />
          </a>
        </Button>
        <Button asChild variant="outline" className="justify-start">
          <a href={`${EXPORT}?type=documents`} download>
            <Sheet aria-hidden />
            <span className="truncate">{householdName} documents (CSV)</span>
            <Download className="ml-auto" aria-hidden />
          </a>
        </Button>
        <Button asChild variant="outline" className="justify-start">
          <a href={`${EXPORT}?type=subscriptions`} download>
            <Sheet aria-hidden />
            <span className="truncate">
              {householdName} subscriptions (CSV)
            </span>
            <Download className="ml-auto" aria-hidden />
          </a>
        </Button>
        <p className="text-xs text-muted-foreground">
          Photos are not included in the files. Open a document to download its
          photos.
        </p>
      </CardContent>
    </Card>
  );
}
