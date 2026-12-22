/** Unggah satu berkas dari browser; mengembalikan alamatnya atau melempar pesan error. */
export async function unggahBerkas(berkas: File): Promise<string> {
    const form = new FormData();
    form.append("file", berkas);
    const res = await fetch("/api/upload", { method: "POST", body: form });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    return data.url;
}
