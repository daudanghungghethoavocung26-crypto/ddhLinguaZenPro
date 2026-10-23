import React, { useState, useRef, useEffect } from 'react';
import {
  UploadCloud,
  FileCode,
  FileSpreadsheet,
  Database,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Download,
  Code2,
  Settings,
  Layers,
  BookOpen,
  ArrowRight,
  RefreshCw,
  ExternalLink,
  Copy,
  Check,
  Eye,
  Trash2,
  Zap,
  Image as ImageIcon,
  Plus,
  Link,
} from 'lucide-react';
import {
  KnowledgeEncyclopediaItem,
  parseEncyclopediaJSON,
  parseEncyclopediaCSV,
  executeBulkInsertToSupabase,
  generateSampleEncyclopediaJSON,
  generateSampleEncyclopediaCSV,
  SUPABASE_SQL_SCHEMA,
  ImportBatchProgress,
} from '../../services/encyclopediaImporter.ts';
import {
  getSupabaseConfig,
  saveSupabaseConfig,
  testSupabaseConnection,
  getSupabaseClient,
} from '../../services/supabaseClient.ts';
import {
  uploadToCloudinary,
  getCloudinaryConfig,
  saveCloudinaryConfig,
  DEFAULT_CLOUDINARY_CONFIG,
} from '../../services/cloudinaryService.ts';
import { playChime } from '../../utils/notifications.ts';

interface FileQueueItem {
  id: string;
  name: string;
  size: number;
  type: 'json' | 'csv' | 'unknown';
  rawText: string;
  parsedArticles: KnowledgeEncyclopediaItem[];
  status: 'pending' | 'parsing' | 'ready' | 'uploading' | 'success' | 'error';
  errorMessage?: string;
}

export const BulkContentImporter: React.FC = () => {
  const [fileQueue, setFileQueue] = useState<FileQueueItem[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<ImportBatchProgress | null>(null);
  const [activeTab, setActiveTab] = useState<'importer' | 'preview' | 'schema' | 'config'>('importer');

  // Supabase Configuration State
  const [supabaseUrl, setSupabaseUrl] = useState('');
  const [supabaseAnonKey, setSupabaseAnonKey] = useState('');
  const [connectionStatus, setConnectionStatus] = useState<{
    tested: boolean;
    success: boolean;
    message: string;
    loading: boolean;
  }>({ tested: false, success: false, message: '', loading: false });

  // UI helpers
  const [copiedSQL, setCopiedSQL] = useState(false);
  const [selectedPreviewArticle, setSelectedPreviewArticle] = useState<KnowledgeEncyclopediaItem | null>(null);
  const [isSimulatedMode, setIsSimulatedMode] = useState(false);

  // Cloudinary Configuration State
  const [cloudinaryName, setCloudinaryName] = useState(DEFAULT_CLOUDINARY_CONFIG.cloudName);
  const [cloudinaryPreset, setCloudinaryPreset] = useState(DEFAULT_CLOUDINARY_CONFIG.uploadPreset);
  const [cloudinarySaveMessage, setCloudinarySaveMessage] = useState<string | null>(null);

  // Cloudinary Upload State for Selected Article
  const [isUploadingArticleImage, setIsUploadingArticleImage] = useState(false);
  const [imageUploadError, setImageUploadError] = useState<string | null>(null);
  const [imageUploadSuccess, setImageUploadSuccess] = useState<string | null>(null);
  const [copiedArticleImageUrl, setCopiedArticleImageUrl] = useState(false);
  const [showRawUrlInput, setShowRawUrlInput] = useState(false);
  const [isAddArticleModalOpen, setIsAddArticleModalOpen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const articleImageFileInputRef = useRef<HTMLInputElement>(null);

  // Load existing config on mount
  useEffect(() => {
    const config = getSupabaseConfig();
    setSupabaseUrl(config.url);
    setSupabaseAnonKey(config.anonKey);
    if (!config.isConfigured) {
      setIsSimulatedMode(true);
    }

    const cConfig = getCloudinaryConfig();
    setCloudinaryName(cConfig.cloudName);
    setCloudinaryPreset(cConfig.uploadPreset);
  }, []);

  // Save Cloudinary settings
  const handleSaveCloudinary = (e: React.FormEvent) => {
    e.preventDefault();
    saveCloudinaryConfig(cloudinaryName, cloudinaryPreset);
    setCloudinarySaveMessage('Đã lưu cấu hình Cloudinary thành công!');
    playChime('success');
    setTimeout(() => setCloudinarySaveMessage(null), 3000);
  };

  // Upload image to Cloudinary and attach to article
  const handleArticleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>, targetArticleTitle?: string) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setImageUploadError('Vui lòng chọn file định dạng ảnh (.jpg, .jpeg, .png, .webp, .gif, .svg).');
      playChime('click');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setImageUploadError('Kích thước ảnh vượt quá 10MB. Vui lòng chọn ảnh nhẹ hơn.');
      playChime('click');
      return;
    }

    setIsUploadingArticleImage(true);
    setImageUploadError(null);
    setImageUploadSuccess(null);

    try {
      const uploadedUrl = await uploadToCloudinary(file, {
        cloudName: cloudinaryName,
        uploadPreset: cloudinaryPreset,
      });

      setImageUploadSuccess('Đã tải ảnh lên Cloudinary thành công! URL bảo mật đã được tự động điền vào dữ liệu bài viết.');
      playChime('success');

      const titleToMatch = targetArticleTitle || selectedPreviewArticle?.title;

      // Update selectedPreviewArticle
      setSelectedPreviewArticle((prev) => {
        if (!prev) return prev;
        if (!titleToMatch || prev.title === titleToMatch) {
          return { ...prev, image_url: uploadedUrl };
        }
        return prev;
      });

      // Update in fileQueue
      setFileQueue((prevQueue) =>
        prevQueue.map((fileItem) => ({
          ...fileItem,
          parsedArticles: fileItem.parsedArticles.map((art) =>
            art.title === titleToMatch ? { ...art, image_url: uploadedUrl } : art
          ),
        }))
      );
    } catch (err: any) {
      setImageUploadError(
        err.message ||
          'Lỗi khi đẩy ảnh lên Cloudinary. Vui lòng kiểm tra Cloud Name và Upload Preset trong tab Cấu hình Cloud.'
      );
      playChime('click');
    } finally {
      setIsUploadingArticleImage(false);
      if (e.target) {
        e.target.value = '';
      }
    }
  };

  const handleRemoveArticleImage = (titleToMatch?: string) => {
    const title = titleToMatch || selectedPreviewArticle?.title;
    if (!title) return;

    setSelectedPreviewArticle((prev) => (prev ? { ...prev, image_url: '' } : null));
    setFileQueue((prevQueue) =>
      prevQueue.map((fileItem) => ({
        ...fileItem,
        parsedArticles: fileItem.parsedArticles.map((art) =>
          art.title === title ? { ...art, image_url: '' } : art
        ),
      }))
    );
    setImageUploadSuccess(null);
    setImageUploadError(null);
    playChime('click');
  };

  const handleCopyArticleImageUrl = (url?: string) => {
    const targetUrl = url || selectedPreviewArticle?.image_url;
    if (targetUrl) {
      navigator.clipboard.writeText(targetUrl);
      setCopiedArticleImageUrl(true);
      playChime('click');
      setTimeout(() => setCopiedArticleImageUrl(false), 2000);
    }
  };

  const handleUpdateArticleImageUrlDirect = (newUrl: string, titleToMatch?: string) => {
    const title = titleToMatch || selectedPreviewArticle?.title;
    if (!title) return;

    setSelectedPreviewArticle((prev) => (prev ? { ...prev, image_url: newUrl } : null));
    setFileQueue((prevQueue) =>
      prevQueue.map((fileItem) => ({
        ...fileItem,
        parsedArticles: fileItem.parsedArticles.map((art) =>
          art.title === title ? { ...art, image_url: newUrl } : art
        ),
      }))
    );
  };

  // Add a newly created manual article into the queue
  const handleAddManualArticle = (newArt: KnowledgeEncyclopediaItem) => {
    const manualQueueItem: FileQueueItem = {
      id: `manual-article-${Date.now()}`,
      name: `Thủ công: ${newArt.title.slice(0, 24)}...`,
      size: newArt.content_english.length + newArt.content_vietnamese.length,
      type: 'json',
      rawText: JSON.stringify(newArt),
      parsedArticles: [newArt],
      status: 'ready',
    };
    setFileQueue((prev) => [manualQueueItem, ...prev]);
    setSelectedPreviewArticle(newArt);
    setActiveTab('preview');
    playChime('success');
  };

  // Compute aggregated stats
  const totalParsedArticles = fileQueue.reduce((acc, f) => acc + f.parsedArticles.length, 0);
  const totalParsedVocab = fileQueue.reduce(
    (acc, f) => acc + f.parsedArticles.reduce((vAcc, a) => vAcc + (a.vocabulary?.length || 0), 0),
    0
  );

  const allArticles = fileQueue.flatMap((f) => f.parsedArticles);

  // File Drag & Drop Handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const processFileList = async (files: FileList | File[]) => {
    const newItems: FileQueueItem[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const ext = file.name.split('.').pop()?.toLowerCase();
      const type = ext === 'json' ? 'json' : ext === 'csv' ? 'csv' : 'unknown';

      try {
        const text = await file.text();
        let parsed: KnowledgeEncyclopediaItem[] = [];
        if (type === 'json') {
          parsed = parseEncyclopediaJSON(text);
        } else if (type === 'csv') {
          parsed = parseEncyclopediaCSV(text);
        } else {
          // Attempt JSON first, then CSV
          try {
            parsed = parseEncyclopediaJSON(text);
          } catch {
            parsed = parseEncyclopediaCSV(text);
          }
        }

        newItems.push({
          id: `${file.name}-${Date.now()}-${i}`,
          name: file.name,
          size: file.size,
          type,
          rawText: text,
          parsedArticles: parsed,
          status: 'ready',
        });
      } catch (err: any) {
        newItems.push({
          id: `${file.name}-${Date.now()}-${i}`,
          name: file.name,
          size: file.size,
          type,
          rawText: '',
          parsedArticles: [],
          status: 'error',
          errorMessage: err.message || 'Lỗi đọc file',
        });
      }
    }

    setFileQueue((prev) => [...prev, ...newItems]);
    playChime('click');
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      await processFileList(e.dataTransfer.files);
    }
  };

  const handleFileInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      await processFileList(e.target.files);
    }
  };

  const handleRemoveFile = (id: string) => {
    setFileQueue((prev) => prev.filter((item) => item.id !== id));
  };

  const handleClearAll = () => {
    setFileQueue([]);
    setUploadProgress(null);
  };

  // Download Sample Templates
  const handleDownloadSampleJSON = () => {
    const content = generateSampleEncyclopediaJSON();
    const blob = new Blob([content], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'mau_bach_khoa_tu_vung.json';
    a.click();
    URL.revokeObjectURL(url);
    playChime('click');
  };

  const handleDownloadSampleCSV = () => {
    const content = generateSampleEncyclopediaCSV();
    const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'mau_bach_khoa_tu_vung.csv';
    a.click();
    URL.revokeObjectURL(url);
    playChime('click');
  };

  // Load sample directly into queue for instant test
  const handleLoadSampleIntoQueue = () => {
    const sampleJson = generateSampleEncyclopediaJSON();
    const parsed = parseEncyclopediaJSON(sampleJson);
    const item: FileQueueItem = {
      id: `sample-json-${Date.now()}`,
      name: 'mau_bach_khoa_khoa_hoc_vu_tru.json',
      size: sampleJson.length,
      type: 'json',
      rawText: sampleJson,
      parsedArticles: parsed,
      status: 'ready',
    };
    setFileQueue((prev) => [item, ...prev]);
    playChime('success');
  };

  // Test Supabase Connection
  const handleTestConnection = async () => {
    setConnectionStatus({ tested: false, success: false, message: '', loading: true });
    const res = await testSupabaseConnection(supabaseUrl, supabaseAnonKey);
    setConnectionStatus({
      tested: true,
      success: res.success,
      message: res.message,
      loading: false,
    });
    if (res.success) {
      saveSupabaseConfig(supabaseUrl, supabaseAnonKey);
      setIsSimulatedMode(false);
      playChime('success');
    }
  };

  // Save Credentials
  const handleSaveConfig = (e: React.FormEvent) => {
    e.preventDefault();
    saveSupabaseConfig(supabaseUrl, supabaseAnonKey);
    handleTestConnection();
  };

  // Start Cloud Upload (or Simulated Upload)
  const handleStartUpload = async () => {
    if (allArticles.length === 0) return;

    setIsUploading(true);
    setUploadProgress({
      totalFiles: fileQueue.length,
      processedFiles: 0,
      totalArticles: totalParsedArticles,
      insertedArticles: 0,
      totalVocabulary: totalParsedVocab,
      insertedVocabulary: 0,
      currentStep: 'Khởi tạo tiến trình nhập liệu...',
      isComplete: false,
      errors: [],
    });

    if (isSimulatedMode) {
      // Simulate chunked upload
      for (let i = 1; i <= totalParsedArticles; i++) {
        await new Promise((r) => setTimeout(r, 120));
        setUploadProgress((prev) => ({
          ...prev!,
          insertedArticles: i,
          insertedVocabulary: Math.min(
            totalParsedVocab,
            Math.round((i / totalParsedArticles) * totalParsedVocab)
          ),
          currentStep: `[Chế độ Mô phỏng] Đang đẩy bài viết #${i} và từ vựng liên kết vào bộ nhớ đệm...`,
        }));
      }

      setUploadProgress((prev) => ({
        ...prev!,
        isComplete: true,
        currentStep: `Mô phỏng hoàn tất xuất sắc! Đã chuẩn bị ${totalParsedArticles} bài viết & ${totalParsedVocab} từ vựng. Cấu hình Supabase thật để lưu trực tiếp vào đám mây.`,
      }));
      setFileQueue((prev) => prev.map((f) => ({ ...f, status: 'success' })));
      setIsUploading(false);
      playChime('success');
      return;
    }

    const client = getSupabaseClient();
    if (!client) {
      setUploadProgress((prev) => ({
        ...prev!,
        isComplete: true,
        errors: ['Chưa kết nối được Supabase Client. Vui lòng cấu hình URL và Anon Key.'],
      }));
      setIsUploading(false);
      return;
    }

    try {
      const result = await executeBulkInsertToSupabase(client, allArticles, (prog) => {
        setUploadProgress(prog);
      });

      if (result.success) {
        setFileQueue((prev) => prev.map((f) => ({ ...f, status: 'success' })));
        playChime('success');
      } else {
        setFileQueue((prev) =>
          prev.map((f) => ({
            ...f,
            status: result.insertedArticles > 0 ? 'success' : 'error',
          }))
        );
      }
    } catch (err: any) {
      setUploadProgress((prev) => ({
        ...prev!,
        isComplete: true,
        errors: [`Lỗi tải lên: ${err.message}`],
      }));
    } finally {
      setIsUploading(false);
    }
  };

  const handleCopySQL = () => {
    navigator.clipboard.writeText(SUPABASE_SQL_SCHEMA);
    setCopiedSQL(true);
    playChime('click');
    setTimeout(() => setCopiedSQL(false), 2200);
  };

  return (
    <div className="space-y-5">
      {/* Top Header Banner */}
      <div className="rounded-2xl border border-emerald-500/30 bg-gradient-to-r from-slate-900 via-emerald-950/40 to-slate-900 p-4 sm:p-5 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 shadow-inner">
              <Database className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-extrabold text-white tracking-tight">
                  Trình Nhập Liệu Hàng Loạt (Bulk Content Importer)
                </h2>
                <span className="rounded-md bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300 border border-emerald-500/40">
                  Supabase + Cloudinary
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                Bách khoa toàn thư tri thức đời sống & Bóc tách từ vựng học thuật tự động bằng AI
              </p>
            </div>
          </div>

          {/* Sub Navigation Tabs */}
          <div className="flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-950/80 p-1">
            <button
              onClick={() => setActiveTab('importer')}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                activeTab === 'importer'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <UploadCloud className="w-3.5 h-3.5" />
              <span>Nạp File</span>
            </button>
            <button
              onClick={() => setActiveTab('preview')}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                activeTab === 'preview'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Xem trước ({totalParsedArticles})</span>
            </button>
            <button
              onClick={() => setActiveTab('schema')}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                activeTab === 'schema'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Code2 className="w-3.5 h-3.5" />
              <span>SQL Schema</span>
            </button>
            <button
              onClick={() => setActiveTab('config')}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                activeTab === 'config'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Settings className="w-3.5 h-3.5" />
              <span>Cấu hình Cloud</span>
            </button>
          </div>
        </div>
      </div>

      {/* Cloud Status Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/70 px-4 py-2.5 text-xs">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-slate-300">Trạng thái đám mây:</span>
          {isSimulatedMode ? (
            <span className="inline-flex items-center gap-1.5 rounded-md bg-amber-500/20 px-2 py-0.5 font-semibold text-amber-300 border border-amber-500/30">
              <Zap className="w-3 h-3" />
              Chế độ Kiểm thử / Mô phỏng (Offline Ready)
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-md bg-emerald-500/20 px-2 py-0.5 font-semibold text-emerald-300 border border-emerald-500/30">
              <CheckCircle2 className="w-3 h-3" />
              Đã kết nối Supabase Free Tier
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 text-[11px]">
          <button
            onClick={() => setActiveTab('config')}
            className="text-cyan-400 hover:underline font-medium"
          >
            {isSimulatedMode ? 'Nhập Supabase URL & Key' : 'Đổi cấu hình kết nối'}
          </button>
          <span>•</span>
          <button
            onClick={handleLoadSampleIntoQueue}
            className="text-emerald-400 hover:underline font-medium"
          >
            + Nạp thử dữ liệu mẫu
          </button>
        </div>
      </div>

      {/* ================= TAB 1: FILE IMPORTER ================= */}
      {activeTab === 'importer' && (
        <div className="space-y-4">
          {/* Drag & Drop Zone */}
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`group relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-8 text-center transition cursor-pointer ${
              isDragging
                ? 'border-emerald-400 bg-emerald-950/30 scale-[1.01]'
                : 'border-slate-700/80 bg-slate-900/60 hover:border-emerald-500 hover:bg-slate-900'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".json,.csv"
              onChange={handleFileInputChange}
              className="hidden"
            />
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 group-hover:scale-110 transition-transform shadow-lg">
              <UploadCloud className="w-7 h-7" />
            </div>

            <h3 className="mt-3 text-sm font-bold text-white">
              Kéo & Thả file <span className="text-emerald-400">JSON</span> hoặc{' '}
              <span className="text-emerald-400">CSV</span> vào đây
            </h3>
            <p className="mt-1 max-w-md text-xs text-slate-400">
              Hệ thống tự động nhận diện từ khóa (như "planet, star, space" →{' '}
              <strong className="text-cyan-300">Khoa học Vũ trụ</strong>) và phân tích mật độ học
              thuật để gắn cấp độ (<strong className="text-amber-300">Beginner / Intermediate / Advanced</strong>).
            </p>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-[11px] text-slate-400">
              <span className="rounded-lg bg-slate-800 px-2.5 py-1 font-mono">.JSON</span>
              <span className="rounded-lg bg-slate-800 px-2.5 py-1 font-mono">.CSV</span>
              <span className="text-slate-500">•</span>
              <span className="text-emerald-400 font-semibold">Tối ưu Bulk Insert theo khối</span>
            </div>
          </div>

          {/* Quick Template Download Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/90 p-3.5">
            <div className="flex items-center gap-2">
              <FileCode className="w-4 h-4 text-emerald-400" />
              <span className="text-xs font-semibold text-slate-300">File mẫu chuẩn cấu trúc:</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadSampleJSON}
                className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-200 transition cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-cyan-400" />
                <span>Tải mẫu JSON</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadSampleCSV}
                className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-200 transition cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-emerald-400" />
                <span>Tải mẫu CSV</span>
              </button>
              <button
                type="button"
                onClick={handleLoadSampleIntoQueue}
                className="flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-3 py-1.5 text-xs font-bold text-white transition cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Tải dữ liệu mẫu vào hàng chờ</span>
              </button>
            </div>
          </div>

          {/* File Queue List */}
          {fileQueue.length > 0 && (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-white flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-emerald-400" />
                  <span>Danh Sách File Chờ Xử Lý ({fileQueue.length})</span>
                </h3>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-slate-400">
                    Tổng: <strong className="text-emerald-400">{totalParsedArticles}</strong> bài viết •{' '}
                    <strong className="text-cyan-400">{totalParsedVocab}</strong> từ vựng
                  </span>
                  <button
                    onClick={handleClearAll}
                    disabled={isUploading}
                    className="text-xs text-rose-400 hover:underline cursor-pointer disabled:opacity-50"
                  >
                    Xóa tất cả
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                {fileQueue.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950 p-3"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-800 text-slate-300 font-mono text-xs uppercase font-bold">
                        {item.type === 'json' ? (
                          <FileCode className="w-4 h-4 text-cyan-400" />
                        ) : (
                          <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
                        )}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-white line-clamp-1">{item.name}</span>
                          <span className="text-[10px] text-slate-500">
                            ({Math.round(item.size / 1024)} KB)
                          </span>
                        </div>
                        {item.status === 'ready' && (
                          <p className="text-[11px] text-emerald-400 flex items-center gap-1 mt-0.5">
                            <CheckCircle2 className="w-3 h-3" />
                            Đã đọc: {item.parsedArticles.length} bài viết bách khoa (
                            {item.parsedArticles.reduce(
                              (s, a) => s + (a.vocabulary?.length || 0),
                              0
                            )}{' '}
                            từ vựng)
                          </p>
                        )}
                        {item.status === 'error' && (
                          <p className="text-[11px] text-rose-400 flex items-center gap-1 mt-0.5">
                            <AlertCircle className="w-3 h-3" />
                            {item.errorMessage}
                          </p>
                        )}
                        {item.status === 'success' && (
                          <p className="text-[11px] text-cyan-400 flex items-center gap-1 mt-0.5">
                            <CheckCircle2 className="w-3 h-3" />
                            Đã tải lên đám mây thành công
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {item.parsedArticles.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedPreviewArticle(item.parsedArticles[0]);
                            setActiveTab('preview');
                          }}
                          className="rounded-lg bg-slate-800 hover:bg-slate-700 px-2.5 py-1 text-xs text-slate-200 transition cursor-pointer"
                        >
                          Xem chi tiết
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleRemoveFile(item.id)}
                        disabled={isUploading}
                        className="rounded-lg p-1 text-slate-500 hover:text-rose-400 transition cursor-pointer disabled:opacity-50"
                        title="Xóa file"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Upload Action Button */}
              <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-slate-800/80">
                <div className="text-xs text-slate-400">
                  {isSimulatedMode ? (
                    <span className="text-amber-400">
                      ⚡ Đang chạy chế độ Mô phỏng. Bấm nút để thử nghiệm tiến trình nhập dữ liệu.
                    </span>
                  ) : (
                    <span>
                      Dữ liệu sẽ được chèn vào 2 bảng{' '}
                      <code className="text-cyan-300 font-mono">knowledge_encyclopedia</code> &{' '}
                      <code className="text-emerald-300 font-mono">article_vocabulary</code>.
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleStartUpload}
                  disabled={isUploading || totalParsedArticles === 0}
                  className="w-full sm:w-auto flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-cyan-600 hover:from-emerald-500 hover:to-cyan-500 px-6 py-2.5 text-xs font-bold text-white shadow-lg transition cursor-pointer disabled:opacity-50"
                >
                  {isUploading ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Đang nạp lên đám mây...</span>
                    </>
                  ) : (
                    <>
                      <UploadCloud className="w-4 h-4" />
                      <span>Bắt Đầu Tải Lên Đám Mây ({totalParsedArticles} bài)</span>
                    </>
                  )}
                </button>
              </div>

              {/* Progress Bar & Realtime logs */}
              {uploadProgress && (
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-4 space-y-2 mt-3 animate-fadeIn">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-emerald-300">
                      {uploadProgress.currentStep}
                    </span>
                    <span className="font-mono text-white font-bold">
                      {uploadProgress.insertedArticles} / {uploadProgress.totalArticles} bài viết
                    </span>
                  </div>

                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-900 border border-emerald-500/20">
                    <div
                      className="h-full bg-gradient-to-r from-emerald-500 via-cyan-500 to-teal-400 transition-all duration-300"
                      style={{
                        width: `${
                          uploadProgress.totalArticles > 0
                            ? (uploadProgress.insertedArticles / uploadProgress.totalArticles) * 100
                            : 0
                        }%`,
                      }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                    <span>
                      Từ vựng đã tạo:{' '}
                      <strong className="text-cyan-300">
                        {uploadProgress.insertedVocabulary} / {uploadProgress.totalVocabulary}
                      </strong>
                    </span>
                    {uploadProgress.isComplete && (
                      <span className="text-emerald-400 font-bold flex items-center gap-1">
                        <Check className="w-3.5 h-3.5" /> Hoàn tất thành công!
                      </span>
                    )}
                  </div>

                  {uploadProgress.errors.length > 0 && (
                    <div className="rounded-lg bg-rose-950/50 border border-rose-500/40 p-2.5 text-xs text-rose-300 space-y-1">
                      <div className="font-bold flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5" /> Lỗi ghi nhận:
                      </div>
                      {uploadProgress.errors.map((err, idx) => (
                        <p key={idx} className="font-mono text-[11px]">
                          • {err}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ================= TAB 2: PREVIEW & AUTO-CLASSIFICATION ================= */}
      {activeTab === 'preview' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-white">
                Bảng Xem Trước & Phân Loại Tự Động ({allArticles.length} bài viết)
              </h3>
              <p className="text-xs text-slate-400">
                Kiểm tra kết quả tự động gắn Danh mục (Category) và Cấp độ (Level) trước khi lưu.
              </p>
            </div>
            {allArticles.length > 0 && (
              <button
                onClick={() => setActiveTab('importer')}
                className="rounded-xl bg-slate-800 hover:bg-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-200 transition cursor-pointer"
              >
                ← Quay lại nạp file
              </button>
            )}
          </div>

          {allArticles.length === 0 ? (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-12 text-center space-y-3">
              <BookOpen className="w-10 h-10 text-slate-600 mx-auto" />
              <p className="text-xs text-slate-400">
                Chưa có bài viết nào trong hàng chờ. Hãy tải lên file JSON/CSV hoặc bấm nút nạp mẫu.
              </p>
              <button
                onClick={handleLoadSampleIntoQueue}
                className="rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-xs font-bold text-white transition cursor-pointer"
              >
                Nạp dữ liệu bách khoa mẫu
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {/* List of articles */}
              <div className="lg:col-span-1 space-y-2 max-h-[550px] overflow-y-auto pr-1">
                {allArticles.map((article, idx) => (
                  <div
                    key={idx}
                    onClick={() => setSelectedPreviewArticle(article)}
                    className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                      (selectedPreviewArticle?.title === article.title)
                        ? 'border-emerald-500 bg-emerald-950/20'
                        : 'border-slate-800 bg-slate-900/80 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] font-bold text-cyan-400 uppercase">
                        #{idx + 1} • {article.category}
                      </span>
                      <span
                        className={`rounded px-1.5 py-0.2 text-[9px] font-bold ${
                          article.level === 'Advanced'
                            ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                            : article.level === 'Intermediate'
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                            : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        }`}
                      >
                        {article.level}
                      </span>
                    </div>

                    <h4 className="text-xs font-bold text-white mt-1 line-clamp-1">{article.title}</h4>
                    <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-2">
                      {article.content_english}
                    </p>

                    <div className="mt-2 flex items-center justify-between text-[10px] text-slate-500">
                      <span>{article.vocabulary?.length || 0} từ cốt lõi</span>
                      {article.autoTaggedReason && (
                        <span className="text-emerald-400">
                          {article.autoTaggedReason.categoryKeywords.length > 0
                            ? `Từ khóa: ${article.autoTaggedReason.categoryKeywords.slice(0, 2).join(', ')}`
                            : 'Mặc định'}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Selected Article Detail Preview */}
              <div className="lg:col-span-2 rounded-2xl border border-slate-800 bg-slate-900/90 p-4 sm:p-5 space-y-4">
                {selectedPreviewArticle || allArticles[0] ? (
                  (() => {
                    const active = selectedPreviewArticle || allArticles[0];
                    return (
                      <div className="space-y-4">
                        {/* Title & Metadata Badges */}
                        <div>
                          <div className="flex flex-wrap items-center gap-2 mb-2">
                            <span className="rounded-md bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300 border border-emerald-500/30">
                              {active.category}
                            </span>
                            <span
                              className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                                active.level === 'Advanced'
                                  ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                                  : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                              }`}
                            >
                              Cấp độ: {active.level}
                            </span>
                            {active.autoTaggedReason && (
                              <span className="text-[10px] text-slate-400">
                                (Độ dài câu TB: {active.autoTaggedReason.avgSentenceLength} từ • Thuật ngữ học thuật: {active.autoTaggedReason.academicTermsCount})
                              </span>
                            )}
                          </div>
                          <h3 className="text-base font-extrabold text-white">{active.title}</h3>
                        </div>

                        {/* Image Thumbnail */}
                        {active.image_url && (
                          <div className="relative h-44 w-full overflow-hidden rounded-xl border border-slate-800">
                            <img
                              src={active.image_url}
                              alt={active.title}
                              className="h-full w-full object-cover"
                              onError={(e) => {
                                (e.target as any).src =
                                  'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=800&q=80';
                              }}
                            />
                            <div className="absolute bottom-2 left-2 rounded bg-black/70 px-2 py-0.5 text-[10px] text-slate-300 font-mono">
                              Cloudinary / GitHub URL
                            </div>
                          </div>
                        )}

                        {/* Content English & Vietnamese */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                          <div className="rounded-xl border border-slate-800 bg-slate-950 p-3 space-y-1">
                            <span className="text-[10px] font-bold text-cyan-400 uppercase">
                              Nội dung tiếng Anh (content_english)
                            </span>
                            <p className="text-slate-200 leading-relaxed">
                              {active.content_english}
                            </p>
                          </div>
                          <div className="rounded-xl border border-slate-800 bg-slate-950 p-3 space-y-1">
                            <span className="text-[10px] font-bold text-emerald-400 uppercase">
                              Bản dịch tiếng Việt (content_vietnamese)
                            </span>
                            <p className="text-slate-200 leading-relaxed">
                              {active.content_vietnamese}
                            </p>
                          </div>
                        </div>

                        {/* Vocabulary List */}
                        <div className="space-y-2 pt-2 border-t border-slate-800">
                          <div className="flex items-center justify-between">
                            <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                              <span>Từ vựng cốt lõi bóc tách ({active.vocabulary?.length || 0})</span>
                            </h4>
                            <span className="text-[10px] text-slate-500 font-mono">
                              Bảng: article_vocabulary
                            </span>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {active.vocabulary?.map((v, vIdx) => (
                              <div
                                key={vIdx}
                                className="rounded-xl border border-slate-800 bg-slate-950/70 p-2.5 space-y-1 text-xs"
                              >
                                <div className="flex items-center justify-between">
                                  <span className="font-bold text-cyan-300">{v.word}</span>
                                  <span className="font-mono text-[10px] text-slate-400">{v.ipa}</span>
                                </div>
                                <p className="text-slate-300 text-[11px] font-medium">{v.meaning}</p>
                                {v.example_sentence && (
                                  <p className="text-[10px] text-slate-500 italic">
                                    "{v.example_sentence}"
                                  </p>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    );
                  })()
                ) : (
                  <p className="text-xs text-slate-400">Chọn một bài viết để xem chi tiết.</p>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ================= TAB 3: SQL SCHEMA & ARCHITECTURE ================= */}
      {activeTab === 'schema' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Code2 className="w-4 h-4 text-emerald-400" />
                <span>Mã Lệnh Khởi Tạo Cấu Trúc Bảng Supabase (SQL Editor)</span>
              </h3>
              <p className="text-xs text-slate-400">
                Sao chép đoạn mã SQL này và dán vào tab <strong>SQL Editor</strong> trên Dashboard của Supabase rồi bấm Run.
              </p>
            </div>

            <button
              onClick={handleCopySQL}
              className="flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-3.5 py-2 text-xs font-bold text-white transition cursor-pointer"
            >
              {copiedSQL ? <Check className="w-4 h-4 text-white" /> : <Copy className="w-4 h-4" />}
              <span>{copiedSQL ? 'Đã sao chép SQL!' : 'Sao chép toàn bộ SQL'}</span>
            </button>
          </div>

          <div className="relative rounded-2xl border border-slate-800 bg-slate-950 p-4 font-mono text-xs text-emerald-300 overflow-x-auto shadow-2xl">
            <pre className="leading-relaxed">{SUPABASE_SQL_SCHEMA}</pre>
          </div>

          {/* Architecture Documentation Card */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">
              Kiến trúc Dữ Liệu & Quy Tắc Tối Ưu Băng Thông Miễn Phí (Free Tier)
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs text-slate-300">
              <div className="rounded-xl border border-slate-800 bg-slate-950 p-3 space-y-1">
                <span className="font-bold text-cyan-400 block">1. Khóa ngoại liên kết (Foreign Key)</span>
                <p className="text-[11px] text-slate-400">
                  <code className="text-white">article_vocabulary.article_id</code> nối trực tiếp với{' '}
                  <code className="text-white">knowledge_encyclopedia.id</code> với cờ{' '}
                  <code className="text-amber-400">ON DELETE CASCADE</code>. Khi xóa một bài viết, toàn bộ từ vựng liên quan sẽ tự động được dọn dẹp sạch sẽ.
                </p>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950 p-3 space-y-1">
                <span className="font-bold text-emerald-400 block">2. Bulk Chunking (Chia khối tối ưu)</span>
                <p className="text-[11px] text-slate-400">
                  Dữ liệu được chia thành các khối 20 bài viết và 50 từ vựng mỗi lượt gọi API để tránh lỗi{' '}
                  <code className="text-white">413 Payload Too Large</code> và không gây nghẽn RAM trong gói miễn phí của Supabase.
                </p>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950 p-3 space-y-1">
                <span className="font-bold text-purple-400 block">3. Row Level Security (RLS)</span>
                <p className="text-[11px] text-slate-400">
                  Mở quyền đọc công khai (Public Read) để học sinh trên toàn ứng dụng có thể tra cứu bài viết bách khoa và học từ vựng mà không bắt buộc phải đăng nhập.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= TAB 4: SUPABASE CONFIGURATION ================= */}
      {activeTab === 'config' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-5 space-y-4">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Settings className="w-4 h-4 text-emerald-400" />
                <span>Cấu Hình Thông Tin Kết Nối Supabase Miễn Phí</span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Điền <strong>Project URL</strong> và <strong>Anon/Public Key</strong> từ trang Dashboard Supabase của bạn.
              </p>
            </div>

            <form onSubmit={handleSaveConfig} className="space-y-3.5">
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">
                  Supabase Project URL:
                </label>
                <input
                  type="text"
                  required
                  placeholder="https://xyzcompany.supabase.co"
                  value={supabaseUrl}
                  onChange={(e) => setSupabaseUrl(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-xs text-white font-mono placeholder-slate-600 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">
                  Supabase Anon / Public API Key:
                </label>
                <input
                  type="password"
                  required
                  placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                  value={supabaseAnonKey}
                  onChange={(e) => setSupabaseAnonKey(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-xs text-white font-mono placeholder-slate-600 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    disabled={connectionStatus.loading}
                    className="flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-xs font-bold text-white transition cursor-pointer disabled:opacity-50"
                  >
                    {connectionStatus.loading ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Check className="w-3.5 h-3.5" />
                    )}
                    <span>Lưu và Kiểm tra kết nối</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsSimulatedMode(true);
                      playChime('click');
                    }}
                    className="rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 px-3 py-2 text-xs font-semibold text-slate-300 transition cursor-pointer"
                  >
                    Dùng Chế độ Mô phỏng (Offline)
                  </button>
                </div>

                <a
                  href="https://supabase.com/dashboard"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 text-xs text-cyan-400 hover:underline"
                >
                  <span>Mở Supabase Dashboard</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>

              {/* Status Message */}
              {connectionStatus.tested && (
                <div
                  className={`rounded-xl p-3 text-xs border ${
                    connectionStatus.success
                      ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300'
                      : 'bg-rose-950/40 border-rose-500/40 text-rose-300'
                  }`}
                >
                  <div className="flex items-center gap-2 font-semibold">
                    {connectionStatus.success ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-rose-400" />
                    )}
                    <span>{connectionStatus.message}</span>
                  </div>
                </div>
              )}
            </form>
          </div>

          {/* Step by step setup tutorial */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-5 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">
              Hướng dẫn 4 bước thiết lập tài khoản Supabase hoàn toàn miễn phí:
            </h4>
            <ol className="list-decimal list-inside space-y-2 text-xs text-slate-300 leading-relaxed">
              <li>
                Truy cập <strong className="text-white">supabase.com</strong>, đăng ký tài khoản miễn phí bằng GitHub hoặc Google.
              </li>
              <li>
                Bấm <strong className="text-white">"New Project"</strong>, đặt tên dự án (ví dụ: <code className="text-emerald-300">dau-language-encyclopedia</code>) và mật khẩu cơ sở dữ liệu. Chọn vị trí máy chủ gần Việt Nam (như Singapore).
              </li>
              <li>
                Vào mục <strong className="text-white">Project Settings → API</strong> để lấy <strong className="text-cyan-300">Project URL</strong> và <strong className="text-cyan-300">anon / public key</strong>.
              </li>
              <li>
                Vào tab <strong className="text-white">SQL Editor</strong>, dán toàn bộ đoạn mã trong tab <strong className="text-emerald-400">SQL Schema</strong> ở trên và bấm <strong className="text-white">RUN</strong>. Hệ thống đã sẵn sàng 100%!
              </li>
            </ol>
          </div>
        </div>
      )}
    </div>
  );
};
