import { createClient, SupabaseClient } from '@supabase/supabase-js';

// Local storage keys for Admin to configure credentials dynamically without restarting server
const STORAGE_SUPABASE_URL_KEY = 'dau_supabase_url';
const STORAGE_SUPABASE_ANON_KEY = 'dau_supabase_anon_key';

export interface SupabaseConfig {
  url: string;
  anonKey: string;
  isConfigured: boolean;
}

export const getSupabaseConfig = (): SupabaseConfig => {
  const envUrl = (import.meta as any).env?.VITE_SUPABASE_URL || '';
  const envKey = (import.meta as any).env?.VITE_SUPABASE_ANON_KEY || '';

  const storedUrl = typeof window !== 'undefined' ? localStorage.getItem(STORAGE_SUPABASE_URL_KEY) || '' : '';
  const storedKey = typeof window !== 'undefined' ? localStorage.getItem(STORAGE_SUPABASE_ANON_KEY) || '' : '';

  const finalUrl = storedUrl.trim() || envUrl.trim();
  const finalKey = storedKey.trim() || envKey.trim();

  return {
    url: finalUrl,
    anonKey: finalKey,
    isConfigured: Boolean(finalUrl && finalKey && finalUrl.startsWith('http')),
  };
};

export const saveSupabaseConfig = (url: string, anonKey: string): void => {
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_SUPABASE_URL_KEY, url.trim());
    localStorage.setItem(STORAGE_SUPABASE_ANON_KEY, anonKey.trim());
  }
};

export const clearSupabaseConfig = (): void => {
  if (typeof window !== 'undefined') {
    localStorage.removeItem(STORAGE_SUPABASE_URL_KEY);
    localStorage.removeItem(STORAGE_SUPABASE_ANON_KEY);
  }
};

/**
 * Creates or retrieves the Supabase client instance
 */
let cachedClient: SupabaseClient | null = null;
let cachedConfigKey = '';

export const getSupabaseClient = (): SupabaseClient | null => {
  const config = getSupabaseConfig();
  if (!config.isConfigured) {
    return null;
  }

  const currentKey = `${config.url}_${config.anonKey}`;
  if (cachedClient && cachedConfigKey === currentKey) {
    return cachedClient;
  }

  try {
    cachedClient = createClient(config.url, config.anonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
    cachedConfigKey = currentKey;
    return cachedClient;
  } catch (error) {
    console.error('Failed to initialize Supabase client:', error);
    return null;
  }
};

/**
 * Test connectivity with Supabase
 */
export const testSupabaseConnection = async (
  url?: string,
  anonKey?: string
): Promise<{ success: boolean; message: string }> => {
  try {
    const targetUrl = url || getSupabaseConfig().url;
    const targetKey = anonKey || getSupabaseConfig().anonKey;

    if (!targetUrl || !targetKey) {
      return {
        success: false,
        message: 'Chưa cấu hình Supabase URL hoặc Anon Key.',
      };
    }

    const client = createClient(targetUrl, targetKey);
    // Ping by querying table or checking health
    const { error } = await client.from('knowledge_encyclopedia').select('id').limit(1);

    if (error) {
      // If table doesn't exist yet, it's still reachable
      if (error.code === '42P01') {
        return {
          success: true,
          message:
            'Kết nối Supabase thành công! (Bảng knowledge_encyclopedia chưa được tạo, vui lòng chạy lệnh SQL khởi tạo bảng).',
        };
      }
      return {
        success: false,
        message: `Lỗi kết nối Supabase: ${error.message} (${error.code || 'UNKNOWN'})`,
      };
    }

    return {
      success: true,
      message: 'Kết nối Supabase & bảng knowledge_encyclopedia thành công!',
    };
  } catch (err: any) {
    return {
      success: false,
      message: `Không thể kết nối đến Supabase: ${err.message || 'Lỗi mạng'}`,
    };
  }
};
