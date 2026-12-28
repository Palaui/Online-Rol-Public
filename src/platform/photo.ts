export function photoName(now: Date): string {
  const two = (value: number) => String(value).padStart(2, '0');
  return `online-rol-${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}-${two(now.getHours())}${two(now.getMinutes())}${two(now.getSeconds())}.png`;
}

function download(blob: Blob, name: string): void {
  const address = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = address;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(address), 1000);
}

export function savePhoto(image: HTMLImageElement): void {
  const canvas = document.createElement('canvas');
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  canvas.getContext('2d')?.drawImage(image, 0, 0);
  canvas.toBlob((blob) => {
    if (!blob) {
      return;
    }
    const name = photoName(new Date());
    const file = new File([blob], name, { type: 'image/png' });
    const touch = window.matchMedia('(pointer: coarse)').matches;
    if (touch && navigator.canShare?.({ files: [file] })) {
      void navigator.share({ files: [file] }).catch(() => download(blob, name));
      return;
    }
    download(blob, name);
  }, 'image/png');
}
