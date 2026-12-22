import { EditorialDialog } from "@/components/ui/EditorialDialog";
import { useCartDrawerStore } from "@/features/cart/cartDrawerStore";

export function CartDrawer() {
  const isOpen = useCartDrawerStore((s) => s.isOpen);
  const close = useCartDrawerStore((s) => s.close);

  return (
    <EditorialDialog
      open={isOpen}
      onClose={close}
      variant="sheet-right"
      label="Giỏ hàng"
    >
      <div className="flex h-full flex-col p-6">
        <h2 className="font-display text-2xl text-[#1F1B1A] italic">Giỏ hàng</h2>
        <p className="mt-3 text-sm text-[#7A6658]">
          Giỏ hàng sẽ được hoàn thiện trong đợt triển khai tiếp theo.
        </p>
      </div>
    </EditorialDialog>
  );
}
