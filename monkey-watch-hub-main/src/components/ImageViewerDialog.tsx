import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { DetectionRecord } from "./DetectionRecord";

interface Props {
  record: DetectionRecord | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const ImageViewerDialog = ({ record, open, onOpenChange }: Props) => {
  if (!record) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl border-border bg-card">
        <DialogHeader>
          <DialogTitle className="font-display text-foreground">
            {record.id} — {record.location}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <img
            src={record.image}
            alt={`Detection at ${record.location}`}
            className="w-full rounded-lg border border-border"
            width={640}
            height={512}
          />
          <div className="flex flex-wrap gap-4 font-mono text-sm text-muted-foreground">
            <span>📅 {record.date}</span>
            <span>🕐 {record.time}</span>
            <span>📷 {record.camera}</span>
            <span>🐒 Count: {record.monkeyCount}</span>
            <span>🎯 Confidence: {record.confidence}%</span>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ImageViewerDialog;
