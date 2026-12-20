import { useEffect, useRef, useState } from "react";
import Cropper, { type Area } from "react-easy-crop";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { cropCover } from "@/lib/cover-crop";
import { toast } from "sonner";

export function CoverEditor({ file, existingUrl, onChange }: {
  file: File | null;
  existingUrl?: string | null;
  onChange: (file: File | null) => void;
}) {
  const [preview, setPreview] = useState("");
  const [original, setOriginal] = useState("");
  const originalFile = useRef<File | null>(null);
  const emittedFile = useRef<File | null>(null);
  const [open, setOpen] = useState(false);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [aspect, setAspect] = useState(4 / 3);
  const [area, setArea] = useState<Area | null>(null);
  const [saving, setSaving] = useState(false);
  const [changed, setChanged] = useState(false);

  useEffect(() => {
    const url = file ? URL.createObjectURL(file) : existingUrl ?? "";
    setPreview(url);
    return () => { if (file) URL.revokeObjectURL(url); };
  }, [file, existingUrl]);

  // Keep the original object URL alive across our own crop results.
  // A separate source is recreated on each new input, not each crop.
  const source = useRef("");
  useEffect(() => {
    if (file && file === emittedFile.current) return;
    if (source.current.startsWith("blob:")) URL.revokeObjectURL(source.current);
    source.current = file ? URL.createObjectURL(file) : existingUrl ?? "";
    originalFile.current = file;
    setOriginal(source.current);
    setChanged(false);
    setOpen(false);
  }, [file, existingUrl]);
  useEffect(() => () => { if (source.current.startsWith("blob:")) URL.revokeObjectURL(source.current); }, []);

  if (!preview) return <p className="text-xs text-muted-foreground">Okładka wypełni kadr 4:3. Możesz opcjonalnie przyciąć ją ręcznie.</p>;

  async function save() {
    if (!area || saving) return;
    setSaving(true);
    try {
      const result = await cropCover(original, area, originalFile.current?.name ?? "okladka");
      emittedFile.current = result;
      onChange(result);
      setChanged(true);
      setOpen(false);
    } catch {
      toast.error("Nie udało się przyciąć okładki. Spróbuj ponownie lub wgraj obraz z urządzenia.");
    } finally { setSaving(false); }
  }

  return <div className="space-y-2">
    <div className="aspect-[4/3] overflow-hidden rounded-lg border bg-muted">
      <img src={preview} alt="Podgląd okładki" className="h-full w-full object-cover" />
    </div>
    <div className="flex flex-wrap gap-2">
      <Button type="button" variant="outline" size="sm" onClick={() => { setCrop({ x: 0, y: 0 }); setZoom(1); setArea(null); setOpen(true); }}>Przytnij okładkę</Button>
      {changed && <Button type="button" variant="ghost" size="sm" onClick={() => {
        emittedFile.current = null;
        onChange(originalFile.current);
        setChanged(false);
      }}>Przywróć oryginał</Button>}
    </div>
    <p className="text-xs text-muted-foreground">Tak okładka będzie wyglądać w katalogu. Brzegi mogą zostać przycięte — wybierz „Przytnij okładkę”, aby ustawić kadr. Proporcje 4:3 pasują do katalogu.</p>
    <Dialog open={open} onOpenChange={(value) => { if (!saving) setOpen(value); }}>
      <DialogContent className="max-w-xl max-h-[95dvh] overflow-y-auto">
        <DialogTitle>Przytnij okładkę</DialogTitle>
        <DialogDescription>Przesuń obraz palcem lub myszą i ustaw przybliżenie. Zapis zmieni tylko okładkę, nie plik produktu.</DialogDescription>
        <div className="relative h-[min(42dvh,360px)] overflow-hidden rounded-lg bg-muted" data-testid="cover-crop-area">
          <Cropper image={original} crop={crop} zoom={zoom} aspect={aspect} onCropChange={setCrop} onZoomChange={setZoom} onCropComplete={(_, pixels) => setArea(pixels)} onCropAreaChange={(_, pixels) => setArea(pixels)} />
        </div>
        <div className="flex flex-wrap gap-2" aria-label="Proporcje kadru">
          {[{ label: "4:3", value: 4 / 3 }, { label: "Kwadrat", value: 1 }, { label: "Pionowa 2:3", value: 2 / 3 }, { label: "16:9", value: 16 / 9 }].map((option) =>
            <Button key={option.label} type="button" size="sm" variant={aspect === option.value ? "default" : "outline"} aria-pressed={aspect === option.value} onClick={() => { setAspect(option.value); setCrop({ x: 0, y: 0 }); setZoom(1); setArea(null); }}>{option.label}</Button>)}
        </div>
        <Label htmlFor="cover-zoom">Przybliżenie</Label>
        <input id="cover-zoom" type="range" min="1" max="3" step="0.01" value={zoom} onChange={(e) => setZoom(Number(e.target.value))} className="w-full accent-primary" />
        <p className="text-xs text-muted-foreground">Obraz można też przesuwać strzałkami po wybraniu obszaru kadru.</p>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" disabled={saving} onClick={() => setOpen(false)}>Anuluj</Button>
          <Button type="button" disabled={!area || saving} onClick={save}>{saving ? "Zapisywanie…" : "Zapisz kadr"}</Button>
        </div>
      </DialogContent>
    </Dialog>
  </div>;
}
