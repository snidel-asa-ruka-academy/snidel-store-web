import { EditorialDialog } from "@/components/ui/EditorialDialog";
import { useAuthModalStore } from "@/features/auth/authModalStore";

export function AuthModal() {
  const isOpen = useAuthModalStore((s) => s.isOpen);
  const close = useAuthModalStore((s) => s.close);

  return (
    <EditorialDialog open={isOpen} onClose={close} variant="modal-center" label="Đăng nhập">
      <div className="p-8">
        <h2 className="font-display text-2xl text-[#1F1B1A] italic">Đăng nhập</h2>
        <p className="mt-3 text-sm text-[#7A6658]">
          Biểu mẫu đăng nhập sẽ được hoàn thiện trong đợt triển khai tiếp theo.
        </p>
      </div>
    </EditorialDialog>
  );
}
