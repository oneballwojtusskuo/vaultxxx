import { useState, useEffect } from "react";
import { validateUsername, validateCleanText } from "@/lib/profanity";
import { supabase } from "@/lib/supabase-browser";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { Pencil, Upload } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { validateUploadedFile } from "@/lib/upload-validate.functions";
import { uploadAvatarFile } from "@/lib/avatar-upload";
import { useQueryClient } from "@tanstack/react-query";

export function ProfileEditor() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [profile, setProfile] = useState<any>(null);
  const [username, setUsername] = useState("");
  const [bio, setBio] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [bannerUrl, setBannerUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const validateFile = useServerFn(validateUploadedFile);
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!user) return;
    supabase
      .from("profiles")
      .select(
        "id, username, display_name, avatar_url, banner_url, bio, created_at, updated_at, is_verified_seller, is_banned, onboarding_completed",
      )
      .eq("id", user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (!data) return;
        setProfile(data);
        setUsername(data.username ?? "");
        setBio(data.bio ?? "");
        setAvatarUrl(data.avatar_url ?? null);
        setBannerUrl(data.banner_url ?? null);
      });
  }, [user, open]);

  const uploadAvatar = async (file: File, banner = false) => {
    if (!user) return;
    if (!file.type.startsWith("image/"))
      return toast.error("Wybierz plik graficzny (JPG, PNG, WEBP).");
    if (file.size > 5 * 1024 * 1024) return toast.error("Zdjęcie może mieć maksymalnie 5 MB.");
    setUploading(true);
    let path = "";
    let publicUrl = "";
    try {
      ({ path, publicUrl } = await uploadAvatarFile(file));
    } catch {
      setUploading(false);
      return toast.error("Nie udało się wgrać zdjęcia. Spróbuj ponownie za chwilę.");
    }
    try {
      await validateFile({ data: { bucket: "avatars", path, kind: "image" } });
    } catch (error: any) {
      setUploading(false);
      return toast.error(error?.message ?? "Niepoprawny plik zdjęcia.");
    }
    const data = { publicUrl };
    if (banner) setBannerUrl(data.publicUrl);
    else setAvatarUrl(data.publicUrl);
    setUploading(false);
  };

  const save = async () => {
    if (!user) return;
    setSaving(true);
    const unameError = validateUsername(username);
    if (unameError) {
      setSaving(false);
      return toast.error(unameError);
    }
    const bioError = validateCleanText(bio, "Opis profilu");
    if (bioError) {
      setSaving(false);
      return toast.error(bioError);
    }
    const { error } = await supabase
      .from("profiles")
      .update({
        username: username.trim().toLowerCase() || null,
        display_name: username.trim().toLowerCase() || null,
        bio: bio.trim() || null,
        avatar_url: avatarUrl,
        banner_url: bannerUrl,
      })
      .eq("id", user.id);
    setSaving(false);
    if (error) return toast.error(error.message);
    await queryClient.invalidateQueries({ queryKey: ["profile"] });
    toast.success("Zapisano profil");
    setOpen(false);
  };

  if (!user) return null;

  return (
    <div className="flex items-center gap-3 flex-wrap">
      {profile?.username && (
        <Link to="/u/$username" params={{ username: profile.username }}>
          <Button variant="outline" size="sm">
            Zobacz mój profil
          </Button>
        </Link>
      )}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button variant="outline" size="sm">
            <Pencil className="h-4 w-4 mr-1" /> Edytuj profil
          </Button>
        </DialogTrigger>
        <DialogContent className="max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Twój profil publiczny</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Baner profilu</Label>
              <div className="aspect-[4/1] overflow-hidden rounded-lg bg-wash-lilac">
                {bannerUrl && <img src={bannerUrl} alt="Podgląd banera profilu" width={1200} height={300} className="size-full object-cover" />}
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <Label htmlFor="banner-upload" className="cursor-pointer inline-flex items-center gap-2 text-sm border border-border rounded-md px-3 py-2 hover:bg-accent/10">
                  <Upload className="size-4" /> {uploading ? "Przesyłam..." : "Zmień baner"}
                </Label>
                <input id="banner-upload" type="file" accept="image/jpeg,image/png,image/webp" disabled={uploading} className="hidden" onChange={(e) => e.target.files?.[0] && uploadAvatar(e.target.files[0], true)} />
                {bannerUrl && <Button type="button" variant="ghost" size="sm" disabled={uploading} onClick={() => setBannerUrl(null)}>Usuń baner</Button>}
              </div>
              <p className="text-xs text-muted-foreground">Publiczne zdjęcie w tle. Najlepiej poziome, około 1600 × 400 px, do 5 MB. Bez własnego banera pokażemy okładki Twoich produktów.</p>
            </div>
            <div className="flex items-center gap-4">
              <div className="h-20 w-20 rounded-full overflow-hidden bg-gradient-primary flex items-center justify-center shrink-0">
                {avatarUrl ? (
                  <img src={avatarUrl} alt="" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-primary-foreground font-bold text-2xl">
                    {(username || "?").slice(0, 1).toUpperCase()}
                  </span>
                )}
              </div>
              <div>
                <Label
                  htmlFor="avatar-upload"
                  className="cursor-pointer inline-flex items-center gap-2 text-sm border border-border rounded-md px-3 py-2 hover:bg-accent/10"
                >
                  <Upload className="h-4 w-4" /> {uploading ? "Przesyłam..." : "Zmień zdjęcie"}
                </Label>
                <input
                  id="avatar-upload"
                  type="file"
                  accept="image/*"
                  disabled={uploading}
                  className="hidden"
                  onChange={(e) => e.target.files?.[0] && uploadAvatar(e.target.files[0])}
                />
              </div>
            </div>
            <div>
              <Label>Nazwa użytkownika (unikalna, widoczna publicznie)</Label>
              <Input
                value={username}
                onChange={(e) =>
                  setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""))
                }
                placeholder="np. john_doe"
              />
            </div>
            <div>
              <Label>Bio</Label>
              <Textarea
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Krótko o sobie..."
                rows={4}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              onClick={save}
              disabled={saving || uploading}
              className="bg-gradient-primary text-primary-foreground"
            >
              Zapisz
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
