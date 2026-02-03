import { supabase } from "@/lib/db/supabase";

export async function uploadResume(
  userId: string,
  file: File
): Promise<{ url: string; path: string } | null> {
  const timestamp = Date.now();
  const fileName = `${userId}/${timestamp}-${file.name}`;

  const { data, error } = await supabase.storage
    .from("resumes")
    .upload(fileName, file, {
      cacheControl: "3600",
      upsert: false,
    });

  if (error) {
    console.error("Error uploading file:", error);
    return null;
  }

  const { data: urlData } = supabase.storage
    .from("resumes")
    .getPublicUrl(data.path);

  return {
    url: urlData.publicUrl,
    path: data.path,
  };
}

export async function deleteResume(path: string): Promise<boolean> {
  const { error } = await supabase.storage.from("resumes").remove([path]);

  if (error) {
    console.error("Error deleting file:", error);
    return false;
  }

  return true;
}

export async function getResumeUrl(path: string): Promise<string | null> {
  const { data } = supabase.storage.from("resumes").getPublicUrl(path);

  return data?.publicUrl || null;
}
