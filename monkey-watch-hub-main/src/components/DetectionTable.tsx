import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Eye } from "lucide-react";
import { mockDetections, type DetectionRecord } from "./DetectionRecord";
import ImageViewerDialog from "./ImageViewerDialog";

const statusStyles: Record<string, string> = {
  confirmed: "bg-primary/15 text-primary border-primary/30 hover:bg-primary/20",
  reviewing: "bg-warning/15 text-warning border-warning/30 hover:bg-warning/20",
  dismissed: "bg-muted text-muted-foreground border-border hover:bg-muted",
};

const DetectionTable = () => {
  const [selectedRecord, setSelectedRecord] = useState<DetectionRecord | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  const handleView = (record: DetectionRecord) => {
    setSelectedRecord(record);
    setDialogOpen(true);
  };

  return (
    <>
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="border-border hover:bg-transparent">
              <TableHead className="font-display text-muted-foreground">ID</TableHead>
              <TableHead className="font-display text-muted-foreground">Date</TableHead>
              <TableHead className="font-display text-muted-foreground">Time</TableHead>
              <TableHead className="font-display text-muted-foreground">Location</TableHead>
              <TableHead className="font-display text-muted-foreground">Camera</TableHead>
              <TableHead className="font-display text-muted-foreground">Count</TableHead>
              <TableHead className="font-display text-muted-foreground">Confidence</TableHead>
              <TableHead className="font-display text-muted-foreground">Status</TableHead>
              <TableHead className="font-display text-muted-foreground">Image</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {mockDetections.map((record) => (
              <TableRow key={record.id} className="border-border hover:bg-secondary/50">
                <TableCell className="font-mono text-sm text-primary">{record.id}</TableCell>
                <TableCell className="font-mono text-sm">{record.date}</TableCell>
                <TableCell className="font-mono text-sm">{record.time}</TableCell>
                <TableCell className="text-sm">{record.location}</TableCell>
                <TableCell className="font-mono text-sm">{record.camera}</TableCell>
                <TableCell className="font-mono text-sm">{record.monkeyCount}</TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <div className="h-2 w-16 rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full rounded-full bg-primary"
                        style={{ width: `${record.confidence}%` }}
                      />
                    </div>
                    <span className="font-mono text-xs text-muted-foreground">{record.confidence}%</span>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge variant="outline" className={statusStyles[record.status]}>
                    {record.status}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Button
                    size="sm"
                    variant="outline"
                    className="gap-1.5 border-primary/30 text-primary hover:bg-primary/10 hover:text-primary"
                    onClick={() => handleView(record)}
                  >
                    <Eye className="h-3.5 w-3.5" />
                    View
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <ImageViewerDialog record={selectedRecord} open={dialogOpen} onOpenChange={setDialogOpen} />
    </>
  );
};

export default DetectionTable;
