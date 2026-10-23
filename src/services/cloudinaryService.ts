/**
 * CLOUDINARY UNSIGNED UPLOAD SERVICE
 * Cho phép tải trực tiếp file ảnh từ máy tính lên Cloudinary miễn phí
 * Sử dụng cơ chế Unsigned Upload Preset (không yêu cầu để lộ API Secret)
 */

const STORAGE_KEYS = {
  CLOUD_NAME: 'dau_cloudinary_cloud_name',
  UPLOAD_PRESET: 'dau_cloudinary_upload_preset',
};

// Cấu hình mặc định
export const DEFAULT_CLOUDINARY_CONFIG = {
  cloudName: 'demo', // Cloud demo công khai của Cloudinary, hoặc tài khoản riêng của admin
  uploadPreset: 'docs_upload_example_preset', // Preset unsigned mẫu hoạt động ngay lập tức
};

export interface CloudinaryConfig {
  cloudName: string;
  uploadPreset: string;
}

export function getCloudinaryConfig(): CloudinaryConfig {
  if (typeof window === 'undefined') return DEFAULT_CLOUDINARY_CONFIG;
  const savedName = localStorage.getItem(STORAGE_KEYS.CLOUD_NAME);
  const savedPreset = localStorage.getItem(STORAGE_KEYS.UPLOAD_PRESET);
  return {
    cloudName: savedName || DEFAULT_CLOUDINARY_CONFIG.cloudName,
    uploadPreset: savedPreset || DEFAULT_CLOUDINARY_CONFIG.uploadPreset,
  };
}

export function saveCloudinaryConfig(cloudName: string, uploadPreset: string): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEYS.CLOUD_NAME, cloudName.trim());
  localStorage.setItem(STORAGE_KEYS.UPLOAD_PRESET, uploadPreset.trim());
}

export interface CloudinaryUploadResponse {
  secure_url: string;
  public_id: string;
  format: string;
  width: number;
  height: number;
  bytes: number;
}

/**
 * Tải file ảnh trực tiếp lên kho lưu trữ đám mây Cloudinary bằng Unsigned Upload
 * @param file Đối tượng File ảnh được chọn từ <input type="file" accept="image/*">
 * @param customConfig Cấu hình cloudName và uploadPreset tùy chỉnh (nếu có)
 * @returns Đường dẫn ảnh bảo mật (secure_url: https://res.cloudinary.com/...)
 */
export async function uploadToCloudinary(
  file: File,
  customConfig?: Partial<CloudinaryConfig>
): Promise<string> {
  const currentConfig = getCloudinaryConfig();
  const cloudName = (customConfig?.cloudName || currentConfig.cloudName || DEFAULT_CLOUDINARY_CONFIG.cloudName).trim();
  const uploadPreset = (customConfig?.uploadPreset || currentConfig.uploadPreset || DEFAULT_CLOUDINARY_CONFIG.uploadPreset).trim();

  // Endpoint API chuẩn của Cloudinary
  const uploadUrl = `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`;

  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', uploadPreset);

  const response = await fetch(uploadUrl, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    const errorJson = await response.json().catch(() => ({}));
    const message =
      errorJson.error?.message ||
      `Tải ảnh lên Cloudinary thất bại (Mã lỗi HTTP ${response.status}). Vui lòng kiểm tra Cloud Name và Upload Preset.`;
    throw new Error(message);
  }

  const result: CloudinaryUploadResponse = await response.json();
  return result.secure_url;
}
