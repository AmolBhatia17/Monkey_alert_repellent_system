import monkeyImg1 from "@/assets/monkey-detection-1.jpg";
import monkeyImg2 from "@/assets/monkey-detection-2.jpg";
import monkeyImg3 from "@/assets/monkey-detection-3.jpg";

export interface DetectionRecord {
  id: string;
  date: string;
  time: string;
  location: string;
  camera: string;
  confidence: number;
  status: "confirmed" | "reviewing" | "dismissed";
  monkeyCount: number;
  image: string;
}

export const mockDetections: DetectionRecord[] = [
  { id: "DET-001", date: "2026-04-03", time: "07:49:32", location: "Main Entrance - Block A", camera: "CAM-01", confidence: 94, status: "confirmed", monkeyCount: 1, image: monkeyImg1 },
  { id: "DET-002", date: "2026-04-03", time: "06:15:07", location: "Campus Bench - Garden Area", camera: "CAM-04", confidence: 89, status: "confirmed", monkeyCount: 1, image: monkeyImg2 },
  { id: "DET-003", date: "2026-04-02", time: "22:33:41", location: "Library Building - Front", camera: "CAM-07", confidence: 78, status: "reviewing", monkeyCount: 3, image: monkeyImg3 },
  { id: "DET-004", date: "2026-04-02", time: "14:20:55", location: "Cafeteria Entrance", camera: "CAM-02", confidence: 92, status: "confirmed", monkeyCount: 2, image: monkeyImg1 },
  { id: "DET-005", date: "2026-04-01", time: "09:05:18", location: "Parking Lot B", camera: "CAM-09", confidence: 45, status: "dismissed", monkeyCount: 0, image: monkeyImg2 },
  { id: "DET-006", date: "2026-04-01", time: "03:12:44", location: "Sports Complex Gate", camera: "CAM-12", confidence: 87, status: "confirmed", monkeyCount: 1, image: monkeyImg3 },
  { id: "DET-007", date: "2026-03-31", time: "18:45:09", location: "Admin Building - Side", camera: "CAM-03", confidence: 91, status: "confirmed", monkeyCount: 2, image: monkeyImg1 },
  { id: "DET-008", date: "2026-03-31", time: "11:30:22", location: "Hostel Block C", camera: "CAM-06", confidence: 67, status: "reviewing", monkeyCount: 1, image: monkeyImg2 },
];
