import React, { useEffect, useRef, useState } from 'react';
import { Mic, Square, Upload, Trash2, CheckCircle2, AlertCircle } from 'lucide-react';

export interface TeacherCustomAudioClip {
  dataUrl: string;
  mimeType: string;
  fileName: string;
  durationSec?: number;
}

interface TeacherVoiceInputControlProps {
  value: TeacherCustomAudioClip | null;
  onChange: (clip: TeacherCustomAudioClip | null) => void;
  targetDurationSec?: number;
  compact?: boolean;
  disabled?: boolean;
  label?: string;
}

function readBlobAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Không đọc được dữ liệu âm thanh.'));
    };
    reader.onerror = () => reject(new Error('Lỗi đọc tệp âm thanh.'));
    reader.readAsDataURL(blob);
  });
}

function probeAudioDataUrlDuration(dataUrl: string): Promise<number | undefined> {
  return new Promise((resolve) => {
    try {
      const audio = new Audio();
      audio.preload = 'metadata';
      const cleanup = () => {
        audio.src = '';
      };
      audio.onloadedmetadata = () => {
        const d = Number.isFinite(audio.duration) && audio.duration > 0 ? Math.round(audio.duration * 10) / 10 : undefined;
        cleanup();
        resolve(d);
      };
      audio.onerror = () => {
        cleanup();
        resolve(undefined);
      };
      audio.src = dataUrl;
    } catch {
      resolve(undefined);
    }
  });
}

export const TeacherVoiceInputControl: React.FC<TeacherVoiceInputControlProps> = ({
  value,
  onChange,
  targetDurationSec,
  compact = false,
  disabled = false,
  label,
}) => {
  const [isRecording, setIsRecording] = useState(false);
  const [recordSec, setRecordSec] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const startMsRef = useRef<number>(0);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const stopTracks = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      try {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
          mediaRecorderRef.current.stop();
        }
      } catch {}
      stopTracks();
    };
  }, []);

  const handleStartRecording = async () => {
    if (disabled || isRecording) return;
    setErrorMsg(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === 'undefined') {
      setErrorMsg('Trình duyệt không hỗ trợ thu âm micro trực tiếp. Thầy/cô hãy tải tệp âm thanh (.mp3/.m4a/.wav) từ máy lên nhé.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      streamRef.current = stream;
      chunksRef.current = [];

      const preferredTypes = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus', 'audio/mp4'];
      const chosenMime = preferredTypes.find((t) => MediaRecorder.isTypeSupported(t)) || '';
      const recorder = chosenMime ? new MediaRecorder(stream, { mimeType: chosenMime }) : new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;
      startMsRef.current = Date.now();
      setRecordSec(0);
      setIsRecording(true);

      timerRef.current = window.setInterval(() => {
        setRecordSec(Math.max(1, Math.round((Date.now() - startMsRef.current) / 1000)));
      }, 400);

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        const elapsedSec = Math.max(0.5, Math.round(((Date.now() - startMsRef.current) / 1000) * 10) / 10);
        stopTracks();
        setIsRecording(false);
        try {
          const mimeType = recorder.mimeType || chosenMime || 'audio/webm';
          const blob = new Blob(chunksRef.current, { type: mimeType });
          if (blob.size < 300) {
            setErrorMsg('Bản thu quá ngắn. Thầy/cô hãy bấm thu âm và đọc rõ khẩu lệnh.');
            return;
          }
          const dataUrl = await readBlobAsDataUrl(blob);
          const probed = await probeAudioDataUrlDuration(dataUrl);
          onChange({
            dataUrl,
            mimeType,
            fileName: `Giong_GV_thu_am_${new Date().toLocaleTimeString('vi-VN').replace(/:/g, '-')}.webm`,
            durationSec: probed || elapsedSec,
          });
        } catch (err: any) {
          setErrorMsg(err?.message || 'Không lưu được bản thu âm.');
        }
      };

      recorder.start(250);
    } catch (err: any) {
      stopTracks();
      setIsRecording(false);
      setErrorMsg(
        err?.name === 'NotAllowedError'
          ? 'Chưa được cấp quyền Micro. Hãy cho phép Micro hoặc bấm "Tải file âm thanh" từ điện thoại/máy tính.'
          : 'Không khởi động được Micro. Thầy/cô có thể tải tệp âm thanh thu sẵn (.mp3/.wav/.m4a) lên.'
      );
    }
  };

  const handleStopRecording = () => {
    try {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
    } catch {
      stopTracks();
      setIsRecording(false);
    }
  };

  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErrorMsg(null);
    if (file.size > 12 * 1024 * 1024) {
      setErrorMsg('Tệp âm thanh vượt quá 12MB. Vui lòng chọn đoạn thu gọn hơn (MP3/M4A/WAV).');
      return;
    }
    try {
      const dataUrl = await readBlobAsDataUrl(file);
      const durationSec = await probeAudioDataUrlDuration(dataUrl);
      onChange({
        dataUrl,
        mimeType: file.type || 'audio/mpeg',
        fileName: file.name,
        durationSec,
      });
    } catch (err: any) {
      setErrorMsg(err?.message || 'Không đọc được tệp âm thanh đã chọn.');
    }
  };

  const isSlightlyLong =
    Boolean(value?.durationSec && targetDurationSec && value.durationSec > targetDurationSec + 2.5);

  return (
    <div
      className={`rounded-lg border ${
        value
          ? 'bg-emerald-50/70 border-emerald-200'
          : isRecording
            ? 'bg-rose-50/80 border-rose-300'
            : 'bg-slate-50/90 border-slate-200'
      } ${compact ? 'p-2 space-y-1.5' : 'p-2.5 space-y-2'}`}
    >
      {label && (
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10.5px] font-extrabold text-slate-800">{label}</span>
          {value?.durationSec && (
            <span
              className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                isSlightlyLong
                  ? 'bg-amber-100 text-amber-900'
                  : 'bg-emerald-100 text-emerald-800'
              }`}
            >
              {value.durationSec}s{targetDurationSec ? ` / cảnh ${targetDurationSec}s` : ''}
            </span>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-1.5">
        {!isRecording ? (
          <button
            type="button"
            disabled={disabled}
            onClick={handleStartRecording}
            className="px-2 py-1 rounded-md bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-[10.5px] font-bold flex items-center gap-1 cursor-pointer transition"
          >
            <Mic className="w-3 h-3 shrink-0" />
            <span>{value ? 'Thu âm lại' : 'Thu âm giọng GV'}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={handleStopRecording}
            className="px-2.5 py-1 rounded-md bg-rose-600 hover:bg-rose-700 text-white text-[10.5px] font-extrabold flex items-center gap-1.5 cursor-pointer animate-pulse"
          >
            <Square className="w-3 h-3 fill-current shrink-0" />
            <span>Dừng thu ({recordSec}s)</span>
          </button>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept="audio/*,.mp3,.wav,.m4a,.ogg,.webm,.aac"
          onChange={handleUploadFile}
          className="hidden"
        />
        <button
          type="button"
          disabled={disabled || isRecording}
          onClick={() => fileInputRef.current?.click()}
          className="px-2 py-1 rounded-md bg-white hover:bg-indigo-50 border border-indigo-200 text-indigo-800 disabled:opacity-50 text-[10.5px] font-bold flex items-center gap-1 cursor-pointer transition"
        >
          <Upload className="w-3 h-3 shrink-0" />
          <span>Tải file âm thanh</span>
        </button>

        {value && !isRecording && (
          <button
            type="button"
            disabled={disabled}
            onClick={() => onChange(null)}
            className="ml-auto p-1 rounded-md bg-white hover:bg-rose-50 border border-slate-200 text-slate-500 hover:text-rose-600 cursor-pointer transition"
            title="Xóa bản thu âm của thầy/cô"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {value && (
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-1.5 text-[10px] text-emerald-900 font-bold">
            <span className="inline-flex items-center gap-1 truncate">
              <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
              <span className="truncate">Giọng thật GV: {value.fileName}</span>
            </span>
            {!label && value.durationSec && (
              <span className="shrink-0 text-emerald-700">
                {value.durationSec}s{targetDurationSec ? ` / ${targetDurationSec}s` : ''}
              </span>
            )}
          </div>
          <audio controls src={value.dataUrl} className="w-full h-7" />
          {isSlightlyLong && (
            <p className="text-[10px] text-amber-800 leading-snug">
              Bản thu ({value.durationSec}s) hơi dài hơn cảnh ({targetDurationSec}s) — hệ thống sẽ tự điều chỉnh nhẹ nhịp đọc hoặc thầy/cô có thể tăng thời lượng cảnh lên.
            </p>
          )}
        </div>
      )}

      {errorMsg && (
        <p className="text-[10px] text-rose-700 flex items-start gap-1 leading-snug">
          <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </p>
      )}
    </div>
  );
};
