import { Copy, Printer, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

import { AccessCard } from "@/components/auth/AccessCard";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { useMediaQuery } from "@/hooks/use-media-query";

interface CodeRevealDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  patientName: string;
  accessCode: string;
  qrCodeData: string;
}

export function CodeRevealDialog({
  open,
  onOpenChange,
  patientName,
  accessCode,
  qrCodeData,
}: CodeRevealDialogProps) {
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const qrUrl = qrCodeData ? `${window.location.origin}${qrCodeData}` : "";

  const handleCopy = () => {
    void navigator.clipboard.writeText(accessCode);
    toast.success("Code copied to clipboard");
  };

  const handlePrint = () => {
    window.print();
  };

  const body = (
    <>
      <div className="flex justify-center py-4">
        <AccessCard patientName={patientName} accessCode={accessCode} qrUrl={qrUrl} />
      </div>
      <div className="flex justify-center gap-3">
        <Button variant="outline" size="sm" onClick={handleCopy}>
          <Copy className="size-3.5" />
          Copy Code
        </Button>
        <Button variant="outline" size="sm" onClick={handlePrint}>
          <Printer className="size-3.5" />
          Print Card
        </Button>
      </div>
    </>
  );

  if (isDesktop) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="mb-0.5 flex items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10">
                <CheckCircle2 className="size-5 text-emerald-600 dark:text-emerald-400" />
              </div>
              <DialogTitle>Patient Access Code</DialogTitle>
            </div>
            <DialogDescription>
              Save or print the access card for{" "}
              <span className="font-medium text-foreground">{patientName}</span>. The patient will
              use this to log in.
            </DialogDescription>
          </DialogHeader>
          {body}
          <DialogFooter className="pt-3">
            <Button onClick={() => onOpenChange(false)} className="w-full sm:w-auto">
              Done
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent>
        <DrawerHeader className="text-left">
          <DrawerTitle>Patient Access Code</DrawerTitle>
          <DrawerDescription>
            Save or print the access card for{" "}
            <span className="font-medium text-foreground">{patientName}</span>. The patient will use
            this to log in.
          </DrawerDescription>
        </DrawerHeader>
        <div className="px-4">{body}</div>
        <DrawerFooter className="pt-4">
          <Button onClick={() => onOpenChange(false)}>Done</Button>
          <DrawerClose asChild>
            <Button variant="outline">Close</Button>
          </DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
