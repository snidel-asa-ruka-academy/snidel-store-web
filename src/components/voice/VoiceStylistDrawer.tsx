import { Mic } from "lucide-react";
import { EditorialDialog } from "@/components/ui/EditorialDialog";
import { useVoiceDrawerStore } from "@/features/voice";

export function VoiceStylistDrawer() {
  const isOpen = useVoiceDrawerStore((s) => s.isOpen);
  const close = useVoiceDrawerStore((s) => s.close);
  const open = useVoiceDrawerStore((s) => s.open);

  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={open}
        aria-label="Mở trợ lý thời trang giọng nói"
        className="fixed right-4 bottom-20 z-[60] flex h-12 w-12 cursor-pointer items-center justify-center rounded-full bg-[#1F1B1A] text-[#FAF7F2] shadow-[0_10px_28px_-10px_rgba(31,27,26,0.4)] transition-transform duration-200 hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F1B1A] sm:right-6"
      >
        <Mic className="h-5 w-5" aria-hidden="true" />
      </button>
    );
  }

  return (
    <EditorialDialog open={isOpen} onClose={close} variant="sheet-right" label="Trợ lý giọng nói">
      <div className="flex h-full flex-col p-6">
        <h2 className="font-display text-2xl text-[#1F1B1A] italic">AI Voice Stylist</h2>
        <p className="mt-3 text-sm text-[#7A6658]">
          Trợ lý giọng nói sẽ được hoàn thiện trong đợt triển khai tiếp theo.
        </p>
      </div>
    </EditorialDialog>
  );
}
