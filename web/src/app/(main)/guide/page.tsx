"use client";

import { BookOpenIcon } from "lucide-react";

import { Markdown } from "@/components/markdown";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { t } from "@/i18n";

import { GUIDE_MD } from "./guide-content";

export default function GuidePage() {
  return (
    <div className="flex h-full flex-col gap-4 p-4 md:p-6">
      <Card className="flex min-h-0 flex-1 flex-col">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BookOpenIcon className="size-5" />
            {t("Operator Guide")}
          </CardTitle>
        </CardHeader>
        <CardContent className="min-h-0 flex-1 p-0">
          <ScrollArea className="h-full px-6 pb-6">
            <div className="max-w-none">
              <Markdown text={GUIDE_MD} />
            </div>
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  );
}
