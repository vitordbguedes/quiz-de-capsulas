/**
 * Entrega um arquivo à pessoa. No celular abre o menu do sistema, que salva na galeria ou manda numa
 * conversa. Onde não há esse menu, baixa.
 */
export async function deliver(file: File): Promise<void> {
  if (window.matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return;
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
    }
  }
  const address = URL.createObjectURL(file);
  const anchor = document.createElement("a");
  anchor.href = address;
  anchor.download = file.name;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  // O Safari ainda lê o endereço depois do clique.
  window.setTimeout(() => URL.revokeObjectURL(address), 60_000);
}

export async function deliverCanvas(canvas: HTMLCanvasElement, name: string): Promise<void> {
  const image = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!image) throw new Error("A imagem não foi gerada");
  await deliver(new File([image], `${name}.png`, { type: "image/png" }));
}
