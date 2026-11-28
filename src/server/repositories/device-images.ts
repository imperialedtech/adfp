import "server-only";
import { createAdminClient } from "./supabase-clients";

const BUCKET = "device-images";

/** Stores a photo and returns its public URL. Runs with the service role: callers must check the staff role first. */
export async function storeDeviceImage(path: string, bytes: Buffer, contentType: string): Promise<string> {
  const supabase = createAdminClient();
  const { error } = await supabase.storage.from(BUCKET).upload(path, bytes, { contentType, cacheControl: "31536000", upsert: false });
  if (error) throw new Error(`Could not store photo: ${error.message}`);
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}

/** Best effort: a leftover file is harmless, so failures are ignored. */
export async function removeDeviceImage(publicUrl: string): Promise<void> {
  const marker = `/object/public/${BUCKET}/`;
  const i = publicUrl.indexOf(marker);
  if (i < 0) return;
  await createAdminClient().storage.from(BUCKET).remove([decodeURIComponent(publicUrl.slice(i + marker.length))]).catch(() => {});
}
