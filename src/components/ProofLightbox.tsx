import { X } from 'lucide-react';

interface ProofLightboxProps {
  imageData: string;
  fileName: string;
  title: string;
  onClose: () => void;
}

export function ProofLightbox({
  imageData,
  fileName,
  title,
  onClose,
}: ProofLightboxProps) {
  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-6"
      role="dialog"
      aria-modal="true"
      aria-label="凭证预览"
      onClick={onClose}
    >
      <div
        className="relative max-w-4xl w-full bg-white rounded-3xl overflow-hidden shadow-2xl border border-black/[0.08]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-black/[0.06] flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="text-sm font-semibold text-[#1D1D1F] truncate">{title}</div>
            <div className="text-xs text-[#6E6E73] truncate">{fileName || '证明凭证附件'}</div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full text-[#6E6E73] hover:text-[#1D1D1F] hover:bg-black/[0.05] transition-colors cursor-pointer"
            aria-label="关闭预览"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="bg-[#F5F5F7] p-6 flex items-center justify-center max-h-[75vh] overflow-auto">
          <img
            src={imageData}
            alt={title}
            referrerPolicy="no-referrer"
            className="max-h-[68vh] w-auto object-contain rounded-xl shadow-sm"
          />
        </div>
      </div>
    </div>
  );
}
