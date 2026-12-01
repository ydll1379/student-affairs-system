import { BLUEPRINT_LIMITS } from '../types/evaluation';

export interface CompressedImageResult {
  dataUrl: string;
  fileName: string;
  sizeKB: number;
}

const MAX_DIMENSION = 1280;
const TARGET_MAX_BYTES = 260000;

export async function compressProofImage(file: File): Promise<CompressedImageResult> {
  if (!file.type.startsWith('image/')) {
    throw new Error('请上传 JPG、PNG 或 WebP 格式的图片凭证。');
  }

  const objectUrl = URL.createObjectURL(file);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('无法解析所选图片，请更换清晰图片后重试。'));
      image.src = objectUrl;
    });

    let width = img.naturalWidth || img.width;
    let height = img.naturalHeight || img.height;

    if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
      const scale = Math.min(MAX_DIMENSION / width, MAX_DIMENSION / height);
      width = Math.max(1, Math.round(width * scale));
      height = Math.max(1, Math.round(height * scale));
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('浏览器画布初始化失败，请重试。');
    }

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    let quality = 0.82;
    let dataUrl = canvas.toDataURL('image/webp', quality);
    if (!dataUrl.startsWith('data:image/webp')) {
      dataUrl = canvas.toDataURL('image/jpeg', quality);
    }

    while (dataUrl.length > TARGET_MAX_BYTES && quality > 0.35) {
      quality -= 0.12;
      dataUrl = canvas.toDataURL('image/jpeg', quality);
    }

    if (dataUrl.length > BLUEPRINT_LIMITS.PROOF_IMAGE_MAX) {
      const shrinkCanvas = document.createElement('canvas');
      shrinkCanvas.width = Math.max(1, Math.round(width * 0.65));
      shrinkCanvas.height = Math.max(1, Math.round(height * 0.65));
      const shrinkCtx = shrinkCanvas.getContext('2d');
      if (shrinkCtx) {
        shrinkCtx.fillStyle = '#FFFFFF';
        shrinkCtx.fillRect(0, 0, shrinkCanvas.width, shrinkCanvas.height);
        shrinkCtx.drawImage(canvas, 0, 0, shrinkCanvas.width, shrinkCanvas.height);
        dataUrl = shrinkCanvas.toDataURL('image/jpeg', 0.68);
      }
    }

    if (dataUrl.length > BLUEPRINT_LIMITS.PROOF_IMAGE_MAX) {
      throw new Error('图片压缩后仍过大，请裁剪或上传更轻量的截图凭证。');
    }

    const sanitizedName = file.name.slice(0, BLUEPRINT_LIMITS.PROOF_FILENAME_MAX);

    return {
      dataUrl,
      fileName: sanitizedName,
      sizeKB: Math.round((dataUrl.length * 0.75) / 1024),
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
