import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { supabase } from "@/lib/supabase-browser";

// Adds/removes a product from the signed-in user's "Polecane" storefront on their profile.
export function PickButton({ userId, productId, size = "lg", className }: { userId: string; productId: string; size?: "lg" | "sm"; className?: string }) {
  const qc = useQueryClient();
  const key = ["my-picks", userId];
  const { data: picks } = useQuery({
    queryKey: key,
    queryFn: async () => {
      const { data } = await supabase.from("affiliate_picks").select("product_id").eq("user_id", userId);
      return (data ?? []).map((r) => r.product_id);
    },
  });
  const picked = picks?.includes(productId) ?? false;
  const toggle = async () => {
    const { error } = picked
      ? await supabase.from("affiliate_picks").delete().eq("user_id", userId).eq("product_id", productId)
      : await supabase.from("affiliate_picks").insert({ user_id: userId, product_id: productId });
    if (error) return toast.error("Nie udało się zapisać");
    toast.success(picked ? "Usunięto z Twojej witryny" : "Dodano do Twojej witryny na profilu");
    await qc.invalidateQueries({ queryKey: key });
    await qc.invalidateQueries({ queryKey: ["profile-picks", userId] });
  };
  return (
    <Button onClick={toggle} size={size} variant="outline" className={cn(size === "lg" && "h-12", className)}>
      {picked ? <Check /> : <Plus />}
      {picked ? "W mojej witrynie" : "Dodaj do mojej witryny"}
    </Button>
  );
}
