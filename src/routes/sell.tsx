import { SHARE_IMAGE_META } from "@/lib/share-image";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { validateCleanText } from "@/lib/profanity";
import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { getEditableListing, updateOwnListing } from "@/lib/listing-edit.functions";
import { FormSection, PageHeading, PageShell } from "@/components/page-layout";
import { Input } from "@/components/ui/input";
import { CoverEditor } from "@/components/cover-editor";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/lib/supabase-browser";
import { toast } from "sonner";
import { Droplets, Loader2, Info, X, Plus } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { useServerFn } from "@tanstack/react-start";
import { validateUploadedFile } from "@/lib/upload-validate.functions";
import { uploadWithProgress } from "@/lib/upload-with-progress";
import { UploadStatus, uploadPercent, type UploadState } from "@/components/upload-status";
import { reviewListing } from "@/lib/moderation.functions";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { buyerPriceOf } from "@/lib/pricing";
import { referralEarning } from "@/lib/referral-earnings";
import { validatePrice } from "@/lib/pricing-rules";
import { ConnectPayoutsCard, useConnectStatus } from "@/components/connect-payouts-card";
import { saveSellDraft, loadSellDraft, clearSellDraft } from "@/lib/sell-draft";
import {
  LICENSE_TYPE_LABELS,
  LICENSE_DURATION_LABELS,
  LICENSE_OPTION_HELP,
  DELIVERY_MODE_LABELS,
  TERRITORY_PRESET_LABELS,
  presetForType,
  generateLicenseText,
  type LicenseType,
  type LicenseLimit,
  type LicenseDuration,
  type LicenseTerms,
  type DeliveryMode,
  type TerritoryPreset,
} from "@/lib/license";
const safeFileName = (n: string) => n.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ł/g, "l").replace(/Ł/g, "L").replace(/[^a-zA-Z0-9._-]+/g, "_").replace(/_+/g, "_").slice(-120) || "plik";

const SAFE_IMAGE_MIME = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const SAFE_IMAGE_EXT = [".jpg", ".jpeg", ".png", ".webp", ".gif"];
const FORBIDDEN_EXT = [".svg", ".html", ".htm", ".xhtml", ".xml", ".js", ".mjs"];

function checkImageFile(file: File) {
  const name = file.name.toLowerCase();
  if (FORBIDDEN_EXT.some((e) => name.endsWith(e))) return "File type not allowed";
  if (!SAFE_IMAGE_EXT.some((e) => name.endsWith(e))) return "Use JPG, PNG, WebP or GIF";
  if (file.type && !SAFE_IMAGE_MIME.includes(file.type)) return "File type not allowed";
  if (file.size > 10 * 1024 * 1024) return "Image too large (max 10 MB)";
  return null;
}

function checkProductFile(file: File) {
  const name = file.name.toLowerCase();
  if (FORBIDDEN_EXT.some((e) => name.endsWith(e))) return "File type not allowed";
  if (file.size > 500 * 1024 * 1024) return "Plik jest za duży (maks. 500 MB)";
  return null;
}

// Formaty, które można odtworzyć bezpośrednio w przeglądarce (streaming).
const STREAMABLE_EXT = [
  ".mp3",
  ".wav",
  ".ogg",
  ".m4a",
  ".aac",
  ".flac",
  ".mp4",
  ".webm",
  ".mov",
  ".m4v",
];
const DOWNLOAD_ONLY_HINT = ".zip, .rar, .psd, .ai, .pdf, .fbx, .blend, .wav bez odtwarzacza, itp.";
export function isStreamableFile(file: File | null | undefined): boolean {
  if (!file) return false;
  const n = file.name.toLowerCase();
  return STREAMABLE_EXT.some((e) => n.endsWith(e));
}

async function generateWatermarkedImage(source: File, watermarkText: string): Promise<File> {
  const dataUrl: string = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error("Nie udało się odczytać obrazu"));
    reader.readAsDataURL(source);
  });
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const i = new Image();
    i.onload = () => resolve(i);
    i.onerror = () => reject(new Error("Niepoprawny obraz okładki"));
    i.src = dataUrl;
  });
  const maxDim = 1600;
  const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
  const w = Math.round(img.width * scale);
  const h = Math.round(img.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas nieobsługiwany");
  ctx.drawImage(img, 0, 0, w, h);

  // Dimming overlay for contrast
  ctx.fillStyle = "rgba(0,0,0,0.18)";
  ctx.fillRect(0, 0, w, h);

  const text = (watermarkText || "PREVIEW").toUpperCase();
  const diag = Math.sqrt(w * w + h * h);
  const fontSize = Math.max(28, Math.floor(diag / Math.max(6, text.length * 0.9)));
  ctx.font = `900 ${fontSize}px "Space Grotesk", Inter, system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  // Big diagonal main watermark
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.rotate(-Math.atan2(h, w));
  ctx.fillStyle = "rgba(255,255,255,0.32)";
  ctx.strokeStyle = "rgba(0,0,0,0.55)";
  ctx.lineWidth = Math.max(2, fontSize / 22);
  ctx.strokeText(text, 0, 0);
  ctx.fillText(text, 0, 0);
  ctx.restore();

  // Tiled subtle repetition so it's harder to crop out
  ctx.save();
  ctx.globalAlpha = 0.18;
  ctx.fillStyle = "#ffffff";
  const smallFont = Math.max(16, Math.floor(fontSize / 3.2));
  ctx.font = `700 ${smallFont}px "Space Grotesk", Inter, system-ui, sans-serif`;
  const stepX = smallFont * (text.length * 0.7 + 4);
  const stepY = smallFont * 5;
  for (let y = -h; y < h * 2; y += stepY) {
    for (let x = -w; x < w * 2; x += stepX) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(-Math.PI / 6);
      ctx.fillText(text, 0, 0);
      ctx.restore();
    }
  }
  ctx.restore();

  const blob: Blob = await new Promise((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Nie udało się wygenerować pliku"))),
      "image/jpeg",
      0.85,
    ),
  );
  const base = source.name.replace(/\.[^.]+$/, "");
  return new File([blob], `${base}-watermark.jpg`, { type: "image/jpeg" });
}

/** Info icon that shows help both on hover (desktop, Tooltip) and on click/tap (mobile, Popover). */
function HelpIcon({ help, className }: { help?: string; className?: string }) {
  const [open, setOpen] = useState(false);
  if (!help) return null;
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <Tooltip>
        <TooltipTrigger asChild>
          <PopoverTrigger asChild>
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                setOpen((o) => !o);
              }}
              className="inline-flex shrink-0"
              aria-label="Więcej informacji"
            >
              <Info
                className={className ?? "h-3.5 w-3.5 text-muted-foreground hover:text-primary"}
              />
            </button>
          </PopoverTrigger>
        </TooltipTrigger>
        <TooltipContent side="top" className="max-w-xs text-xs leading-relaxed">
          {help}
        </TooltipContent>
      </Tooltip>
      <PopoverContent side="top" className="max-w-xs text-xs leading-relaxed w-auto">
        {help}
      </PopoverContent>
    </Popover>
  );
}

function HelpLabel({ text, help }: { text: string; help?: string }) {
  return (
    <div className="flex items-center gap-1.5">
      <Label className="text-xs">{text}</Label>
      <HelpIcon help={help} />
    </div>
  );
}

/** Inline, non-blocking contradiction warnings shown near license option fields. */
function contradictionWarning(
  key: string,
  terms: LicenseTerms,
  licType: LicenseType,
): string | undefined {
  return undefined;
}

const LICENSE_TYPE_HELP: Record<LicenseType, string> = {
  personal:
    "Dla osób prywatnych. Kupujący używa pliku tylko na własne potrzeby. Brak zgody na komercję i zarabianie.",
  commercial:
    "Dla freelancerów i małych firm. Pozwala używać pliku komercyjnie i w pracach dla klientów, do 5 000 sprzedanych egzemplarzy.",
  extended_commercial:
    "Dla większych agencji i projektów na dużą skalę. Pełna komercja, projekty dla klientów, NFT i brak obowiązku podawania autora, do 50 000 egzemplarzy.",
  exclusive:
    "Wyłączność na plik. Kupujący otrzymuje szerokie prawa, w tym odsprzedaż i redystrybucję, a produkt powinien zostać wycofany dla innych kupujących.",
};

/** Diff against the last applied preset — used for a subtle "deviates from standard" note. */
function deviatesFromPreset(
  key: keyof LicenseTerms,
  terms: LicenseTerms,
  preset: LicenseTerms | null,
): boolean {
  if (!preset) return false;
  return JSON.stringify(terms[key] ?? null) !== JSON.stringify(preset[key] ?? null);
}

function DeviationNote({ show, licType }: { show: boolean; licType: LicenseType }) {
  if (!show) return null;
  return (
    <p className="text-[11px] text-amber-700">
      Ta zmiana odbiega od standardowej licencji {LICENSE_TYPE_LABELS[licType]} — upewnij się, że to
      zamierzone.
    </p>
  );
}

export const Route = createFileRoute("/sell")({
  staticData: { sitemap: false },
  validateSearch: (search) => z.object({ edit: z.string().uuid().optional() }).parse(search),
  head: () => ({ meta: [
    { title: "Wystaw produkt cyfrowy — vlnd" },
    { name: "description", content: "Dodaj własny e-book, planner lub inny materiał cyfrowy do sprzedaży na vlnd." },
    { property: "og:title", content: "Wystaw produkt cyfrowy — vlnd" },
    { property: "og:description", content: "Dodaj własny e-book, planner lub inny materiał cyfrowy do sprzedaży na vlnd." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    ...SHARE_IMAGE_META,
  ] }),

  component: Sell,
});

function Sell() {
  const { user, loading } = useAuth();
  const { edit } = Route.useSearch();
  const queryClient = useQueryClient();
  const fetchEditable = useServerFn(getEditableListing);
  const saveEdited = useServerFn(updateOwnListing);
  const { data: existing, isPending: editLoading, error: editError } = useQuery({
    queryKey: ["editable-listing", user?.id, edit],
    enabled: !!user && !!edit,
    queryFn: () => { if (!edit) throw new Error("Brak ogłoszenia"); return fetchEditable({ data: { productId: edit } }); },
  });
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [upload, setUpload] = useState<UploadState | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("0");
  const [categoryId, setCategoryId] = useState<string>("");
  const [customCategory, setCustomCategory] = useState<string>("");

  const [tags, setTags] = useState("");
  const [tradable, setTradable] = useState(true);
  const [previewFile, setPreviewFile] = useState<File | null>(null);
  const [productFiles, setProductFiles] = useState<File[]>([]);
  const [keptFiles, setKeptFiles] = useState<string[]>([]);
  const productFileInput = useRef<HTMLInputElement>(null);
  const [sampleFile, setSampleFile] = useState<File | null>(null);
  const [removeSample, setRemoveSample] = useState(false);
  const [generatingWatermark, setGeneratingWatermark] = useState(false);
  const [licType, setLicType] = useState<LicenseType>("personal");
  const [licTerms, setLicTerms] = useState<LicenseTerms>(() => presetForType("personal"));
  const [presetSnapshot, setPresetSnapshot] = useState<LicenseTerms | null>(() =>
    presetForType("personal"),
  );
  const [licCustom, setLicCustom] = useState("");
  const [licMaxStreams, setLicMaxStreams] = useState("");

  const [affiliatePct, setAffiliatePct] = useState<string>("10");

  useEffect(() => {
    if (!existing) return;
    setKeptFiles((existing.file_paths.length ? existing.file_paths : [existing.file_path]).filter((p): p is string => Boolean(p)));
    setTitle(existing.title); setDescription(existing.description ?? ""); setPrice(String(existing.price));
    setCategoryId(existing.category_id ?? ""); setCustomCategory(existing.custom_category ?? "");
    setTags((existing.tags ?? []).join(", ")); setTradable(existing.is_tradable);
    setAffiliatePct(String(existing.affiliate_commission_pct));
    const terms = existing.license_terms as LicenseTerms;
    setLicTerms(terms); setLicType(terms.license_type ?? "personal");
    setPresetSnapshot(presetForType(terms.license_type ?? "personal"));
    setLicCustom(terms.custom_terms ?? ""); setLicMaxStreams(terms.max_streams ? String(terms.max_streams) : "");
    setPreviewFile(null); setProductFiles([]); setSampleFile(null);
  }, [existing]);

  const setLic = (patch: Partial<LicenseTerms>) => setLicTerms((prev) => ({ ...prev, ...patch }));
  const applyPreset = (type: LicenseType) => {
    setLicType(type);
    const preset = presetForType(type);
    setLicTerms(preset);
    setPresetSnapshot(preset);
    setLicMaxStreams("");
  };

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/auth" });
  }, [user, loading, navigate]);

  const { data: cats } = useQuery({
    queryKey: ["cats-sell"],
    queryFn: async () => (await supabase.from("categories").select("*").order("name")).data ?? [],
  });

  useEffect(() => {
    if (existing?.category_id && cats?.length) setCategoryId(existing.category_id);
  }, [existing?.category_id, cats]);

  const isOtherCategory = (cats ?? []).some((c: any) => c.id === categoryId && c.slug === "other");

  const { data: sellerProfile } = useQuery({
    queryKey: ["seller-profile", user?.id],
    enabled: !!user?.id,
    queryFn: async () =>
      (
        await supabase
          .from("profiles")
          .select("display_name, username")
          .eq("id", user!.id)
          .maybeSingle()
      ).data as any,
  });
  const sellerName =
    sellerProfile?.display_name?.trim() || sellerProfile?.username?.trim() || "PREVIEW";

  const { data: connectStatus } = useConnectStatus(!!user);

  const saveDraft = () =>
    saveSellDraft({
      userId: user?.id,
      title,
      description,
      price,
      categoryId,
      customCategory,
      tags,
      tradable,
      previewFile,
      productFiles,
      sampleFile,
      licType,
      licTerms,
      licCustom,
      licMaxStreams,
      affiliatePct,
    });

  // Back from Stripe onboarding: restore the form exactly as the creator left it.
  useEffect(() => {
    if (!user || edit) return;
    let cancelled = false;
    loadSellDraft().then((d) => {
      if (cancelled || !d || d.userId !== user.id) return;
      setTitle(d.title ?? "");
      setDescription(d.description ?? "");
      setPrice(d.price ?? "0");
      setCategoryId(d.categoryId ?? "");
      setCustomCategory(d.customCategory ?? "");
      setTags(d.tags ?? "");
      setTradable(d.tradable ?? true);
      setPreviewFile(d.previewFile ?? null);
      setProductFiles(d.productFiles ?? []);
      setSampleFile(d.sampleFile ?? null);
      if (d.licType) setLicType(d.licType);
      if (d.licTerms) setLicTerms(d.licTerms);
      setLicCustom(d.licCustom ?? "");
      setLicMaxStreams(d.licMaxStreams ?? "");
      setAffiliatePct(d.affiliatePct ?? "10");
      toast.success("Przywróciliśmy Twój formularz wraz z wgranymi plikami.");
      const url = new URL(window.location.href);
      url.searchParams.delete("draft");
      url.searchParams.delete("connect");
      window.history.replaceState({}, "", url.pathname + url.search);
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, edit]);

  const validateFile = useServerFn(validateUploadedFile);
  const reviewListingFn = useServerFn(reviewListing);

  const handleGenerateWatermark = async () => {
    if (!sampleFile) {
      toast.error("Najpierw wgraj plik próbki (obraz) — na nim nałożymy znak wodny.");
      return;
    }
    const imgErr = checkImageFile(sampleFile);
    if (imgErr) {
      toast.error(`Próbka musi być obrazem (JPG/PNG/WebP/GIF): ${imgErr}`);
      return;
    }
    setGeneratingWatermark(true);
    try {
      const watermarked = await generateWatermarkedImage(sampleFile, sellerName);
      setSampleFile(watermarked);
      toast.success("Znak wodny nałożony na próbkę.");
    } catch (err: any) {
      toast.error(err?.message ?? "Nie udało się wygenerować znaku wodnego");
    } finally {
      setGeneratingWatermark(false);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const priceErr = validatePrice(price);
    if (priceErr) return toast.error(priceErr);
    if (!user) return;

    const coverFile =
      previewFile ?? (sampleFile && checkImageFile(sampleFile) === null ? sampleFile : null);
    if (!coverFile && !existing?.preview_url) {
      return toast.error(
        "Wgraj okładkę produktu albo wybierz próbkę jako okładkę — to pole jest wymagane.",
      );
    }
    if (productFiles.length === 0 && keptFiles.length === 0) {
      return toast.error("Wgraj plik produktu — to pole jest wymagane.");
    }
    if (!categoryId) {
      return toast.error("Wybierz kategorię produktu — to pole jest wymagane.");
    }
    if (isOtherCategory && customCategory.trim().length < 3) {
      return toast.error(
        'Wybrałeś kategorię „Inne" — wpisz własną nazwę kategorii (min. 3 znaki).',
      );
    }

    if (Number(String(price).replace(",", ".")) > 0 && !connectStatus?.transfersEnabled) {
      return toast.error(
        "Aby wystawić płatny produkt, połącz najpierw konto Stripe (sekcja „Wypłaty” poniżej).",
      );
    }

    // Client-side guard (defense-in-depth; server re-validates)
    const effectivePreview =
      previewFile ?? (sampleFile && checkImageFile(sampleFile) === null ? sampleFile : null);
    if (effectivePreview) {
      const err = checkImageFile(effectivePreview);
      if (err) return toast.error(`Preview: ${err}`);
    }
    if (sampleFile) {
      const err = checkProductFile(sampleFile);
      if (err) return toast.error(`Sample: ${err}`);
    }
    for (const productFile of productFiles) {
      const err = checkProductFile(productFile);
      if (err) return toast.error(`File: ${err}`);
    }

    const dm = (licTerms.delivery_mode ?? "download") as DeliveryMode;
    if ((dm === "stream" || dm === "both") && !(keptFiles[0] ? STREAMABLE_EXT.some((ext) => (keptFiles[0] ?? "").toLowerCase().endsWith(ext)) : productFiles[0] ? isStreamableFile(productFiles[0]) : false)) {
      return toast.error(
        `Wybrałeś sposób dostarczenia „${DELIVERY_MODE_LABELS[dm]}", ale główny plik „${productFiles[0]?.name ?? ""}" nie jest obsługiwany przez przeglądarkowy odtwarzacz. ` +
          `Streaming działa tylko dla audio/wideo (${STREAMABLE_EXT.join(", ")}). Zmień plik lub wybierz „Tylko pobieranie".`,
        { duration: 8000 },
      );
    }

    setSubmitting(true);
    try {

      let preview_url: string | null = existing?.preview_url ?? null;
      let file_path: string | null = null;
      const file_paths: string[] = [...keptFiles];
      let sample_url: string | null = removeSample ? null : existing?.sample_url ?? null;

      const effectivePreview =
        coverFile ?? (sampleFile && checkImageFile(sampleFile) === null ? sampleFile : null);
      const totalBytes = [effectivePreview, sampleFile, ...productFiles].reduce(
        (sum, file) => sum + (file?.size ?? 0),
        0,
      );
      let finishedBytes = 0;
      const sendFile = async (
        bucket: "product-previews" | "product-files",
        path: string,
        file: File,
        kind: "image" | "any",
      ) => {
        const show = (phase: UploadState["phase"], sent: number) => {
          const next = { phase, fileName: file.name, sentBytes: finishedBytes + sent, totalBytes };
          // Redraw the form only when the visible percentage changes.
          setUpload((prev) =>
            prev?.phase === phase && prev.fileName === file.name && uploadPercent(prev) === uploadPercent(next)
              ? prev
              : next,
          );
        };
        show("uploading", 0);
        await uploadWithProgress(bucket, path, file, (sent) => show("uploading", sent));
        show("checking", file.size);
        // Server-side magic-byte validation; deletes the file if its content is not allowed.
        // A sign-in failure comes back as a non-ok response instead of an error, so check the result too.
        const checked = await validateFile({ data: { bucket, path, kind } });
        if (!checked.ok) throw new Error("Nie udało się sprawdzić pliku. Zaloguj się ponownie i spróbuj jeszcze raz.");
        finishedBytes += file.size;
      };
      if (effectivePreview) {
        const path = `${user.id}/${Date.now()}-${safeFileName(effectivePreview.name)}`;
        await sendFile("product-previews", path, effectivePreview, "image");
        preview_url = supabase.storage.from("product-previews").getPublicUrl(path).data.publicUrl;
      }
      if (sampleFile) {
        const path = `${user.id}/sample-${Date.now()}-${safeFileName(sampleFile.name)}`;
        await sendFile("product-previews", path, sampleFile, "any");
        sample_url = supabase.storage.from("product-previews").getPublicUrl(path).data.publicUrl;
      }
      for (const productFile of productFiles) {
        const path = `${user.id}/${Date.now()}-${safeFileName(productFile.name)}`;
        await sendFile("product-files", path, productFile, "any");
        file_paths.push(path);
      }
      file_path = file_paths[0] ?? null;
      setUpload((prev) => prev && { ...prev, phase: "saving", sentBytes: totalBytes });

      const listing = {
        seller_id: user.id,
        title,
        description,
        price: Number(price.replace(",", ".")),
        category_id: categoryId || null,
        custom_category: isOtherCategory ? customCategory.trim() : null,
        tags: tags
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        is_tradable: tradable,
        affiliate_commission_pct: Math.max(0, Math.min(50, parseInt(affiliatePct || "0", 10) || 0)),
        preview_url,
        sample_url,
        file_path,
        file_paths,
        status: "pending_review",
        license_terms: {
          ...licTerms,
          license_type: licType,
          exclusive: licType === "exclusive" || !!licTerms.exclusive,
          max_streams: licMaxStreams ? parseInt(licMaxStreams, 10) : null,
          max_end_products: licTerms.max_end_products,
          custom_terms: licCustom,
        },
      } as any;
      if (edit) {
        const { seller_id, status, file_path: ignoredPath, ...fields } = listing;
        const result = await saveEdited({ data: { productId: edit, ...fields } });
        if (result.reviewRequired) {
          try { await reviewListingFn({ data: { productId: edit } }); } catch { /* Remains pending for moderator. */ }
        }
        await queryClient.invalidateQueries();
        toast.success(result.reviewRequired ? "Zmiany zapisane. Ogłoszenie oczekuje na ponowną weryfikację." : "Zmiany ogłoszenia zapisane.");
        navigate({ to: "/dashboard" });
        return;
      }
      const { data, error } = await supabase.from("products").insert(listing).select("id").single();

      if (error) throw error;
      if (!data) throw new Error("Nie udało się zapisać produktu. Spróbuj ponownie.");
      let review = { autoApproved: false };
      try {
        review = await reviewListingFn({ data: { productId: (data as any).id } });
      } catch {
        // Older Lovable databases do not have the AI review fields yet.
      }
      toast.success(
        review.autoApproved
          ? "Produkt został automatycznie zweryfikowany i opublikowany."
          : "Produkt wysłany do weryfikacji przez administratora.",
      );
      void clearSellDraft();
      navigate({ to: "/dashboard" });
    } catch (err: any) {
      toast.error(err.message ?? "Błąd publikacji");
    } finally {
      setSubmitting(false);
      setUpload(null);
    }
  };

  if (loading || !user) return null;
  if (edit && (editLoading || editError || !cats?.length)) return <PageShell><p>{editError ? editError.message : "Ładowanie ogłoszenia…"}</p><Button variant="outline" className="mt-5 rounded-full" onClick={() => navigate({ to: "/dashboard" })}>Wróć do panelu</Button></PageShell>;

  return (
    <TooltipProvider delayDuration={150}>
      <PageShell>
          <PageHeading title={edit ? "Edytuj ogłoszenie" : "Wystaw produkt"} description="Podziel się swoją pracą ze społecznością." />

          <form key={edit ?? "new"} onSubmit={submit} className="page-form mt-10 lg:mt-14">
            <FormSection title="O produkcie">
            <div className="space-y-2">
              <Label>Tytuł *</Label>
              <Input required value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Opis</Label>
              <Textarea
                rows={5}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Cena (PLN)</Label>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  value={price}
                  onChange={(e) => setPrice(e.target.value.replace("-", ""))}
                  aria-invalid={!!validatePrice(price)}
                />
                {validatePrice(price) && (
                  <p className="text-xs text-destructive">{validatePrice(price)}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label>
                  Kategoria <span className="text-destructive">*</span>
                </Label>
                <Select value={categoryId} onValueChange={(value) => { if (value || !edit) setCategoryId(value); }} required>
                  <SelectTrigger>
                    <SelectValue placeholder="Wybierz kategorię" />
                  </SelectTrigger>
                  <SelectContent>
                    {cats?.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {isOtherCategory && (
                  <div className="space-y-1 pt-1">
                    <Label>
                      Własna kategoria <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      value={customCategory}
                      onChange={(e) => setCustomCategory(e.target.value)}
                      placeholder="np. presety Lightroom, sample pack, plansze do druku"
                      maxLength={60}
                    />
                    <p className="text-xs text-muted-foreground">
                      Wybrałeś „Inne" — wpisz własną nazwę kategorii. Pomaga to kupującym znaleźć
                      Twój produkt w wyszukiwarce.
                    </p>
                  </div>
                )}
              </div>
            </div>
            <div className="space-y-2">
              <Label>Tagi (oddzielone przecinkami)</Label>
              <Input
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                placeholder="design, ui, dark"
              />
            </div>
            </FormSection>

            <FormSection
              title="Prowizja partnerska"
              description="0% oznacza brak zachęty dla partnerów — taki produkt jest dużo trudniej wypromować. Polecamy 10–20%."
            >
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                Prowizja partnerska (%)
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Info className="h-3.5 w-3.5 text-muted-foreground hover:text-primary" />
                  </TooltipTrigger>
                  <TooltipContent side="top" className="max-w-xs text-xs leading-relaxed">
                    Ustaw ile procent (0–50) od ceny sprzedaży dostanie użytkownik, który poleci
                    Twój produkt swoim linkiem afiliacyjnym. 0% = brak programu partnerskiego —
                    trudniej wtedy o promocję produktu. Platforma dolicza swoją marżę 10% do ceny
                    niezależnie od prowizji partnera.
                  </TooltipContent>
                </Tooltip>
              </Label>
              <Input
                type="number"
                min="0"
                max="50"
                step="1"
                value={affiliatePct}
                onChange={(e) => setAffiliatePct(e.target.value)}
                placeholder="np. 15"
              />
              {(() => {
                const net = Number(price.replace(",", ".")) || 0;
                const pct = Math.max(0, Math.min(50, parseInt(affiliatePct || "0", 10) || 0));
                const buyerPrice = buyerPriceOf(net);
                const commission = referralEarning(net, pct);
                const sellerGets = +(net - commission).toFixed(2);
                return (
                  <div className="rounded-xl bg-tint p-4 text-sm leading-relaxed">
                    <p className="text-foreground">
                      Cena dla kupującego:{" "}
                      <span className="font-medium">{buyerPrice.toFixed(2)} PLN</span> · Prowizja
                      partnera: <span className="font-medium">{commission.toFixed(2)} PLN</span> ·
                      Otrzymasz: <span className="font-medium">{net.toFixed(2)} PLN</span>
                      {pct > 0 && (
                        <> (przy sprzedaży z polecenia: <span className="font-medium">{sellerGets.toFixed(2)} PLN</span>)</>
                      )}
                    </p>
                    <p className="text-muted-foreground mt-1">
                      Otrzymujesz 100% swojej ceny. Kupujący dopłaca opłatę serwisową (10% marży
                      platformy) i koszt realizacji płatności. Prowizja partnera jest potrącana z
                      Twojej kwoty tylko wtedy, gdy zakup nastąpi z linku partnera.
                    </p>
                  </div>
                );
              })()}
            </div>
            </FormSection>

            <FormSection title="Okładka i pliki">
            <div className="grid gap-8 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="product-cover" className="flex items-center gap-2">
                  Okładka (obraz){" "}
                  <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="product-cover"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => {
                    const f = e.target.files?.[0] ?? null;
                    if (f && !["image/jpeg", "image/png", "image/webp"].includes(f.type)) {
                      toast.error(
                        "Okładka produktu musi być plikiem graficznym (JPG, PNG, WEBP). Wideo możesz dodać w sekcji próbki.",
                      );
                      e.target.value = "";
                      setPreviewFile(null);
                      return;
                    }
                    setPreviewFile(f);
                  }}
                />
                <CoverEditor file={previewFile} existingUrl={existing?.preview_url} onChange={setPreviewFile} />
                {previewFile && (
                  <p className="text-xs text-muted-foreground truncate">{previewFile.name}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  Plik produktu{" "}
                  <span className="text-destructive">*</span>
                </Label>
                <p className="text-xs text-muted-foreground">
                  Dodawaj pliki po jednym albo kilka naraz — każdy kolejny dopisuje się do listy. Pierwszy będzie plikiem głównym.
                </p>
                <input
                  ref={productFileInput}
                  type="file"
                  multiple
                  className="sr-only"
                  aria-label="Dodaj pliki produktu"
                  onChange={(e) => {
                    const picked = Array.from(e.target.files ?? []);
                    setProductFiles((prev) => [
                      ...prev,
                      ...picked.filter((f) => !prev.some((p) => p.name === f.name && p.size === f.size)),
                    ]);
                    e.target.value = "";
                  }}
                />
                {(keptFiles.length > 0 || productFiles.length > 0) && (
                  <ul className="space-y-1.5">
                    {keptFiles.map((path) => (
                      <li key={path} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-md border border-border bg-muted/40 px-3 py-2 text-sm">
                        <span className="min-w-0 truncate">{path.split("/").pop()}</span>
                        <button type="button" aria-label="Usuń plik" className="shrink-0 rounded p-1 text-muted-foreground hover:text-destructive" onClick={() => setKeptFiles((prev) => prev.filter((p) => p !== path))}>
                          <X className="h-4 w-4" />
                        </button>
                      </li>
                    ))}
                    {productFiles.map((file, idx) => (
                      <li key={`${file.name}-${file.size}-${idx}`} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-md border border-border bg-muted/40 px-3 py-2 text-sm">
                        <span className="min-w-0 truncate">{file.name}</span>
                        <button type="button" aria-label="Usuń plik" className="shrink-0 rounded p-1 text-muted-foreground hover:text-destructive" onClick={() => setProductFiles((prev) => prev.filter((_, i) => i !== idx))}>
                          <X className="h-4 w-4" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                <Button type="button" variant="outline" className="w-full" onClick={() => productFileInput.current?.click()}>
                  <Plus className="h-4 w-4" />
                  {keptFiles.length + productFiles.length > 0 ? "Dodaj kolejny plik" : "Wybierz pliki"}
                </Button>
              </div>
            </div>
            </FormSection>

            <FormSection
              title="Próbka z zabezpieczeniem (opcjonalnie)"
              description="Wgraj wersję demo ze znakiem wodnym lub krótki fragment (np. beat z voice tagiem, PDF z watermarkiem, niska jakość). Kupujący zobaczy/odsłucha tę próbkę przed zakupem — pełny plik dostanie dopiero po opłaceniu."
            >
              <Input
                aria-label="Plik próbki"
                type="file"
                accept="audio/*,video/*,image/*,application/pdf"
                onChange={(e) => { setSampleFile(e.target.files?.[0] ?? null); setRemoveSample(false); }}
              />
              {existing?.sample_url && !sampleFile && <div className="flex items-center gap-3"><span className="text-xs text-muted-foreground">{removeSample ? "Próbka zostanie usunięta" : "Obecna próbka"}</span><Button type="button" variant="outline" size="sm" onClick={() => setRemoveSample((value) => !value)}>{removeSample ? "Zachowaj próbkę" : "Usuń próbkę"}</Button></div>}
              <div className="space-y-4 rounded-xl bg-tint p-5">
                <div>
                  <div className="text-sm leading-relaxed text-muted-foreground">
                    <p className="font-semibold text-foreground">Automatyczny znak wodny</p>
                    <p className="mt-0.5">
                      Nałóż na wgraną próbkę (obraz) Twoją nazwę (
                      <span className="font-medium text-foreground">{sellerName}</span>) po skosie,
                      w dużym rozmiarze.
                    </p>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={generatingWatermark || !sampleFile}
                  onClick={handleGenerateWatermark}
                  className="w-full"
                >
                  {generatingWatermark ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" /> Generuję...
                    </>
                  ) : (
                    <>
                      <Droplets className="h-4 w-4 mr-2" /> Nałóż znak wodny na próbkę
                    </>
                  )}
                </Button>
                {sampleFile && (
                  <div className="space-y-2">
                    <p className="text-xs text-muted-foreground truncate">
                      Aktualna próbka: <span className="text-foreground">{sampleFile.name}</span>
                    </p>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setPreviewFile(sampleFile)}
                      className="w-full"
                    >
                      Użyj próbki jako okładkę
                    </Button>
                  </div>
                )}
                {!sampleFile && (
                  <p className="text-[11px] text-muted-foreground">
                    Najpierw wgraj plik próbki (obraz) powyżej.
                  </p>
                )}
              </div>
            </FormSection>

            <FormSection
              title="Licencja"
              description="Wybierz typ licencji i dopasuj opcje. Aplikacja automatycznie wygeneruje profesjonalny tekst umowy, który pojawi się na stronie produktu i w PDF dołączanym do każdego zamówienia."
            >

              <div className="space-y-2">
                <Label >Typ licencji</Label>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                  {(Object.keys(LICENSE_TYPE_LABELS) as LicenseType[]).map((k) => (
                    <Tooltip key={k}>
                      <TooltipTrigger asChild>
                        <button
                          type="button"
                          onClick={() => applyPreset(k)}
                          className={`rounded-lg border px-3 py-2 text-sm font-medium transition-all ${
                            licType === k
                              ? "border-primary bg-secondary text-foreground"
                              : "border-border bg-card text-muted-foreground hover:border-primary"
                          }`}
                        >
                          {LICENSE_TYPE_LABELS[k]}
                        </button>
                      </TooltipTrigger>
                      <TooltipContent side="top" className="max-w-xs text-xs leading-relaxed">
                        {LICENSE_TYPE_HELP[k]}
                      </TooltipContent>
                    </Tooltip>
                  ))}
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Wybór typu ustawi sensowne domyślne opcje — możesz je dowolnie zmienić poniżej.
                </p>
              </div>

              <div className="space-y-1 pt-1">
                <div className="flex items-center gap-1.5">
                  <Label className="text-xs">Sposób dostarczenia pliku</Label>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Info className="h-3.5 w-3.5 text-muted-foreground hover:text-primary" />
                    </TooltipTrigger>
                    <TooltipContent side="top" className="max-w-xs text-xs leading-relaxed">
                      {LICENSE_OPTION_HELP.delivery_mode}
                    </TooltipContent>
                  </Tooltip>
                </div>
                <Select
                  value={(licTerms.delivery_mode ?? "download") as DeliveryMode}
                  onValueChange={(v) => {
                    const next = v as DeliveryMode;
                    if (
                      (next === "stream" || next === "both") &&
                      productFiles[0] &&
                      !isStreamableFile(productFiles[0])
                    ) {
                      toast.error(
                        `Nie możesz wybrać „${DELIVERY_MODE_LABELS[next]}" dla pliku „${productFiles[0].name}". ` +
                          `Streaming w przeglądarce działa tylko dla audio i wideo (${STREAMABLE_EXT.join(", ")}). ` +
                          `Wgraj inny plik albo zostaw „Tylko pobieranie".`,
                        { duration: 8000 },
                      );
                      return;
                    }
                    setLic({ delivery_mode: next });
                  }}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(Object.keys(DELIVERY_MODE_LABELS) as DeliveryMode[]).map((k) => (
                      <SelectItem key={k} value={k}>
                        {DELIVERY_MODE_LABELS[k]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <div className="space-y-1.5 pt-1 text-xs leading-relaxed text-muted-foreground">
                  <div>
                    <span className="text-foreground font-medium">Streaming na stronie</span> —
                    obsługiwane formaty:{" "}
                    <span className="text-foreground">{STREAMABLE_EXT.join(", ")}</span> (audio /
                    wideo).
                  </div>
                  <div>
                    <span className="text-foreground font-medium">Tylko pobieranie</span> — dowolny
                    plik, m.in. {DOWNLOAD_ONLY_HINT}
                  </div>
                  <div>
                    Jeśli Twój plik nie jest audio ani wideo, wybierz „Tylko pobieranie" — inaczej
                    kupujący nie odtworzy go w przeglądarce.
                  </div>
                  {productFiles[0] && !isStreamableFile(productFiles[0]) && (
                    <div className="text-destructive">
                      Główny plik „{productFiles[0].name}" nie jest obsługiwany przez streaming —
                      dostępna tylko opcja „Tylko pobieranie".
                    </div>
                  )}
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-2 pt-1">
                {(
                  [
                    ["commercial_use", "Dozwolony użytek komercyjny"],
                    ["private_use", "Dozwolony użytek prywatny"],
                    ["can_modify", "Można modyfikować plik"],
                    ["use_in_client_projects", "Można używać w projektach klientów"],
                    ["use_for_ai", "Można używać do AI"],
                    ["train_ai", "Można trenować AI"],
                    ["create_nft", "Można tworzyć NFT"],
                    ["attribution_required", "Wymagane podanie autora"],
                    ["redistribution", "Dozwolona redystrybucja"],
                    ["resale", "Dozwolona odsprzedaż"],
                  ] as [keyof LicenseTerms, string][]
                ).map(([key, label]) => {
                  const warning = contradictionWarning(key as string, licTerms, licType);
                  const deviates = deviatesFromPreset(key, licTerms, presetSnapshot);
                  return (
                    <div key={key as string} className="space-y-0.5">
                      <label className="flex items-center gap-2 cursor-pointer rounded-md px-2 py-1.5 hover:bg-background/40">
                        <Checkbox
                          checked={!!licTerms[key]}
                          onCheckedChange={(v) => {
                            const enabled = !!v;
                            setLic({ [key]: enabled } as any);
                            if (key === "create_nft" && enabled) setLic({ redistribution: true });
                          }}
                        />
                        <span className="text-sm flex-1">{label}</span>
                        <HelpIcon help={LICENSE_OPTION_HELP[key as string]} />
                      </label>
                      {key === "attribution_required" && licTerms.attribution_required && (
                        <div className="pl-8 pr-2 space-y-1">
                          <div className="flex items-center gap-1.5">
                            <Label className="text-[11px] text-muted-foreground">
                              Oczekiwana forma podpisu
                            </Label>
                            <HelpIcon help={LICENSE_OPTION_HELP.attribution_format} />
                          </div>
                          <Input
                            value={licTerms.attribution_format ?? ""}
                            onChange={(e) => setLic({ attribution_format: e.target.value })}
                            placeholder="np. „Zdjęcie: nazwa/link”"
                            className="h-8 text-xs"
                          />
                        </div>
                      )}
                      {warning && <p className="pl-8 pr-2 text-[11px] text-amber-700">{warning}</p>}
                      {!warning && (
                        <div className="pl-8 pr-2">
                          <DeviationNote show={deviates} licType={licType} />
                        </div>
                      )}
                    </div>
                  );
                })}
                <label className="flex items-center gap-2 cursor-pointer rounded-md px-2 py-1.5 hover:bg-background/40">
                  <Checkbox
                    checked={(licTerms.territory_preset ?? "worldwide") === "worldwide"}
                    onCheckedChange={(v) =>
                      setLic(
                        v
                          ? { territory_preset: "worldwide", territory: undefined }
                          : { territory_preset: "other" },
                      )
                    }
                  />
                  <span className="text-sm flex-1">Licencja na cały świat</span>
                  <HelpIcon help={LICENSE_OPTION_HELP.worldwide} />
                </label>
              </div>

              <div className="grid sm:grid-cols-2 gap-3 pt-2">
                <div className="space-y-1">
                  <HelpLabel
                    text="Maksymalna liczba użytkowników"
                    help={LICENSE_OPTION_HELP.max_users}
                  />
                  <Select
                    value={licTerms.max_users ?? "unlimited"}
                    onValueChange={(v) => setLic({ max_users: v as LicenseLimit })}
                  >
                    <SelectTrigger className="bg-input border-input text-foreground">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">1</SelectItem>
                      <SelectItem value="5">5</SelectItem>
                      <SelectItem value="50">50</SelectItem>
                      <SelectItem value="unlimited">Bez limitu</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <HelpLabel
                    text="Maksymalna liczba projektów"
                    help={LICENSE_OPTION_HELP.max_projects}
                  />
                  <Select
                    value={licTerms.max_projects ?? "unlimited"}
                    onValueChange={(v) => setLic({ max_projects: v as LicenseLimit })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">1</SelectItem>
                      <SelectItem value="10">10</SelectItem>
                      <SelectItem value="100">100</SelectItem>
                      <SelectItem value="unlimited">Bez limitu</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {licTerms.commercial_use !== false && (
                  <div className="space-y-1">
                    <HelpLabel
                      text="Maks. liczba sprzedanych produktów końcowych"
                      help={LICENSE_OPTION_HELP.max_end_products}
                    />
                    <Select
                      value={licTerms.max_end_products ?? "unlimited"}
                      onValueChange={(v) => setLic({ max_end_products: v as LicenseLimit })}
                    >
                      <SelectTrigger className="bg-input border-input text-foreground">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="500">500</SelectItem>
                        <SelectItem value="5000">5 000</SelectItem>
                        <SelectItem value="50000">50 000</SelectItem>
                        <SelectItem value="unlimited">Bez limitu</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}
                <div className="space-y-1">
                  <HelpLabel
                    text="Czas obowiązywania licencji"
                    help={LICENSE_OPTION_HELP.duration}
                  />
                  <Select
                    value={licTerms.duration ?? "perpetual"}
                    onValueChange={(v) => setLic({ duration: v as LicenseDuration })}
                  >
                    <SelectTrigger className="bg-input border-input text-foreground">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(Object.keys(LICENSE_DURATION_LABELS) as LicenseDuration[]).map((k) => (
                        <SelectItem key={k} value={k}>
                          {LICENSE_DURATION_LABELS[k]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <HelpLabel
                    text="Limit odtworzeń (puste = bez limitu)"
                    help={LICENSE_OPTION_HELP.max_streams}
                  />
                  <Input
                    type="number"
                    min="0"
                    placeholder="np. 100000"
                    value={licMaxStreams}
                    onChange={(e) => setLicMaxStreams(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <HelpLabel text="Terytorium" help={LICENSE_OPTION_HELP.territory} />
                  <Select
                    value={licTerms.territory_preset ?? "worldwide"}
                    onValueChange={(v) =>
                      setLic({
                        territory_preset: v as TerritoryPreset,
                        territory: v === "other" ? licTerms.territory : undefined,
                      })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(Object.keys(TERRITORY_PRESET_LABELS) as TerritoryPreset[]).map((k) => (
                        <SelectItem key={k} value={k}>
                          {TERRITORY_PRESET_LABELS[k]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {licTerms.territory_preset === "other" && (
                    <Input
                      value={licTerms.territory ?? ""}
                      onChange={(e) => setLic({ territory: e.target.value })}
                      placeholder="np. Polska, Niemcy, Czechy"
                    />
                  )}
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <Label className="text-xs">Postanowienia dodatkowe (opcjonalne)</Label>
                  <Textarea
                    rows={3}
                    value={licCustom}
                    onChange={(e) => setLicCustom(e.target.value)}
                  />
                </div>
              </div>

              <div className="rounded-xl bg-tint p-5">
                <div className="mb-3 text-sm font-medium">
                  Podgląd wygenerowanej licencji
                </div>
                <pre className="text-xs leading-relaxed whitespace-pre-wrap font-mono max-h-56 overflow-auto text-foreground/80">
                  {generateLicenseText({
                    terms: {
                      ...licTerms,
                      license_type: licType,
                      custom_terms: licCustom,
                      max_streams: licMaxStreams ? parseInt(licMaxStreams, 10) : null,
                    },
                    productTitle: title || "[tytuł produktu]",
                    sellerName,
                  })}
                </pre>
              </div>
            </FormSection>

            {Number(String(price).replace(",", ".")) > 0 && (
              <FormSection title="Wypłaty *">
                <ConnectPayoutsCard compact returnTo={edit ? "dashboard" : "sell"} onBeforeRedirect={edit ? undefined : saveDraft} />
                {!connectStatus?.transfersEnabled && (
                  <p className="text-xs text-muted-foreground">
                    Płatne produkty możesz wystawić po połączeniu konta Stripe. Produkty darmowe
                    nie wymagają konta.
                  </p>
                )}
              </FormSection>
            )}

            <FormSection title="Wymiany">
            <div className="flex items-center gap-3">
              <Switch checked={tradable} onCheckedChange={setTradable} id="tradable" />
              <Label htmlFor="tradable" className="cursor-pointer">
                Pozwól na wymianę
              </Label>
            </div>
            </FormSection>

            {upload && <div className="pb-9"><UploadStatus state={upload} /></div>}

            <div className="flex flex-col gap-3 border-t border-border pt-9 sm:flex-row sm:justify-end">
            <Button
              type="submit"
              size="lg"
              disabled={submitting || (!!edit && !existing)}
              className="h-12 px-10 text-base sm:order-2"
            >
              {upload?.phase === "uploading" ? `Przesyłam… ${uploadPercent(upload)}%` : submitting ? (edit ? "Zapisuję…" : "Publikuję...") : edit ? "Zapisz zmiany" : "Opublikuj produkt"}
            </Button>
            {edit && <Button type="button" size="lg" variant="outline" className="h-12 rounded-full" disabled={submitting} onClick={() => navigate({ to: "/dashboard" })}>Anuluj</Button>}
            </div>
          </form>
      </PageShell>
    </TooltipProvider>
  );
}
